const Badge = require('../models/Badge');
const Achievement = require('../models/Achievement');
const Leaderboard = require('../models/Leaderboard');
const GamificationService = require('../services/gamificationService');

class GamificationController {
  // Get user's gamification dashboard
  static async getDashboard(req, res) {
    try {
      const userId = req.user.id;
      const summary = await GamificationService.getUserGamificationSummary(userId);
      
      res.json({
        success: true,
        data: summary
      });
    } catch (error) {
      console.error('Error getting gamification dashboard:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get gamification dashboard',
        error: error.message
      });
    }
  }

  // Get user badges
  static async getUserBadges(req, res) {
    try {
      const userId = req.user.id;
      const { category } = req.query;
      
      const badges = await Badge.getUserBadges(userId, category);
      const progress = await Badge.getUserBadgeProgress(userId);
      
      res.json({
        success: true,
        data: {
          badges,
          progress
        }
      });
    } catch (error) {
      console.error('Error getting user badges:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user badges',
        error: error.message
      });
    }
  }

  // Get all available badges
  static async getAllBadges(req, res) {
    try {
      const { category } = req.query;
      const badges = await Badge.getAllBadges(category);
      
      res.json({
        success: true,
        data: badges
      });
    } catch (error) {
      console.error('Error getting all badges:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get badges',
        error: error.message
      });
    }
  }

  // Get user achievements
  static async getUserAchievements(req, res) {
    try {
      const userId = req.user.id;
      const { limit = 50 } = req.query;
      
      const achievements = await Achievement.getUserAchievements(userId, parseInt(limit));
      const summary = await Achievement.getUserAchievementSummary(userId);
      
      res.json({
        success: true,
        data: {
          achievements,
          summary
        }
      });
    } catch (error) {
      console.error('Error getting user achievements:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user achievements',
        error: error.message
      });
    }
  }

  // Get user points
  static async getUserPoints(req, res) {
    try {
      const userId = req.user.id;
      const { category } = req.query;
      
      const points = category 
        ? await Leaderboard.getUserPoints(userId, category)
        : await Leaderboard.getUserPoints(userId);
      
      const totalPoints = await Leaderboard.getUserTotalPoints(userId);
      
      res.json({
        success: true,
        data: {
          points,
          total: totalPoints
        }
      });
    } catch (error) {
      console.error('Error getting user points:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user points',
        error: error.message
      });
    }
  }

  // Get leaderboard
  static async getLeaderboard(req, res) {
    try {
      const { 
        type = 'general', 
        period = 'all_time', 
        limit = 50, 
        offset = 0 
      } = req.query;
      
      const leaderboard = await Leaderboard.getLeaderboard(
        type, 
        period, 
        parseInt(limit), 
        parseInt(offset)
      );
      
      const stats = await Leaderboard.getLeaderboardStats(type, period);
      
      res.json({
        success: true,
        data: {
          leaderboard,
          stats,
          pagination: {
            limit: parseInt(limit),
            offset: parseInt(offset)
          }
        }
      });
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get leaderboard',
        error: error.message
      });
    }
  }

  // Get user's leaderboard position
  static async getUserLeaderboardPosition(req, res) {
    try {
      const userId = req.user.id;
      const { type = 'general', period = 'all_time', range = 5 } = req.query;
      
      const position = await Leaderboard.getUserLeaderboardPosition(userId, type, period);
      const aroundUser = await Leaderboard.getLeaderboardAroundUser(
        userId, 
        type, 
        period, 
        parseInt(range)
      );
      
      res.json({
        success: true,
        data: {
          position,
          aroundUser
        }
      });
    } catch (error) {
      console.error('Error getting user leaderboard position:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get leaderboard position',
        error: error.message
      });
    }
  }

  // Get user milestones
  static async getUserMilestones(req, res) {
    try {
      const userId = req.user.id;
      const { goalId, completed } = req.query;
      
      const completedFilter = completed !== undefined ? completed === 'true' : null;
      const milestones = await Achievement.getUserMilestones(userId, goalId, completedFilter);
      
      res.json({
        success: true,
        data: milestones
      });
    } catch (error) {
      console.error('Error getting user milestones:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user milestones',
        error: error.message
      });
    }
  }

  // Create milestone
  static async createMilestone(req, res) {
    try {
      const userId = req.user.id;
      const milestoneData = { ...req.body, userId };
      
      const milestone = await Achievement.createMilestone(milestoneData);
      
      res.status(201).json({
        success: true,
        data: milestone,
        message: 'Milestone created successfully'
      });
    } catch (error) {
      console.error('Error creating milestone:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create milestone',
        error: error.message
      });
    }
  }

  // Update milestone progress
  static async updateMilestoneProgress(req, res) {
    try {
      const { milestoneId } = req.params;
      const { currentValue } = req.body;
      
      const milestone = await Achievement.updateMilestoneProgress(milestoneId, currentValue);
      
      // Check if milestone completion triggers any achievements
      if (milestone.completed_at && !milestone.was_completed_before) {
        await GamificationService.processEvent(req.user.id, 'milestone_completion', {
          milestoneId: milestone.id,
          targetValue: milestone.target_value,
          currentValue: milestone.current_value
        });
      }
      
      res.json({
        success: true,
        data: milestone,
        message: 'Milestone progress updated successfully'
      });
    } catch (error) {
      console.error('Error updating milestone progress:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update milestone progress',
        error: error.message
      });
    }
  }

  // Get user notifications
  static async getUserNotifications(req, res) {
    try {
      const userId = req.user.id;
      const { unreadOnly = false, limit = 50 } = req.query;
      
      const notifications = await GamificationService.getUserNotifications(
        userId, 
        unreadOnly === 'true', 
        parseInt(limit)
      );
      
      res.json({
        success: true,
        data: notifications
      });
    } catch (error) {
      console.error('Error getting user notifications:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get notifications',
        error: error.message
      });
    }
  }

  // Mark notification as read
  static async markNotificationRead(req, res) {
    try {
      const { notificationId } = req.params;
      const userId = req.user.id;
      
      const notification = await GamificationService.markNotificationRead(notificationId, userId);
      
      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }
      
      res.json({
        success: true,
        data: notification,
        message: 'Notification marked as read'
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to mark notification as read',
        error: error.message
      });
    }
  }

  // Process gamification event (for internal use)
  static async processEvent(req, res) {
    try {
      const { userId, eventType, eventData } = req.body;
      
      const results = await GamificationService.processEvent(userId, eventType, eventData);
      
      res.json({
        success: true,
        data: results,
        message: 'Gamification event processed successfully'
      });
    } catch (error) {
      console.error('Error processing gamification event:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process gamification event',
        error: error.message
      });
    }
  }
}

module.exports = GamificationController;