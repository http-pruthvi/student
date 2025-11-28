const Badge = require('../models/Badge');
const Achievement = require('../models/Achievement');
const Leaderboard = require('../models/Leaderboard');
const { pgPool } = require('../config/database');

class GamificationService {
  // Initialize gamification system
  static async initialize() {
    try {
      await Badge.createTable();
      await Badge.createUserBadgesTable();
      await Achievement.createTable();
      await Achievement.createMilestoneTable();
      await Leaderboard.createTables();
      console.log('✅ Gamification system initialized');
    } catch (error) {
      console.error('❌ Error initializing gamification system:', error);
      throw error;
    }
  }

  // Process gamification events
  static async processEvent(userId, eventType, eventData = {}) {
    try {
      const results = {
        pointsAwarded: 0,
        badgesEarned: [],
        achievementsUnlocked: [],
        leaderboardUpdated: false
      };

      // Award points based on event type
      const points = this.calculateEventPoints(eventType, eventData);
      if (points > 0) {
        await Leaderboard.addPoints(userId, points, 'general', eventType);
        results.pointsAwarded = points;
        results.leaderboardUpdated = true;
      }

      // Check and award badges
      const awardedBadges = await Badge.checkAndAwardBadges(userId, eventType, eventData);
      results.badgesEarned = awardedBadges;

      // Check and award achievements
      const achievements = await this.checkAchievements(userId, eventType, eventData);
      results.achievementsUnlocked = achievements;

      // Send notifications for new rewards
      if (results.badgesEarned.length > 0 || results.achievementsUnlocked.length > 0) {
        await this.sendRewardNotifications(userId, results);
      }

      return results;
    } catch (error) {
      console.error('Error processing gamification event:', error);
      throw error;
    }
  }

  // Calculate points for different event types
  static calculateEventPoints(eventType, eventData) {
    const pointsMap = {
      'course_completion': 100,
      'module_completion': 25,
      'quiz_completion': 50,
      'perfect_quiz_score': 100,
      'skill_level_up': 75,
      'goal_completion': 150,
      'forum_post': 10,
      'forum_helpful_answer': 25,
      'daily_login': 5,
      'learning_streak_day': 10,
      'course_review': 20,
      'mentorship_session': 50
    };

    let basePoints = pointsMap[eventType] || 0;

    // Apply multipliers based on event data
    if (eventData.difficulty === 'hard') {
      basePoints *= 1.5;
    } else if (eventData.difficulty === 'expert') {
      basePoints *= 2;
    }

    if (eventData.perfectScore) {
      basePoints *= 1.2;
    }

    if (eventData.streakMultiplier) {
      basePoints *= eventData.streakMultiplier;
    }

    return Math.floor(basePoints);
  }

  // Check for achievement unlocks
  static async checkAchievements(userId, eventType, eventData) {
    const achievements = [];

    try {
      // Course completion achievements
      if (eventType === 'course_completion') {
        const courseAchievement = await Achievement.checkCourseCompletion(userId, eventData.courseId);
        if (courseAchievement) {
          achievements.push(courseAchievement);
        }
      }

      // Skill mastery achievements
      if (eventType === 'skill_level_up') {
        const skillAchievement = await Achievement.checkSkillMastery(userId, eventData.skillName);
        if (skillAchievement) {
          achievements.push(skillAchievement);
        }
      }

      // Learning streak achievements
      if (eventType === 'daily_login' || eventType === 'learning_activity') {
        const streakAchievements = await Achievement.checkLearningStreak(userId);
        achievements.push(...streakAchievements);
      }

      // Custom milestone achievements
      if (eventType === 'milestone_progress') {
        const milestoneAchievements = await this.checkMilestoneAchievements(userId, eventData);
        achievements.push(...milestoneAchievements);
      }

      return achievements;
    } catch (error) {
      console.error('Error checking achievements:', error);
      return [];
    }
  }

  // Check milestone-based achievements
  static async checkMilestoneAchievements(userId, eventData) {
    const achievements = [];

    try {
      // Check for various milestone types
      const milestoneChecks = [
        { type: 'total_courses', threshold: [5, 10, 25, 50, 100] },
        { type: 'total_skills', threshold: [3, 5, 10, 20] },
        { type: 'learning_hours', threshold: [10, 50, 100, 500, 1000] },
        { type: 'forum_contributions', threshold: [10, 50, 100, 500] }
      ];

      for (const check of milestoneChecks) {
        const currentValue = await this.getMilestoneValue(userId, check.type);
        
        for (const threshold of check.threshold) {
          if (currentValue >= threshold) {
            // Check if achievement already exists
            const existingQuery = `
              SELECT id FROM achievements 
              WHERE user_id = $1 AND achievement_type = 'milestone' 
              AND criteria->>'type' = $2 AND criteria->>'threshold' = $3
            `;
            const existing = await pgPool.query(existingQuery, [userId, check.type, threshold.toString()]);

            if (existing.rows.length === 0) {
              const achievement = await Achievement.award(userId, {
                achievementType: 'milestone',
                title: this.getMilestoneTitle(check.type, threshold),
                description: this.getMilestoneDescription(check.type, threshold),
                badgeIcon: this.getMilestoneIcon(check.type),
                points: threshold * 10,
                criteria: { type: check.type, threshold },
                metadata: { currentValue, achievedAt: new Date() }
              });
              achievements.push(achievement);
            }
          }
        }
      }

      return achievements;
    } catch (error) {
      console.error('Error checking milestone achievements:', error);
      return [];
    }
  }

  // Get current milestone value for a user
  static async getMilestoneValue(userId, milestoneType) {
    let query;
    
    switch (milestoneType) {
      case 'total_courses':
        query = `
          SELECT COUNT(DISTINCT course_id) as value
          FROM progress 
          WHERE user_id = $1 AND progress_value >= 100
        `;
        break;
      case 'total_skills':
        query = `
          SELECT COUNT(DISTINCT skill_name) as value
          FROM skills 
          WHERE user_id = $1 AND level >= 1
        `;
        break;
      case 'learning_hours':
        query = `
          SELECT COALESCE(SUM(time_spent), 0) / 60 as value
          FROM progress 
          WHERE user_id = $1
        `;
        break;
      case 'forum_contributions':
        // Placeholder - would need forum system
        return 0;
      default:
        return 0;
    }

    try {
      const result = await pgPool.query(query, [userId]);
      return Math.floor(result.rows[0].value || 0);
    } catch (error) {
      return 0;
    }
  }

  // Helper methods for milestone achievements
  static getMilestoneTitle(type, threshold) {
    const titles = {
      'total_courses': `Course Champion (${threshold})`,
      'total_skills': `Skill Collector (${threshold})`,
      'learning_hours': `Time Master (${threshold}h)`,
      'forum_contributions': `Community Helper (${threshold})`
    };
    return titles[type] || `Milestone Achievement (${threshold})`;
  }

  static getMilestoneDescription(type, threshold) {
    const descriptions = {
      'total_courses': `Completed ${threshold} courses`,
      'total_skills': `Learned ${threshold} different skills`,
      'learning_hours': `Spent ${threshold} hours learning`,
      'forum_contributions': `Made ${threshold} forum contributions`
    };
    return descriptions[type] || `Reached milestone of ${threshold}`;
  }

  static getMilestoneIcon(type) {
    const icons = {
      'total_courses': 'graduation-cap',
      'total_skills': 'star',
      'learning_hours': 'clock',
      'forum_contributions': 'users'
    };
    return icons[type] || 'trophy';
  }

  // Send reward notifications
  static async sendRewardNotifications(userId, rewards) {
    try {
      const notifications = [];

      // Badge notifications
      for (const badgeReward of rewards.badgesEarned) {
        notifications.push({
          userId,
          notificationType: 'badge_earned',
          title: 'New Badge Earned!',
          message: `You've earned the "${badgeReward.badge.title}" badge!`,
          data: { badgeId: badgeReward.badge.id, points: badgeReward.badge.points }
        });
      }

      // Achievement notifications
      for (const achievement of rewards.achievementsUnlocked) {
        notifications.push({
          userId,
          notificationType: 'achievement_unlocked',
          title: 'Achievement Unlocked!',
          message: `${achievement.title} - ${achievement.description}`,
          data: { achievementId: achievement.id, points: achievement.points }
        });
      }

      // Points notification
      if (rewards.pointsAwarded > 0) {
        notifications.push({
          userId,
          notificationType: 'points_earned',
          title: 'Points Earned!',
          message: `You've earned ${rewards.pointsAwarded} points!`,
          data: { points: rewards.pointsAwarded }
        });
      }

      // Insert notifications
      for (const notification of notifications) {
        await this.createNotification(notification);
      }

    } catch (error) {
      console.error('Error sending reward notifications:', error);
    }
  }

  // Create notification
  static async createNotification(notificationData) {
    const { userId, notificationType, title, message, data = {} } = notificationData;

    const query = `
      INSERT INTO achievement_notifications (user_id, notification_type, title, message, data)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        userId,
        notificationType,
        title,
        message,
        JSON.stringify(data)
      ]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Get user notifications
  static async getUserNotifications(userId, unreadOnly = false, limit = 50) {
    let query = `
      SELECT * FROM achievement_notifications 
      WHERE user_id = $1
    `;
    const params = [userId];

    if (unreadOnly) {
      query += ' AND is_read = false';
    }

    query += ' ORDER BY created_at DESC LIMIT $2';
    params.push(limit);

    try {
      const result = await pgPool.query(query, params);
      return result.rows;
    } catch (error) {
      throw error;
    }
  }

  // Mark notification as read
  static async markNotificationRead(notificationId, userId) {
    const query = `
      UPDATE achievement_notifications 
      SET is_read = true, read_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND user_id = $2
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [notificationId, userId]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Get user gamification summary
  static async getUserGamificationSummary(userId) {
    try {
      const [
        totalPoints,
        badgeProgress,
        achievementSummary,
        leaderboardPosition,
        recentNotifications
      ] = await Promise.all([
        Leaderboard.getUserTotalPoints(userId),
        Badge.getUserBadgeProgress(userId),
        Achievement.getUserAchievementSummary(userId),
        Leaderboard.getUserLeaderboardPosition(userId, 'general'),
        this.getUserNotifications(userId, true, 10)
      ]);

      return {
        points: totalPoints,
        badges: badgeProgress,
        achievements: achievementSummary,
        leaderboard: leaderboardPosition,
        notifications: recentNotifications
      };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = GamificationService;