const Progress = require('../models/Progress');
const LearningAnalytics = require('../models/LearningAnalytics');
const Achievement = require('../models/Achievement');
const SkillAssessmentService = require('../services/skillAssessmentService');
const LearningInsightsService = require('../services/learningInsightsService');

class ProgressController {
  // Update user progress
  static async updateProgress(req, res) {
    try {
      const { courseId, moduleId, progressType, progressValue, timeSpent, metadata } = req.body;
      const userId = req.user.id;

      // Validate required fields
      if (!courseId || !progressType || progressValue === undefined) {
        return res.status(400).json({
          success: false,
          message: 'Course ID, progress type, and progress value are required'
        });
      }

      // Validate progress value
      if (progressValue < 0 || progressValue > 100) {
        return res.status(400).json({
          success: false,
          message: 'Progress value must be between 0 and 100'
        });
      }

      // Update progress
      const progress = await Progress.upsert({
        userId,
        courseId,
        moduleId,
        progressType,
        progressValue,
        timeSpent: timeSpent || 0,
        metadata: metadata || {}
      });

      // Check for achievements if module/course completed
      if (progressValue >= 100) {
        if (progressType === 'course') {
          await Achievement.checkCourseCompletion(userId, courseId);
        }
        
        // Check for learning streak
        await Achievement.checkLearningStreak(userId);
      }

      res.json({
        success: true,
        data: progress,
        message: 'Progress updated successfully'
      });
    } catch (error) {
      console.error('Error updating progress:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update progress',
        error: error.message
      });
    }
  }

  // Get course progress for a user
  static async getCourseProgress(req, res) {
    try {
      const { courseId } = req.params;
      const userId = req.user.id;

      const progress = await Progress.getCourseProgress(userId, courseId);
      const completionStats = await Progress.getCourseCompletionPercentage(userId, courseId);

      res.json({
        success: true,
        data: {
          progress,
          completionStats
        }
      });
    } catch (error) {
      console.error('Error getting course progress:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get course progress',
        error: error.message
      });
    }
  }

  // Get overall user progress
  static async getUserProgress(req, res) {
    try {
      const { userId } = req.params;
      
      // Ensure user can only access their own progress or admin access
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const overallProgress = await Progress.getUserOverallProgress(userId);
      const learningStreak = await Progress.getLearningStreak(userId);

      res.json({
        success: true,
        data: {
          courses: overallProgress,
          streak: learningStreak
        }
      });
    } catch (error) {
      console.error('Error getting user progress:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user progress',
        error: error.message
      });
    }
  }

  // Get user analytics
  static async getUserAnalytics(req, res) {
    try {
      const { userId } = req.params;
      const { timeframe = 'monthly' } = req.query;
      
      // Ensure user can only access their own analytics or admin access
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      // Get different types of analytics
      const skillProgress = await LearningAnalytics.getByUserAndType(userId, 'skill_progress', timeframe, 1);
      const learningVelocity = await LearningAnalytics.getByUserAndType(userId, 'learning_velocity', timeframe, 1);
      const engagementPattern = await LearningAnalytics.getByUserAndType(userId, 'engagement_pattern', timeframe, 1);
      const performanceTrend = await LearningAnalytics.getByUserAndType(userId, 'performance_trend', timeframe, 1);
      const goalAchievement = await LearningAnalytics.getByUserAndType(userId, 'goal_achievement', timeframe, 1);

      res.json({
        success: true,
        data: {
          skillProgress: skillProgress[0] || null,
          learningVelocity: learningVelocity[0] || null,
          engagementPattern: engagementPattern[0] || null,
          performanceTrend: performanceTrend[0] || null,
          goalAchievement: goalAchievement[0] || null
        }
      });
    } catch (error) {
      console.error('Error getting user analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user analytics',
        error: error.message
      });
    }
  }

  // Get comprehensive user insights
  static async getUserInsights(req, res) {
    try {
      const { userId } = req.params;
      const { timeframe = 'monthly' } = req.query;
      
      // Ensure user can only access their own insights or admin access
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const insights = await LearningInsightsService.generateUserInsights(userId, timeframe);

      res.json({
        success: true,
        data: insights
      });
    } catch (error) {
      console.error('Error getting user insights:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user insights',
        error: error.message
      });
    }
  }

  // Get learning streak information
  static async getLearningStreak(req, res) {
    try {
      const { userId } = req.params;
      
      // Ensure user can only access their own streak or admin access
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const streak = await Progress.getLearningStreak(userId);

      res.json({
        success: true,
        data: streak
      });
    } catch (error) {
      console.error('Error getting learning streak:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get learning streak',
        error: error.message
      });
    }
  }

  // Get user achievements
  static async getUserAchievements(req, res) {
    try {
      const { userId } = req.params;
      const { limit = 50 } = req.query;
      
      // Ensure user can only access their own achievements or admin access
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const achievements = await Achievement.getUserAchievements(userId, parseInt(limit));

      res.json({
        success: true,
        data: achievements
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

  // Get achievement summary
  static async getAchievementSummary(req, res) {
    try {
      const { userId } = req.params;
      
      // Ensure user can only access their own summary or admin access
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const summary = await Achievement.getUserAchievementSummary(userId);

      res.json({
        success: true,
        data: summary
      });
    } catch (error) {
      console.error('Error getting achievement summary:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get achievement summary',
        error: error.message
      });
    }
  }

  // Create milestone
  static async createMilestone(req, res) {
    try {
      const { goalId, title, description, targetValue, unit, dueDate, priority, metadata } = req.body;
      const userId = req.user.id;

      // Validate required fields
      if (!title || !targetValue) {
        return res.status(400).json({
          success: false,
          message: 'Title and target value are required'
        });
      }

      const milestone = await Achievement.createMilestone({
        userId,
        goalId,
        title,
        description,
        targetValue,
        unit,
        dueDate,
        priority,
        metadata
      });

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
  static async updateMilestone(req, res) {
    try {
      const { milestoneId } = req.params;
      const { currentValue } = req.body;

      if (currentValue === undefined) {
        return res.status(400).json({
          success: false,
          message: 'Current value is required'
        });
      }

      const milestone = await Achievement.updateMilestoneProgress(milestoneId, currentValue);

      res.json({
        success: true,
        data: milestone,
        message: 'Milestone updated successfully'
      });
    } catch (error) {
      console.error('Error updating milestone:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update milestone',
        error: error.message
      });
    }
  }

  // Get user milestones
  static async getUserMilestones(req, res) {
    try {
      const { userId } = req.params;
      const { goalId, completed } = req.query;
      
      // Ensure user can only access their own milestones or admin access
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const completedFilter = completed === 'true' ? true : completed === 'false' ? false : null;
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
}

module.exports = ProgressController;