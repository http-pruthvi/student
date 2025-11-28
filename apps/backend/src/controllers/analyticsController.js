const LearningInsightsService = require('../services/learningInsightsService');
const { pgPool } = require('../config/database');
const PDFDocument = require('pdfkit');
const { Parser } = require('json2csv');

class AnalyticsController {
  // Get comprehensive analytics for a user
  static async getUserAnalytics(req, res) {
    try {
      const { userId } = req.params;
      const { timeframe = 'monthly' } = req.query;

      // Validate user access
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
      console.error('Error fetching user analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch analytics data'
      });
    }
  }

  // Get comparative analytics
  static async getComparativeAnalytics(req, res) {
    try {
      const { userId } = req.params;
      const { timeframe = 'monthly', cohortId } = req.query;

      // Validate user access
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const comparisonData = await this.generateComparativeData(userId, timeframe, cohortId);

      res.json({
        success: true,
        data: comparisonData
      });
    } catch (error) {
      console.error('Error fetching comparative analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch comparative analytics'
      });
    }
  }

  // Get admin analytics (system-wide)
  static async getAdminAnalytics(req, res) {
    try {
      // Check admin access
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Admin access required'
        });
      }

      const { timeframe = 'monthly' } = req.query;
      const adminData = await this.generateAdminAnalytics(timeframe);

      res.json({
        success: true,
        data: adminData
      });
    } catch (error) {
      console.error('Error fetching admin analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch admin analytics'
      });
    }
  }

  // Export analytics report
  static async exportReport(req, res) {
    try {
      const { userId, timeframe = 'monthly', format = 'pdf', includeCharts = false } = req.body;

      // Validate user access
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const insights = await LearningInsightsService.generateUserInsights(userId, timeframe);

      switch (format) {
        case 'pdf':
          await this.generatePDFReport(res, insights, userId, timeframe);
          break;
        case 'csv':
          await this.generateCSVReport(res, insights, userId, timeframe);
          break;
        case 'json':
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Content-Disposition', `attachment; filename=analytics-${userId}-${timeframe}.json`);
          res.json(insights);
          break;
        default:
          res.status(400).json({
            success: false,
            message: 'Unsupported export format'
          });
      }
    } catch (error) {
      console.error('Error exporting report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to export report'
      });
    }
  }

  // Export admin report
  static async exportAdminReport(req, res) {
    try {
      // Check admin access
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Admin access required'
        });
      }

      const { timeframe = 'monthly', format = 'pdf' } = req.body;
      const adminData = await this.generateAdminAnalytics(timeframe);

      switch (format) {
        case 'pdf':
          await this.generateAdminPDFReport(res, adminData, timeframe);
          break;
        case 'csv':
          await this.generateAdminCSVReport(res, adminData, timeframe);
          break;
        case 'json':
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Content-Disposition', `attachment; filename=admin-analytics-${timeframe}.json`);
          res.json(adminData);
          break;
        default:
          res.status(400).json({
            success: false,
            message: 'Unsupported export format'
          });
      }
    } catch (error) {
      console.error('Error exporting admin report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to export admin report'
      });
    }
  }

  // Generate comparative data
  static async generateComparativeData(userId, timeframe, cohortId) {
    const timeframeCondition = this.getTimeframeCondition(timeframe);
    
    // Get user data
    const userQuery = `
      SELECT 
        u.id,
        u.name,
        COUNT(DISTINCT p.course_id) as courses_completed,
        COUNT(DISTINCT s.id) as skills_acquired,
        SUM(p.time_spent) as time_spent,
        AVG(p.progress_value) as average_progress,
        COUNT(DISTINCT g.id) FILTER (WHERE g.status = 'completed') as goals_achieved
      FROM users u
      LEFT JOIN progress p ON u.id = p.user_id AND p.updated_at >= ${timeframeCondition}
      LEFT JOIN skills s ON u.id = s.user_id
      LEFT JOIN goals g ON u.id = g.user_id AND g.updated_at >= ${timeframeCondition}
      WHERE u.id = $1
      GROUP BY u.id, u.name
    `;

    const userResult = await pgPool.query(userQuery, [userId]);
    const userData = userResult.rows[0];

    // Get peer averages
    const peerQuery = `
      SELECT 
        AVG(courses_completed) as avg_courses_completed,
        AVG(skills_acquired) as avg_skills_acquired,
        AVG(time_spent) as avg_time_spent,
        AVG(average_progress) as avg_average_progress,
        AVG(goals_achieved) as avg_goals_achieved,
        COUNT(*) as peer_count
      FROM (
        SELECT 
          u.id,
          COUNT(DISTINCT p.course_id) as courses_completed,
          COUNT(DISTINCT s.id) as skills_acquired,
          SUM(p.time_spent) as time_spent,
          AVG(p.progress_value) as average_progress,
          COUNT(DISTINCT g.id) FILTER (WHERE g.status = 'completed') as goals_achieved
        FROM users u
        LEFT JOIN progress p ON u.id = p.user_id AND p.updated_at >= ${timeframeCondition}
        LEFT JOIN skills s ON u.id = s.user_id
        LEFT JOIN goals g ON u.id = g.user_id AND g.updated_at >= ${timeframeCondition}
        WHERE u.id != $1 ${cohortId ? 'AND u.cohort_id = $2' : ''}
        GROUP BY u.id
      ) peer_stats
    `;

    const peerParams = cohortId ? [userId, cohortId] : [userId];
    const peerResult = await pgPool.query(peerQuery, peerParams);
    const peerData = peerResult.rows[0];

    // Calculate percentile
    const percentileQuery = `
      WITH user_scores AS (
        SELECT 
          u.id,
          (COUNT(DISTINCT p.course_id) * 10 + 
           COUNT(DISTINCT s.id) * 5 + 
           AVG(p.progress_value) * 2 + 
           COUNT(DISTINCT g.id) FILTER (WHERE g.status = 'completed') * 15) as score
        FROM users u
        LEFT JOIN progress p ON u.id = p.user_id AND p.updated_at >= ${timeframeCondition}
        LEFT JOIN skills s ON u.id = s.user_id
        LEFT JOIN goals g ON u.id = g.user_id AND g.updated_at >= ${timeframeCondition}
        ${cohortId ? 'WHERE u.cohort_id = $2' : ''}
        GROUP BY u.id
      ),
      user_rank AS (
        SELECT 
          id,
          score,
          PERCENT_RANK() OVER (ORDER BY score) * 100 as percentile
        FROM user_scores
      )
      SELECT percentile, score FROM user_rank WHERE id = $1
    `;

    const percentileParams = cohortId ? [userId, cohortId] : [userId];
    const percentileResult = await pgPool.query(percentileQuery, percentileParams);
    const percentileData = percentileResult.rows[0];

    // Get weekly progress data
    const weeklyQuery = `
      WITH weekly_data AS (
        SELECT 
          DATE_TRUNC('week', updated_at) as week,
          user_id,
          AVG(progress_value) as progress,
          SUM(time_spent) as time_spent
        FROM progress
        WHERE updated_at >= ${timeframeCondition}
        GROUP BY week, user_id
      )
      SELECT 
        week,
        AVG(CASE WHEN user_id = $1 THEN progress END) as user_progress,
        AVG(CASE WHEN user_id != $1 THEN progress END) as peer_progress,
        AVG(CASE WHEN user_id = $1 THEN time_spent END) as user_time_spent,
        AVG(CASE WHEN user_id != $1 THEN time_spent END) as peer_time_spent
      FROM weekly_data
      GROUP BY week
      ORDER BY week
    `;

    const weeklyResult = await pgPool.query(weeklyQuery, [userId]);

    return {
      user: {
        id: userData.id,
        name: userData.name,
        metrics: {
          coursesCompleted: parseInt(userData.courses_completed || 0),
          skillsAcquired: parseInt(userData.skills_acquired || 0),
          timeSpent: parseInt(userData.time_spent || 0),
          averageProgress: parseFloat(userData.average_progress || 0),
          goalsAchieved: parseInt(userData.goals_achieved || 0)
        },
        weeklyProgress: weeklyResult.rows.map(row => ({
          week: row.week,
          progress: parseFloat(row.user_progress || 0),
          timeSpent: parseInt(row.user_time_spent || 0)
        }))
      },
      peers: {
        averageMetrics: {
          coursesCompleted: parseFloat(peerData.avg_courses_completed || 0),
          skillsAcquired: parseFloat(peerData.avg_skills_acquired || 0),
          timeSpent: parseFloat(peerData.avg_time_spent || 0),
          averageProgress: parseFloat(peerData.avg_average_progress || 0),
          goalsAchieved: parseFloat(peerData.avg_goals_achieved || 0)
        },
        weeklyProgress: weeklyResult.rows.map(row => ({
          week: row.week,
          progress: parseFloat(row.peer_progress || 0),
          timeSpent: parseInt(row.peer_time_spent || 0)
        })),
        percentile: parseFloat(percentileData?.percentile || 0)
      },
      cohort: {
        name: cohortId ? `Cohort ${cohortId}` : 'All Users',
        size: parseInt(peerData.peer_count || 0) + 1,
        topPerformers: [] // Would be populated with actual top performers
      },
      benchmarks: {
        industry: {
          coursesCompleted: 5,
          skillsAcquired: 10,
          timeSpent: 7200 // 2 hours
        },
        recommended: {
          coursesCompleted: 8,
          skillsAcquired: 15,
          timeSpent: 10800 // 3 hours
        }
      }
    };
  }

  // Generate admin analytics
  static async generateAdminAnalytics(timeframe) {
    const timeframeCondition = this.getTimeframeCondition(timeframe);

    // System metrics
    const systemQuery = `
      SELECT 
        COUNT(DISTINCT u.id) as total_users,
        COUNT(DISTINCT CASE WHEN p.updated_at >= CURRENT_DATE - INTERVAL '7 days' THEN u.id END) as active_users,
        COUNT(DISTINCT CASE WHEN u.created_at >= CURRENT_DATE - INTERVAL '30 days' THEN u.id END) as new_users_this_month,
        COUNT(DISTINCT c.id) as total_courses,
        COUNT(CASE WHEN p.progress_value >= 100 THEN 1 END) as total_completions,
        AVG(p.progress_value) as average_completion_rate,
        SUM(p.time_spent) as total_time_spent
      FROM users u
      LEFT JOIN progress p ON u.id = p.user_id AND p.updated_at >= ${timeframeCondition}
      LEFT JOIN courses c ON 1=1
    `;

    const systemResult = await pgPool.query(systemQuery);
    const systemMetrics = systemResult.rows[0];

    // User engagement
    const engagementQuery = `
      SELECT 
        DATE(updated_at) as date,
        COUNT(DISTINCT user_id) as count
      FROM progress
      WHERE updated_at >= ${timeframeCondition}
      GROUP BY DATE(updated_at)
      ORDER BY date
    `;

    const engagementResult = await pgPool.query(engagementQuery);

    // Content analytics
    const contentQuery = `
      SELECT 
        c.id,
        c.title,
        COUNT(DISTINCT p.user_id) as enrollments,
        AVG(CASE WHEN p.progress_value >= 100 THEN 100 ELSE p.progress_value END) as completion_rate,
        4.5 as average_rating -- Placeholder
      FROM courses c
      LEFT JOIN progress p ON c.id = p.course_id
      GROUP BY c.id, c.title
      ORDER BY enrollments DESC
      LIMIT 10
    `;

    const contentResult = await pgPool.query(contentQuery);

    return {
      systemMetrics: {
        totalUsers: parseInt(systemMetrics.total_users || 0),
        activeUsers: parseInt(systemMetrics.active_users || 0),
        newUsersThisMonth: parseInt(systemMetrics.new_users_this_month || 0),
        totalCourses: parseInt(systemMetrics.total_courses || 0),
        totalCompletions: parseInt(systemMetrics.total_completions || 0),
        averageCompletionRate: parseFloat(systemMetrics.average_completion_rate || 0),
        totalTimeSpent: parseInt(systemMetrics.total_time_spent || 0),
        systemUptime: 99.9 // Placeholder
      },
      userEngagement: {
        dailyActiveUsers: engagementResult.rows.map(row => ({
          date: row.date,
          count: parseInt(row.count)
        })),
        userRetention: {
          day1: 85.0, // Placeholder
          day7: 65.0,
          day30: 45.0
        },
        engagementByHour: Array.from({ length: 24 }, (_, hour) => ({
          hour,
          users: Math.floor(Math.random() * 100) + 10 // Placeholder
        }))
      },
      contentAnalytics: {
        popularCourses: contentResult.rows.map(row => ({
          id: row.id,
          title: row.title,
          enrollments: parseInt(row.enrollments || 0),
          completionRate: parseFloat(row.completion_rate || 0),
          averageRating: parseFloat(row.average_rating || 0)
        })),
        contentUsage: [
          { type: 'Videos', count: 1500, totalTime: 45000 },
          { type: 'PDFs', count: 800, totalTime: 25000 },
          { type: 'Quizzes', count: 600, totalTime: 15000 },
          { type: 'Interactive', count: 400, totalTime: 20000 }
        ],
        skillDistribution: [
          { skill: 'JavaScript', userCount: 250, averageLevel: 3.2 },
          { skill: 'Python', userCount: 200, averageLevel: 2.8 },
          { skill: 'React', userCount: 180, averageLevel: 3.5 },
          { skill: 'Node.js', userCount: 150, averageLevel: 3.0 },
          { skill: 'SQL', userCount: 120, averageLevel: 2.5 }
        ]
      },
      performanceMetrics: {
        systemPerformance: {
          averageResponseTime: 250,
          errorRate: 0.5,
          throughput: 1200
        },
        userSatisfaction: {
          averageRating: 4.3,
          npsScore: 72,
          supportTickets: 15
        }
      }
    };
  }

  // Generate PDF report
  static async generatePDFReport(res, data, userId, timeframe) {
    const doc = new PDFDocument();
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=analytics-${userId}-${timeframe}.pdf`);
    
    doc.pipe(res);

    // Title
    doc.fontSize(20).text('Learning Analytics Report', 50, 50);
    doc.fontSize(12).text(`User ID: ${userId}`, 50, 80);
    doc.text(`Timeframe: ${timeframe}`, 50, 95);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 50, 110);

    // Summary
    doc.fontSize(16).text('Summary', 50, 140);
    doc.fontSize(12);
    doc.text(`Courses Engaged: ${data.summary.coursesEngaged}`, 50, 165);
    doc.text(`Modules Completed: ${data.summary.modulesCompleted}`, 50, 180);
    doc.text(`Total Time Spent: ${Math.round(data.summary.totalTimeSpent / 3600)} hours`, 50, 195);
    doc.text(`Active Days: ${data.summary.activeDays}`, 50, 210);
    doc.text(`Average Progress: ${data.summary.averageProgress}%`, 50, 225);

    // Skills
    doc.fontSize(16).text('Skills Overview', 50, 260);
    doc.fontSize(12);
    doc.text(`Total Skills: ${data.summary.totalSkills}`, 50, 285);
    doc.text(`Average Skill Level: ${data.summary.averageSkillLevel}/5`, 50, 300);
    doc.text(`Advanced Skills: ${data.summary.advancedSkills}`, 50, 315);

    // Goals
    doc.fontSize(16).text('Goals Progress', 50, 350);
    doc.fontSize(12);
    doc.text(`Total Goals: ${data.summary.totalGoals}`, 50, 375);
    doc.text(`Completed Goals: ${data.summary.completedGoals}`, 50, 390);
    doc.text(`Average Goal Progress: ${data.summary.averageGoalProgress}%`, 50, 405);

    // Performance Insights
    if (data.performance.insights.length > 0) {
      doc.fontSize(16).text('Key Insights', 50, 440);
      doc.fontSize(12);
      let yPos = 465;
      data.performance.insights.forEach((insight, index) => {
        doc.text(`• ${insight}`, 50, yPos);
        yPos += 15;
      });
    }

    doc.end();
  }

  // Generate CSV report
  static async generateCSVReport(res, data, userId, timeframe) {
    const csvData = [
      {
        metric: 'Courses Engaged',
        value: data.summary.coursesEngaged,
        timeframe: timeframe
      },
      {
        metric: 'Modules Completed',
        value: data.summary.modulesCompleted,
        timeframe: timeframe
      },
      {
        metric: 'Total Time Spent (hours)',
        value: Math.round(data.summary.totalTimeSpent / 3600),
        timeframe: timeframe
      },
      {
        metric: 'Active Days',
        value: data.summary.activeDays,
        timeframe: timeframe
      },
      {
        metric: 'Average Progress (%)',
        value: data.summary.averageProgress,
        timeframe: timeframe
      },
      {
        metric: 'Total Skills',
        value: data.summary.totalSkills,
        timeframe: timeframe
      },
      {
        metric: 'Average Skill Level',
        value: data.summary.averageSkillLevel,
        timeframe: timeframe
      },
      {
        metric: 'Advanced Skills',
        value: data.summary.advancedSkills,
        timeframe: timeframe
      },
      {
        metric: 'Total Goals',
        value: data.summary.totalGoals,
        timeframe: timeframe
      },
      {
        metric: 'Completed Goals',
        value: data.summary.completedGoals,
        timeframe: timeframe
      },
      {
        metric: 'Average Goal Progress (%)',
        value: data.summary.averageGoalProgress,
        timeframe: timeframe
      }
    ];

    const parser = new Parser();
    const csv = parser.parse(csvData);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=analytics-${userId}-${timeframe}.csv`);
    res.send(csv);
  }

  // Generate admin PDF report
  static async generateAdminPDFReport(res, data, timeframe) {
    const doc = new PDFDocument();
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=admin-analytics-${timeframe}.pdf`);
    
    doc.pipe(res);

    // Title
    doc.fontSize(20).text('Admin Analytics Report', 50, 50);
    doc.fontSize(12).text(`Timeframe: ${timeframe}`, 50, 80);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 50, 95);

    // System Metrics
    doc.fontSize(16).text('System Overview', 50, 125);
    doc.fontSize(12);
    doc.text(`Total Users: ${data.systemMetrics.totalUsers}`, 50, 150);
    doc.text(`Active Users: ${data.systemMetrics.activeUsers}`, 50, 165);
    doc.text(`New Users This Month: ${data.systemMetrics.newUsersThisMonth}`, 50, 180);
    doc.text(`Total Courses: ${data.systemMetrics.totalCourses}`, 50, 195);
    doc.text(`Total Completions: ${data.systemMetrics.totalCompletions}`, 50, 210);
    doc.text(`Average Completion Rate: ${data.systemMetrics.averageCompletionRate.toFixed(1)}%`, 50, 225);

    // Performance Metrics
    doc.fontSize(16).text('System Performance', 50, 260);
    doc.fontSize(12);
    doc.text(`Average Response Time: ${data.performanceMetrics.systemPerformance.averageResponseTime}ms`, 50, 285);
    doc.text(`Error Rate: ${data.performanceMetrics.systemPerformance.errorRate}%`, 50, 300);
    doc.text(`System Uptime: ${data.systemMetrics.systemUptime}%`, 50, 315);

    // User Satisfaction
    doc.fontSize(16).text('User Satisfaction', 50, 350);
    doc.fontSize(12);
    doc.text(`Average Rating: ${data.performanceMetrics.userSatisfaction.averageRating}/5`, 50, 375);
    doc.text(`NPS Score: ${data.performanceMetrics.userSatisfaction.npsScore}`, 50, 390);
    doc.text(`Support Tickets: ${data.performanceMetrics.userSatisfaction.supportTickets}`, 50, 405);

    doc.end();
  }

  // Generate admin CSV report
  static async generateAdminCSVReport(res, data, timeframe) {
    const csvData = [
      { category: 'System', metric: 'Total Users', value: data.systemMetrics.totalUsers },
      { category: 'System', metric: 'Active Users', value: data.systemMetrics.activeUsers },
      { category: 'System', metric: 'New Users This Month', value: data.systemMetrics.newUsersThisMonth },
      { category: 'System', metric: 'Total Courses', value: data.systemMetrics.totalCourses },
      { category: 'System', metric: 'Total Completions', value: data.systemMetrics.totalCompletions },
      { category: 'System', metric: 'Average Completion Rate (%)', value: data.systemMetrics.averageCompletionRate },
      { category: 'Performance', metric: 'Average Response Time (ms)', value: data.performanceMetrics.systemPerformance.averageResponseTime },
      { category: 'Performance', metric: 'Error Rate (%)', value: data.performanceMetrics.systemPerformance.errorRate },
      { category: 'Performance', metric: 'System Uptime (%)', value: data.systemMetrics.systemUptime },
      { category: 'Satisfaction', metric: 'Average Rating', value: data.performanceMetrics.userSatisfaction.averageRating },
      { category: 'Satisfaction', metric: 'NPS Score', value: data.performanceMetrics.userSatisfaction.npsScore },
      { category: 'Satisfaction', metric: 'Support Tickets', value: data.performanceMetrics.userSatisfaction.supportTickets }
    ];

    const parser = new Parser();
    const csv = parser.parse(csvData);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=admin-analytics-${timeframe}.csv`);
    res.send(csv);
  }

  // Helper method to get timeframe condition
  static getTimeframeCondition(timeframe) {
    switch (timeframe) {
      case 'daily':
        return 'CURRENT_DATE';
      case 'weekly':
        return 'CURRENT_DATE - INTERVAL \'7 days\'';
      case 'monthly':
        return 'CURRENT_DATE - INTERVAL \'30 days\'';
      case 'quarterly':
        return 'CURRENT_DATE - INTERVAL \'90 days\'';
      case 'yearly':
        return 'CURRENT_DATE - INTERVAL \'365 days\'';
      default:
        return 'CURRENT_DATE - INTERVAL \'30 days\'';
    }
  }
}

module.exports = AnalyticsController;