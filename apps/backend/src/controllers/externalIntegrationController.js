const externalIntegrationService = require('../services/externalIntegrationService');
const { validationResult } = require('express-validator');

class ExternalIntegrationController {
  // Course discovery endpoints
  async searchCourses(req, res) {
    try {
      const { q: query, category, level, platform, page = 1, limit = 20 } = req.query;
      
      let courses;
      
      if (platform) {
        // Search specific platform
        switch (platform.toLowerCase()) {
          case 'swayam':
            courses = await externalIntegrationService.getSwayamCourses({
              category, level, page: parseInt(page), limit: parseInt(limit)
            });
            break;
          case 'coursera':
            courses = await externalIntegrationService.getCourseraCourses({
              category, level, page: parseInt(page), limit: parseInt(limit)
            });
            break;
          case 'khan_academy':
            courses = await externalIntegrationService.getKhanAcademyCourses({
              category, level, page: parseInt(page), limit: parseInt(limit)
            });
            break;
          default:
            return res.status(400).json({
              success: false,
              message: 'Invalid platform specified'
            });
        }
        
        res.json({
          success: true,
          data: {
            courses,
            total: courses.length,
            page: parseInt(page),
            limit: parseInt(limit),
            platform
          }
        });
      } else {
        // Search all platforms
        const result = await externalIntegrationService.searchAllPlatforms(query, {
          category, level, page: parseInt(page), limit: parseInt(limit)
        });
        
        res.json({
          success: true,
          data: result
        });
      }
    } catch (error) {
      console.error('Error searching courses:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to search courses',
        error: error.message
      });
    }
  }

  async getSwayamCourses(req, res) {
    try {
      const { category, level, page = 1, limit = 20 } = req.query;
      
      const courses = await externalIntegrationService.getSwayamCourses({
        category, level, page: parseInt(page), limit: parseInt(limit)
      });
      
      res.json({
        success: true,
        data: courses
      });
    } catch (error) {
      console.error('Error fetching SWAYAM courses:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch SWAYAM courses',
        error: error.message
      });
    }
  }

  async getCourseraCourses(req, res) {
    try {
      const { category, level, page = 1, limit = 20 } = req.query;
      
      const courses = await externalIntegrationService.getCourseraCourses({
        category, level, page: parseInt(page), limit: parseInt(limit)
      });
      
      res.json({
        success: true,
        data: courses
      });
    } catch (error) {
      console.error('Error fetching Coursera courses:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch Coursera courses',
        error: error.message
      });
    }
  }

  async getKhanAcademyCourses(req, res) {
    try {
      const { category, level, page = 1, limit = 20 } = req.query;
      
      const courses = await externalIntegrationService.getKhanAcademyCourses({
        category, level, page: parseInt(page), limit: parseInt(limit)
      });
      
      res.json({
        success: true,
        data: courses
      });
    } catch (error) {
      console.error('Error fetching Khan Academy courses:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch Khan Academy courses',
        error: error.message
      });
    }
  }

  // Scholarship endpoints
  async getScholarships(req, res) {
    try {
      const { field, level, country = 'India', page = 1, limit = 20 } = req.query;
      
      const scholarships = await externalIntegrationService.getScholarships({
        field, level, country, page: parseInt(page), limit: parseInt(limit)
      });
      
      res.json({
        success: true,
        data: scholarships
      });
    } catch (error) {
      console.error('Error fetching scholarships:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch scholarships',
        error: error.message
      });
    }
  }

  // Internship endpoints
  async getInternships(req, res) {
    try {
      const { field, location, type, page = 1, limit = 20 } = req.query;
      
      const internships = await externalIntegrationService.getInternships({
        field, location, type, page: parseInt(page), limit: parseInt(limit)
      });
      
      res.json({
        success: true,
        data: internships
      });
    } catch (error) {
      console.error('Error fetching internships:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch internships',
        error: error.message
      });
    }
  }

  // Content synchronization
  async syncContent(req, res) {
    try {
      const result = await externalIntegrationService.syncExternalContent();
      
      res.json({
        success: result.success,
        message: result.message
      });
    } catch (error) {
      console.error('Error syncing content:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to sync external content',
        error: error.message
      });
    }
  }

  // Service health check
  async getServiceHealth(req, res) {
    try {
      const health = await externalIntegrationService.checkServiceHealth();
      
      res.json({
        success: true,
        data: {
          services: health,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error checking service health:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to check service health',
        error: error.message
      });
    }
  }

  // Platform statistics
  async getPlatformStats(req, res) {
    try {
      const stats = {
        platforms: {
          swayam: {
            name: 'SWAYAM',
            description: 'Study Webs of Active-Learning for Young Aspiring Minds',
            type: 'Government Initiative',
            is_free: true,
            categories: ['Engineering', 'Science', 'Humanities', 'Management']
          },
          coursera: {
            name: 'Coursera',
            description: 'Online courses from top universities and companies',
            type: 'Commercial Platform',
            is_free: false,
            categories: ['Technology', 'Business', 'Data Science', 'Arts']
          },
          khan_academy: {
            name: 'Khan Academy',
            description: 'Free online courses, lessons and practice',
            type: 'Non-profit',
            is_free: true,
            categories: ['Mathematics', 'Science', 'Computing', 'Economics']
          }
        },
        total_platforms: 3,
        free_platforms: 2,
        paid_platforms: 1
      };
      
      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error fetching platform stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch platform statistics',
        error: error.message
      });
    }
  }

  // Course tracking
  async trackCourseClick(req, res) {
    try {
      const { course_id, platform, user_id } = req.body;
      
      // Log the click for analytics
      console.log(`Course click tracked: ${course_id} on ${platform} by user ${user_id}`);
      
      // In a real implementation, you would store this in a database
      // for analytics and recommendation improvements
      
      res.json({
        success: true,
        message: 'Course click tracked successfully'
      });
    } catch (error) {
      console.error('Error tracking course click:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to track course click',
        error: error.message
      });
    }
  }

  // Recommendation based on external content
  async getRecommendedCourses(req, res) {
    try {
      const userId = req.user?.id;
      const { interests, career_goals, current_level } = req.query;
      
      // Get user's interests and career goals
      const userInterests = interests ? interests.split(',') : [];
      const careerGoals = career_goals ? career_goals.split(',') : [];
      
      // Search for relevant courses across platforms
      const recommendations = [];
      
      for (const interest of userInterests) {
        const result = await externalIntegrationService.searchAllPlatforms(interest, {
          level: current_level,
          limit: 5
        });
        recommendations.push(...result.courses);
      }
      
      for (const goal of careerGoals) {
        const result = await externalIntegrationService.searchAllPlatforms(goal, {
          level: current_level,
          limit: 5
        });
        recommendations.push(...result.courses);
      }
      
      // Remove duplicates and sort by relevance
      const uniqueRecommendations = recommendations.filter((course, index, self) =>
        index === self.findIndex(c => c.external_id === course.external_id && c.platform === course.platform)
      );
      
      // Sort by rating and free courses first
      uniqueRecommendations.sort((a, b) => {
        if (a.is_free && !b.is_free) return -1;
        if (!a.is_free && b.is_free) return 1;
        return b.rating - a.rating;
      });
      
      res.json({
        success: true,
        data: {
          recommendations: uniqueRecommendations.slice(0, 20),
          total: uniqueRecommendations.length,
          based_on: {
            interests: userInterests,
            career_goals: careerGoals,
            level: current_level
          }
        }
      });
    } catch (error) {
      console.error('Error getting recommended courses:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get course recommendations',
        error: error.message
      });
    }
  }
}

module.exports = new ExternalIntegrationController();