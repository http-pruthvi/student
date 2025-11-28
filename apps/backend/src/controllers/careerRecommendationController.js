const CareerRecommendationService = require('../services/careerRecommendationService');
const CareerRecommendation = require('../models/CareerRecommendation');
const { validateRequest } = require('../utils/validation');

class CareerRecommendationController {
  constructor() {
    this.recommendationService = new CareerRecommendationService();
  }

  /**
   * Generate career recommendations for a user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async generateRecommendations(req, res) {
    try {
      const userId = req.user.id;

      // Check if user has recent recommendations (within last 24 hours)
      const recentRecommendations = await CareerRecommendation.findLatestByUserId(userId, 24);
      
      if (recentRecommendations.length > 0) {
        return res.json({
          success: true,
          data: {
            recommendations: recentRecommendations.map(rec => rec.toJSON()),
            cached: true,
            generatedAt: recentRecommendations[0].createdAt
          }
        });
      }

      // Generate new recommendations
      const recommendationResult = await this.recommendationService.generateRecommendations(userId);

      // Store recommendations in database
      const recommendationsToStore = recommendationResult.recommendations.map(rec => ({
        userId: userId,
        careerId: rec.careerId,
        careerTitle: rec.career.title,
        matchScore: rec.score,
        matchReasons: rec.matchReasons,
        skillGaps: rec.skillGaps,
        confidence: rec.score, // Use match score as confidence for now
        reasoning: `Generated based on profile analysis: ${rec.matchReasons.join('; ')}`
      }));

      const storedRecommendations = await CareerRecommendation.createBatch(recommendationsToStore);

      // Clean up old recommendations (keep only latest 50)
      await CareerRecommendation.cleanupOldRecommendations(userId, 50);

      res.json({
        success: true,
        data: {
          recommendations: storedRecommendations.map(rec => rec.toJSON()),
          profileAnalysis: recommendationResult.profileAnalysis,
          totalCareersAnalyzed: recommendationResult.totalCareersAnalyzed,
          cached: false,
          generatedAt: recommendationResult.generatedAt
        }
      });

    } catch (error) {
      console.error('Error generating career recommendations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate career recommendations',
        message: error.message
      });
    }
  }

  /**
   * Get user's career recommendations
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getUserRecommendations(req, res) {
    try {
      const userId = req.user.id;
      const limit = parseInt(req.query.limit) || 10;

      const recommendations = await CareerRecommendation.findByUserId(userId, limit);

      res.json({
        success: true,
        data: {
          recommendations: recommendations.map(rec => rec.toJSON()),
          count: recommendations.length
        }
      });

    } catch (error) {
      console.error('Error fetching user recommendations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch recommendations',
        message: error.message
      });
    }
  }

  /**
   * Get specific career recommendation details
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getRecommendationDetails(req, res) {
    try {
      const { recommendationId } = req.params;
      const userId = req.user.id;

      const recommendation = await CareerRecommendation.findById(recommendationId);

      if (!recommendation) {
        return res.status(404).json({
          success: false,
          error: 'Recommendation not found'
        });
      }

      // Ensure user can only access their own recommendations
      if (recommendation.userId !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }

      // Get additional career details from service
      const careerDetails = this.recommendationService.getCareerDetails(recommendation.careerId);

      res.json({
        success: true,
        data: {
          recommendation: recommendation.toJSON(),
          careerDetails: careerDetails
        }
      });

    } catch (error) {
      console.error('Error fetching recommendation details:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch recommendation details',
        message: error.message
      });
    }
  }

  /**
   * Provide feedback on a career recommendation
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async provideFeedback(req, res) {
    try {
      const { recommendationId } = req.params;
      const userId = req.user.id;
      const { rating, helpful, comments } = req.body;

      // Validate feedback data
      const validation = validateRequest(req.body, {
        rating: { type: 'number', min: 1, max: 5, required: true },
        helpful: { type: 'boolean', required: true },
        comments: { type: 'string', maxLength: 1000, required: false }
      });

      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          error: 'Invalid feedback data',
          details: validation.errors
        });
      }

      const recommendation = await CareerRecommendation.findById(recommendationId);

      if (!recommendation) {
        return res.status(404).json({
          success: false,
          error: 'Recommendation not found'
        });
      }

      // Ensure user can only provide feedback on their own recommendations
      if (recommendation.userId !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }

      // Update recommendation with feedback
      const feedback = {
        rating,
        helpful,
        comments: comments || null,
        providedAt: new Date().toISOString()
      };

      const updatedRecommendation = await recommendation.updateFeedback(feedback);

      res.json({
        success: true,
        data: {
          recommendation: updatedRecommendation.toJSON()
        },
        message: 'Feedback recorded successfully'
      });

    } catch (error) {
      console.error('Error providing feedback:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to record feedback',
        message: error.message
      });
    }
  }

  /**
   * Get career details by career ID
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getCareerDetails(req, res) {
    try {
      const { careerId } = req.params;

      const careerDetails = this.recommendationService.getCareerDetails(careerId);

      if (!careerDetails) {
        return res.status(404).json({
          success: false,
          error: 'Career not found'
        });
      }

      res.json({
        success: true,
        data: {
          career: careerDetails,
          careerId: careerId
        }
      });

    } catch (error) {
      console.error('Error fetching career details:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch career details',
        message: error.message
      });
    }
  }

  /**
   * Get all available careers
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getAllCareers(req, res) {
    try {
      const careers = this.recommendationService.getAllCareers();

      res.json({
        success: true,
        data: {
          careers: Object.entries(careers).map(([careerId, career]) => ({
            careerId,
            ...career
          })),
          count: Object.keys(careers).length
        }
      });

    } catch (error) {
      console.error('Error fetching all careers:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch careers',
        message: error.message
      });
    }
  }

  /**
   * Get careers by category
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getCareersByCategory(req, res) {
    try {
      const { category } = req.params;

      const careers = this.recommendationService.getCareersByCategory(category);

      res.json({
        success: true,
        data: {
          careers: careers,
          category: category,
          count: careers.length
        }
      });

    } catch (error) {
      console.error('Error fetching careers by category:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch careers by category',
        message: error.message
      });
    }
  }

  /**
   * Get user's recommendation statistics
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getUserStats(req, res) {
    try {
      const userId = req.user.id;

      const stats = await CareerRecommendation.getUserStats(userId);

      res.json({
        success: true,
        data: {
          stats: {
            totalRecommendations: parseInt(stats.total_recommendations) || 0,
            averageMatchScore: parseFloat(stats.average_match_score) || 0,
            bestMatchScore: parseFloat(stats.best_match_score) || 0,
            uniqueCareersRecommended: parseInt(stats.unique_careers_recommended) || 0,
            recommendationsWithFeedback: parseInt(stats.recommendations_with_feedback) || 0
          }
        }
      });

    } catch (error) {
      console.error('Error fetching user stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch user statistics',
        message: error.message
      });
    }
  }

  /**
   * Get recommendation engine statistics
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getEngineStats(req, res) {
    try {
      const engineStats = this.recommendationService.getStats();
      const globalStats = await CareerRecommendation.getGlobalStats();

      res.json({
        success: true,
        data: {
          engineStats: engineStats,
          globalStats: {
            totalRecommendations: parseInt(globalStats.total_recommendations) || 0,
            uniqueUsers: parseInt(globalStats.unique_users) || 0,
            uniqueCareers: parseInt(globalStats.unique_careers) || 0,
            averageMatchScore: parseFloat(globalStats.average_match_score) || 0,
            recommendationsWithFeedback: parseInt(globalStats.recommendations_with_feedback) || 0
          }
        }
      });

    } catch (error) {
      console.error('Error fetching engine stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch engine statistics',
        message: error.message
      });
    }
  }

  /**
   * Force regenerate recommendations (bypass cache)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async forceRegenerateRecommendations(req, res) {
    try {
      const userId = req.user.id;

      // Generate new recommendations
      const recommendationResult = await this.recommendationService.generateRecommendations(userId);

      // Store recommendations in database
      const recommendationsToStore = recommendationResult.recommendations.map(rec => ({
        userId: userId,
        careerId: rec.careerId,
        careerTitle: rec.career.title,
        matchScore: rec.score,
        matchReasons: rec.matchReasons,
        skillGaps: rec.skillGaps,
        confidence: rec.score,
        reasoning: `Force regenerated based on profile analysis: ${rec.matchReasons.join('; ')}`
      }));

      const storedRecommendations = await CareerRecommendation.createBatch(recommendationsToStore);

      // Clean up old recommendations
      await CareerRecommendation.cleanupOldRecommendations(userId, 50);

      res.json({
        success: true,
        data: {
          recommendations: storedRecommendations.map(rec => rec.toJSON()),
          profileAnalysis: recommendationResult.profileAnalysis,
          totalCareersAnalyzed: recommendationResult.totalCareersAnalyzed,
          cached: false,
          generatedAt: recommendationResult.generatedAt
        },
        message: 'Recommendations regenerated successfully'
      });

    } catch (error) {
      console.error('Error force regenerating recommendations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to regenerate recommendations',
        message: error.message
      });
    }
  }
}

module.exports = CareerRecommendationController;