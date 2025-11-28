const User = require('../models/User');
const Course = require('../models/Course');
const { validationResult } = require('express-validator');

class AdminController {
  // Dashboard and overview
  async getDashboard(req, res) {
    try {
      // Get system statistics
      const stats = await this.getSystemStats();
      
      res.json({
        success: true,
        data: {
          stats,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error fetching admin dashboard:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard data',
        error: error.message
      });
    }
  }

  async getSystemStats() {
    // This would typically query your database
    // For now, returning mock data
    return {
      users: {
        total: 15420,
        active: 12350,
        new_this_month: 1250,
        growth_rate: 8.5
      },
      courses: {
        total: 450,
        published: 380,
        draft: 70,
        completion_rate: 72.3
      },
      content: {
        videos: 1250,
        documents: 890,
        quizzes: 340,
        total_size_gb: 125.7
      },
      engagement: {
        daily_active_users: 3420,
        avg_session_duration: 28.5,
        bounce_rate: 15.2,
        retention_rate: 68.9
      },
      revenue: {
        monthly: 45600,
        yearly: 487200,
        growth: 12.3,
        conversion_rate: 4.2
      }
    };
  }

  // User management
  async getUsers(req, res) {
    try {
      const { page = 1, limit = 20, search, role, status } = req.query;
      
      // Build query filters
      const filters = {};
      if (search) {
        filters.$or = [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }
      if (role) filters.role = role;
      if (status) filters.status = status;

      // Get users with pagination
      const users = await User.find(filters)
        .select('-password')
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .sort({ created_at: -1 });

      const total = await User.countDocuments(filters);

      res.json({
        success: true,
        data: {
          users,
          pagination: {
            current_page: parseInt(page),
            total_pages: Math.ceil(total / limit),
            total_users: total,
            per_page: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch users',
        error: error.message
      });
    }
  }

  async getUserDetails(req, res) {
    try {
      const { userId } = req.params;
      
      const user = await User.findById(userId).select('-password');
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Get additional user data (courses, progress, etc.)
      const userData = {
        ...user.toObject(),
        courses_enrolled: 12, // Mock data
        courses_completed: 8,
        total_learning_hours: 45.5,
        last_activity: new Date(),
        achievements: 15
      };

      res.json({
        success: true,
        data: userData
      });
    } catch (error) {
      console.error('Error fetching user details:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user details',
        error: error.message
      });
    }
  }

  async updateUser(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { userId } = req.params;
      const updateData = req.body;

      // Remove sensitive fields
      delete updateData.password;
      delete updateData._id;

      const user = await User.findByIdAndUpdate(
        userId,
        { ...updateData, updated_at: new Date() },
        { new: true, runValidators: true }
      ).select('-password');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: user,
        message: 'User updated successfully'
      });
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update user',
        error: error.message
      });
    }
  }

  async deleteUser(req, res) {
    try {
      const { userId } = req.params;
      
      const user = await User.findByIdAndUpdate(
        userId,
        { status: 'deleted', deleted_at: new Date() },
        { new: true }
      );

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete user',
        error: error.message
      });
    }
  }

  // Content management
  async getContent(req, res) {
    try {
      const { page = 1, limit = 20, type, status, search } = req.query;
      
      // Build query filters
      const filters = {};
      if (type) filters.type = type;
      if (status) filters.status = status;
      if (search) {
        filters.$or = [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ];
      }

      // Mock content data
      const content = [
        {
          id: 1,
          title: 'Introduction to Programming',
          type: 'course',
          status: 'published',
          author: 'Dr. Smith',
          created_at: new Date(),
          updated_at: new Date(),
          views: 1250,
          enrollments: 890
        },
        {
          id: 2,
          title: 'Data Structures and Algorithms',
          type: 'course',
          status: 'draft',
          author: 'Prof. Johnson',
          created_at: new Date(),
          updated_at: new Date(),
          views: 0,
          enrollments: 0
        }
      ];

      res.json({
        success: true,
        data: {
          content,
          pagination: {
            current_page: parseInt(page),
            total_pages: Math.ceil(content.length / limit),
            total_items: content.length,
            per_page: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Error fetching content:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch content',
        error: error.message
      });
    }
  }

  async updateContent(req, res) {
    try {
      const { contentId } = req.params;
      const updateData = req.body;

      // Mock update
      res.json({
        success: true,
        message: 'Content updated successfully',
        data: {
          id: contentId,
          ...updateData,
          updated_at: new Date()
        }
      });
    } catch (error) {
      console.error('Error updating content:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update content',
        error: error.message
      });
    }
  }

  // System configuration
  async getSystemConfig(req, res) {
    try {
      const config = {
        general: {
          site_name: 'Career Education Advisor',
          site_description: 'AI-powered career guidance platform',
          maintenance_mode: false,
          registration_enabled: true,
          email_verification_required: true
        },
        features: {
          ai_recommendations: true,
          community_features: true,
          gamification: true,
          analytics: true,
          multilingual: true
        },
        limits: {
          max_file_size_mb: 100,
          max_users_per_mentor: 10,
          session_timeout_minutes: 60,
          api_rate_limit: 1000
        },
        integrations: {
          swayam_enabled: true,
          coursera_enabled: false,
          khan_academy_enabled: true,
          email_service: 'smtp',
          storage_service: 'local'
        }
      };

      res.json({
        success: true,
        data: config
      });
    } catch (error) {
      console.error('Error fetching system config:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch system configuration',
        error: error.message
      });
    }
  }

  async updateSystemConfig(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const configData = req.body;

      // Mock update
      res.json({
        success: true,
        message: 'System configuration updated successfully',
        data: {
          ...configData,
          updated_at: new Date(),
          updated_by: req.user.id
        }
      });
    } catch (error) {
      console.error('Error updating system config:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update system configuration',
        error: error.message
      });
    }
  }

  // Analytics and reports
  async getAnalytics(req, res) {
    try {
      const { period = '30d', metric } = req.query;
      
      const analytics = {
        user_growth: {
          labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
          data: [120, 150, 180, 200]
        },
        course_completion: {
          labels: ['Programming', 'Data Science', 'Web Dev', 'AI/ML'],
          data: [85, 72, 90, 68]
        },
        engagement: {
          daily_active: 3420,
          weekly_active: 12500,
          monthly_active: 35600,
          avg_session: 28.5
        },
        revenue: {
          current_month: 45600,
          previous_month: 42300,
          growth: 7.8,
          projections: 48900
        }
      };

      res.json({
        success: true,
        data: analytics,
        period,
        generated_at: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch analytics',
        error: error.message
      });
    }
  }

  async generateReport(req, res) {
    try {
      const { type, format = 'json', date_range } = req.body;
      
      const report = {
        id: `report_${Date.now()}`,
        type,
        format,
        date_range,
        status: 'generated',
        created_at: new Date(),
        download_url: `/api/admin/reports/download/${Date.now()}`,
        data: {
          summary: 'Report generated successfully',
          total_records: 1250,
          file_size: '2.5 MB'
        }
      };

      res.json({
        success: true,
        data: report,
        message: 'Report generated successfully'
      });
    } catch (error) {
      console.error('Error generating report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate report',
        error: error.message
      });
    }
  }

  // Moderation
  async getModerationQueue(req, res) {
    try {
      const { page = 1, limit = 20, type, status } = req.query;
      
      const moderationItems = [
        {
          id: 1,
          type: 'discussion',
          content_id: 123,
          title: 'Inappropriate discussion title',
          reported_by: 'user123',
          reason: 'spam',
          status: 'pending',
          created_at: new Date(),
          priority: 'high'
        },
        {
          id: 2,
          type: 'post',
          content_id: 456,
          title: 'Offensive comment in forum',
          reported_by: 'user456',
          reason: 'harassment',
          status: 'pending',
          created_at: new Date(),
          priority: 'medium'
        }
      ];

      res.json({
        success: true,
        data: {
          items: moderationItems,
          pagination: {
            current_page: parseInt(page),
            total_pages: 1,
            total_items: moderationItems.length,
            per_page: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Error fetching moderation queue:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch moderation queue',
        error: error.message
      });
    }
  }

  async moderateContent(req, res) {
    try {
      const { itemId } = req.params;
      const { action, reason } = req.body;
      
      if (!['approve', 'reject', 'delete'].includes(action)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid moderation action'
        });
      }

      res.json({
        success: true,
        message: `Content ${action}ed successfully`,
        data: {
          item_id: itemId,
          action,
          reason,
          moderated_by: req.user.id,
          moderated_at: new Date()
        }
      });
    } catch (error) {
      console.error('Error moderating content:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to moderate content',
        error: error.message
      });
    }
  }

  // System health and monitoring
  async getSystemHealth(req, res) {
    try {
      const health = {
        status: 'healthy',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        cpu: process.cpuUsage(),
        services: {
          database: { status: 'connected', response_time: 15 },
          redis: { status: 'connected', response_time: 5 },
          external_apis: { status: 'partial', response_time: 250 },
          file_storage: { status: 'connected', response_time: 8 }
        },
        metrics: {
          requests_per_minute: 450,
          error_rate: 0.02,
          avg_response_time: 120,
          active_connections: 234
        }
      };

      res.json({
        success: true,
        data: health,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error fetching system health:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch system health',
        error: error.message
      });
    }
  }
}

module.exports = new AdminController();