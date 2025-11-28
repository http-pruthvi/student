const { pgPool } = require('../config/database');

class Achievement {
  constructor(achievementData) {
    this.id = achievementData.id;
    this.userId = achievementData.user_id;
    this.achievementType = achievementData.achievement_type;
    this.title = achievementData.title;
    this.description = achievementData.description;
    this.badgeIcon = achievementData.badge_icon;
    this.points = achievementData.points;
    this.criteria = achievementData.criteria || {};
    this.unlockedAt = achievementData.unlocked_at;
    this.metadata = achievementData.metadata || {};
    this.createdAt = achievementData.created_at;
  }

  // Create achievements table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS achievements (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        achievement_type VARCHAR(50) NOT NULL CHECK (achievement_type IN ('course_completion', 'skill_mastery', 'streak', 'milestone', 'special')),
        title VARCHAR(200) NOT NULL,
        description TEXT,
        badge_icon VARCHAR(100),
        points INTEGER DEFAULT 0,
        criteria JSONB DEFAULT '{}'::jsonb,
        unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_achievements_user_id ON achievements(user_id);
      CREATE INDEX IF NOT EXISTS idx_achievements_type ON achievements(achievement_type);
      CREATE INDEX IF NOT EXISTS idx_achievements_unlocked ON achievements(unlocked_at);
      CREATE INDEX IF NOT EXISTS idx_achievements_points ON achievements(points);
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ Achievements table created/verified');
    } catch (error) {
      console.error('❌ Error creating achievements table:', error);
      throw error;
    }
  }

  // Create milestone tracking table
  static async createMilestoneTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS milestones (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        target_value INTEGER NOT NULL,
        current_value INTEGER DEFAULT 0,
        unit VARCHAR(50) DEFAULT 'count',
        completed_at TIMESTAMP,
        due_date DATE,
        priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_milestones_user_id ON milestones(user_id);
      CREATE INDEX IF NOT EXISTS idx_milestones_goal_id ON milestones(goal_id);
      CREATE INDEX IF NOT EXISTS idx_milestones_completed ON milestones(completed_at) WHERE completed_at IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_milestones_due_date ON milestones(due_date);
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ Milestones table created/verified');
    } catch (error) {
      console.error('❌ Error creating milestones table:', error);
      throw error;
    }
  }

  // Award achievement to user
  static async award(userId, achievementData) {
    const { achievementType, title, description, badgeIcon, points = 0, criteria = {}, metadata = {} } = achievementData;

    const query = `
      INSERT INTO achievements (user_id, achievement_type, title, description, badge_icon, points, criteria, metadata)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        userId,
        achievementType,
        title,
        description,
        badgeIcon,
        points,
        JSON.stringify(criteria),
        JSON.stringify(metadata)
      ]);
      return new Achievement(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Check and award course completion achievement
  static async checkCourseCompletion(userId, courseId) {
    // Check if course is completed
    const completionQuery = `
      WITH course_modules AS (
        SELECT COUNT(*) as total_modules
        FROM course_modules 
        WHERE course_id = $2 AND is_required = true
      ),
      completed_modules AS (
        SELECT COUNT(*) as completed_count
        FROM progress 
        WHERE user_id = $1 AND course_id = $2 AND progress_value >= 100
      )
      SELECT 
        cm.total_modules,
        comp.completed_count,
        c.title as course_title
      FROM course_modules cm, completed_modules comp, courses c
      WHERE c.id = $2
    `;

    try {
      const result = await pgPool.query(completionQuery, [userId, courseId]);
      const { total_modules, completed_count, course_title } = result.rows[0];

      if (total_modules > 0 && completed_count >= total_modules) {
        // Award course completion achievement
        return await this.award(userId, {
          achievementType: 'course_completion',
          title: `Course Completed: ${course_title}`,
          description: `Successfully completed all modules in ${course_title}`,
          badgeIcon: 'graduation-cap',
          points: 100,
          criteria: { courseId, totalModules: total_modules },
          metadata: { courseTitle: course_title, completedAt: new Date() }
        });
      }
      return null;
    } catch (error) {
      throw error;
    }
  }

  // Check and award skill mastery achievement
  static async checkSkillMastery(userId, skillName) {
    const skillQuery = `
      SELECT level FROM skills 
      WHERE user_id = $1 AND skill_name = $2 AND level >= 4
    `;

    try {
      const result = await pgPool.query(skillQuery, [userId, skillName]);
      
      if (result.rows.length > 0) {
        const level = result.rows[0].level;
        return await this.award(userId, {
          achievementType: 'skill_mastery',
          title: `Skill Mastery: ${skillName}`,
          description: `Achieved level ${level} mastery in ${skillName}`,
          badgeIcon: 'star',
          points: level * 25,
          criteria: { skillName, level },
          metadata: { masteredAt: new Date() }
        });
      }
      return null;
    } catch (error) {
      throw error;
    }
  }

  // Check and award learning streak achievement
  static async checkLearningStreak(userId) {
    const streakQuery = `
      WITH daily_activity AS (
        SELECT DISTINCT DATE(updated_at) as activity_date
        FROM progress 
        WHERE user_id = $1 AND updated_at >= CURRENT_DATE - INTERVAL '365 days'
        ORDER BY activity_date DESC
      ),
      streak_calculation AS (
        SELECT 
          activity_date,
          activity_date - ROW_NUMBER() OVER (ORDER BY activity_date DESC)::INTEGER as streak_group
        FROM daily_activity
      ),
      current_streak AS (
        SELECT COUNT(*) as streak_length
        FROM streak_calculation
        WHERE streak_group = (
          SELECT streak_group 
          FROM streak_calculation 
          WHERE activity_date = CURRENT_DATE
          LIMIT 1
        )
      )
      SELECT COALESCE((SELECT streak_length FROM current_streak), 0) as current_streak
    `;

    try {
      const result = await pgPool.query(streakQuery, [userId]);
      const currentStreak = result.rows[0].current_streak;

      // Award streak achievements at milestones
      const streakMilestones = [7, 14, 30, 60, 100];
      const achievements = [];

      for (const milestone of streakMilestones) {
        if (currentStreak >= milestone) {
          // Check if this achievement already exists
          const existingQuery = `
            SELECT id FROM achievements 
            WHERE user_id = $1 AND achievement_type = 'streak' 
            AND criteria->>'milestone' = $2
          `;
          const existing = await pgPool.query(existingQuery, [userId, milestone.toString()]);

          if (existing.rows.length === 0) {
            const achievement = await this.award(userId, {
              achievementType: 'streak',
              title: `${milestone}-Day Learning Streak`,
              description: `Maintained a ${milestone}-day consecutive learning streak`,
              badgeIcon: 'fire',
              points: milestone * 2,
              criteria: { milestone, currentStreak },
              metadata: { achievedAt: new Date() }
            });
            achievements.push(achievement);
          }
        }
      }

      return achievements;
    } catch (error) {
      throw error;
    }
  }

  // Create milestone
  static async createMilestone(milestoneData) {
    const { userId, goalId, title, description, targetValue, unit = 'count', dueDate, priority = 'medium', metadata = {} } = milestoneData;

    const query = `
      INSERT INTO milestones (user_id, goal_id, title, description, target_value, unit, due_date, priority, metadata)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        userId,
        goalId,
        title,
        description,
        targetValue,
        unit,
        dueDate,
        priority,
        JSON.stringify(metadata)
      ]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Update milestone progress
  static async updateMilestoneProgress(milestoneId, currentValue) {
    const query = `
      UPDATE milestones 
      SET 
        current_value = $2,
        completed_at = CASE 
          WHEN $2 >= target_value THEN CURRENT_TIMESTAMP 
          ELSE completed_at 
        END,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [milestoneId, currentValue]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Get user achievements
  static async getUserAchievements(userId, limit = 50) {
    const query = `
      SELECT * FROM achievements 
      WHERE user_id = $1 
      ORDER BY unlocked_at DESC 
      LIMIT $2
    `;

    try {
      const result = await pgPool.query(query, [userId, limit]);
      return result.rows.map(row => new Achievement(row));
    } catch (error) {
      throw error;
    }
  }

  // Get user milestones
  static async getUserMilestones(userId, goalId = null, completed = null) {
    let query = 'SELECT * FROM milestones WHERE user_id = $1';
    const params = [userId];

    if (goalId) {
      query += ' AND goal_id = $2';
      params.push(goalId);
    }

    if (completed !== null) {
      const completedCondition = completed ? 'IS NOT NULL' : 'IS NULL';
      query += ` AND completed_at ${completedCondition}`;
    }

    query += ' ORDER BY due_date ASC, priority DESC';

    try {
      const result = await pgPool.query(query, params);
      return result.rows;
    } catch (error) {
      throw error;
    }
  }

  // Get user achievement summary
  static async getUserAchievementSummary(userId) {
    const query = `
      SELECT 
        COUNT(*) as total_achievements,
        SUM(points) as total_points,
        COUNT(CASE WHEN achievement_type = 'course_completion' THEN 1 END) as courses_completed,
        COUNT(CASE WHEN achievement_type = 'skill_mastery' THEN 1 END) as skills_mastered,
        COUNT(CASE WHEN achievement_type = 'streak' THEN 1 END) as streak_achievements,
        MAX(CASE WHEN achievement_type = 'streak' THEN (criteria->>'milestone')::INTEGER END) as longest_streak
      FROM achievements 
      WHERE user_id = $1
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      achievementType: this.achievementType,
      title: this.title,
      description: this.description,
      badgeIcon: this.badgeIcon,
      points: this.points,
      criteria: this.criteria,
      unlockedAt: this.unlockedAt,
      metadata: this.metadata,
      createdAt: this.createdAt
    };
  }
}

module.exports = Achievement;