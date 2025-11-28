const { pgPool } = require('../config/database');

class Progress {
  constructor(progressData) {
    this.id = progressData.id;
    this.userId = progressData.user_id;
    this.courseId = progressData.course_id;
    this.moduleId = progressData.module_id;
    this.progressType = progressData.progress_type;
    this.progressValue = progressData.progress_value;
    this.completedAt = progressData.completed_at;
    this.timeSpent = progressData.time_spent;
    this.metadata = progressData.metadata || {};
    this.createdAt = progressData.created_at;
    this.updatedAt = progressData.updated_at;
  }

  // Create progress table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS progress (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
        module_id UUID REFERENCES course_modules(id) ON DELETE CASCADE,
        progress_type VARCHAR(50) NOT NULL CHECK (progress_type IN ('course', 'module', 'quiz', 'video', 'reading')),
        progress_value INTEGER NOT NULL CHECK (progress_value >= 0 AND progress_value <= 100),
        completed_at TIMESTAMP,
        time_spent INTEGER DEFAULT 0, -- in seconds
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, course_id, module_id, progress_type)
      );
      
      CREATE INDEX IF NOT EXISTS idx_progress_user_id ON progress(user_id);
      CREATE INDEX IF NOT EXISTS idx_progress_course_id ON progress(course_id);
      CREATE INDEX IF NOT EXISTS idx_progress_module_id ON progress(module_id);
      CREATE INDEX IF NOT EXISTS idx_progress_type ON progress(progress_type);
      CREATE INDEX IF NOT EXISTS idx_progress_completed ON progress(completed_at) WHERE completed_at IS NOT NULL;
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ Progress table created/verified');
    } catch (error) {
      console.error('❌ Error creating progress table:', error);
      throw error;
    }
  }

  // Create or update progress
  static async upsert(progressData) {
    const { userId, courseId, moduleId, progressType, progressValue, timeSpent = 0, metadata = {} } = progressData;

    const completedAt = progressValue >= 100 ? 'CURRENT_TIMESTAMP' : null;

    const query = `
      INSERT INTO progress (user_id, course_id, module_id, progress_type, progress_value, completed_at, time_spent, metadata)
      VALUES ($1, $2, $3, $4, $5, ${completedAt}, $6, $7)
      ON CONFLICT (user_id, course_id, module_id, progress_type)
      DO UPDATE SET
        progress_value = GREATEST(progress.progress_value, EXCLUDED.progress_value),
        completed_at = CASE 
          WHEN EXCLUDED.progress_value >= 100 THEN CURRENT_TIMESTAMP 
          ELSE progress.completed_at 
        END,
        time_spent = progress.time_spent + EXCLUDED.time_spent,
        metadata = progress.metadata || EXCLUDED.metadata,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        userId, 
        courseId, 
        moduleId, 
        progressType, 
        progressValue, 
        timeSpent, 
        JSON.stringify(metadata)
      ]);
      return new Progress(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Get user's progress for a specific course
  static async getCourseProgress(userId, courseId) {
    const query = `
      SELECT p.*, cm.title as module_title, cm.type as module_type
      FROM progress p
      LEFT JOIN course_modules cm ON p.module_id = cm.id
      WHERE p.user_id = $1 AND p.course_id = $2
      ORDER BY cm.order_index ASC, p.created_at ASC
    `;

    try {
      const result = await pgPool.query(query, [userId, courseId]);
      return result.rows.map(row => ({
        ...new Progress(row).toJSON(),
        moduleTitle: row.module_title,
        moduleType: row.module_type
      }));
    } catch (error) {
      throw error;
    }
  }

  // Get overall course completion percentage
  static async getCourseCompletionPercentage(userId, courseId) {
    const query = `
      WITH course_modules AS (
        SELECT id FROM course_modules WHERE course_id = $2 AND is_required = true
      ),
      completed_modules AS (
        SELECT DISTINCT module_id 
        FROM progress 
        WHERE user_id = $1 AND course_id = $2 AND progress_value >= 100
      )
      SELECT 
        COALESCE(COUNT(cm.id), 0) as total_modules,
        COALESCE(COUNT(comp.module_id), 0) as completed_modules,
        CASE 
          WHEN COUNT(cm.id) = 0 THEN 0
          ELSE ROUND((COUNT(comp.module_id)::DECIMAL / COUNT(cm.id)) * 100)
        END as completion_percentage
      FROM course_modules cm
      LEFT JOIN completed_modules comp ON cm.id = comp.module_id
    `;

    try {
      const result = await pgPool.query(query, [userId, courseId]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Get user's overall learning progress
  static async getUserOverallProgress(userId) {
    const query = `
      WITH user_courses AS (
        SELECT DISTINCT course_id FROM progress WHERE user_id = $1
      ),
      course_stats AS (
        SELECT 
          uc.course_id,
          c.title as course_title,
          COUNT(cm.id) as total_modules,
          COUNT(CASE WHEN p.progress_value >= 100 THEN 1 END) as completed_modules,
          SUM(p.time_spent) as total_time_spent,
          MAX(p.updated_at) as last_activity
        FROM user_courses uc
        JOIN courses c ON uc.course_id = c.id
        LEFT JOIN course_modules cm ON c.id = cm.course_id AND cm.is_required = true
        LEFT JOIN progress p ON uc.course_id = p.course_id AND p.user_id = $1 AND p.module_id = cm.id
        GROUP BY uc.course_id, c.title
      )
      SELECT 
        course_id,
        course_title,
        total_modules,
        completed_modules,
        CASE 
          WHEN total_modules = 0 THEN 0
          ELSE ROUND((completed_modules::DECIMAL / total_modules) * 100)
        END as completion_percentage,
        total_time_spent,
        last_activity
      FROM course_stats
      ORDER BY last_activity DESC
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      return result.rows;
    } catch (error) {
      throw error;
    }
  }

  // Get learning streak information
  static async getLearningStreak(userId) {
    const query = `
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
      SELECT 
        COALESCE((SELECT streak_length FROM current_streak), 0) as current_streak,
        COUNT(DISTINCT activity_date) as total_active_days,
        MAX(activity_date) as last_activity_date
      FROM daily_activity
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
      courseId: this.courseId,
      moduleId: this.moduleId,
      progressType: this.progressType,
      progressValue: this.progressValue,
      completedAt: this.completedAt,
      timeSpent: this.timeSpent,
      metadata: this.metadata,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Progress;