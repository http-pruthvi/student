const LearningAnalytics = require('../models/LearningAnalytics');
const Progress = require('../models/Progress');
const Skill = require('../models/Skill');
const Goal = require('../models/Goal');
const { pgPool } = require('../config/database');

class LearningInsightsService {
  // Generate comprehensive learning insights for a user
  static async generateUserInsights(userId, timeframe = 'monthly') {
    try {
      const insights = {
        summary: await this.generateSummaryInsights(userId, timeframe),
        performance: await this.generatePerformanceInsights(userId, timeframe),
        engagement: await this.generateEngagementInsights(userId, timeframe),
        skills: await this.generateSkillInsights(userId, timeframe),
        goals: await this.generateGoalInsights(userId, timeframe),
        recommendations: await this.generateRecommendations(userId, timeframe)
      };

      // Store analytics data
      await LearningAnalytics.calculateSkillProgress(userId, timeframe);
      await LearningAnalytics.calculateLearningVelocity(userId, timeframe);
      await LearningAnalytics.calculateEngagementPattern(userId, timeframe);
      await LearningAnalytics.calculatePerformanceTrend(userId, timeframe);
      await LearningAnalytics.calculateGoalAchievement(userId, timeframe);

      return insights;
    } catch (error) {
      throw error;
    }
  }

  // Generate summary insights
  static async generateSummaryInsights(userId, timeframe) {
    const timeframeCondition = this.getTimeframeCondition(timeframe);
    
    const query = `
      WITH summary_stats AS (
        SELECT 
          COUNT(DISTINCT p.course_id) as courses_engaged,
          COUNT(CASE WHEN p.progress_value >= 100 THEN 1 END) as modules_completed,
          SUM(p.time_spent) as total_time_spent,
          COUNT(DISTINCT DATE(p.updated_at)) as active_days,
          AVG(p.progress_value) as avg_progress
        FROM progress p
        WHERE p.user_id = $1 AND p.updated_at >= ${timeframeCondition}
      ),
      skill_stats AS (
        SELECT 
          COUNT(*) as total_skills,
          AVG(level) as avg_skill_level,
          COUNT(CASE WHEN level >= 4 THEN 1 END) as advanced_skills
        FROM skills
        WHERE user_id = $1
      ),
      goal_stats AS (
        SELECT 
          COUNT(*) as total_goals,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_goals,
          AVG(progress) as avg_goal_progress
        FROM goals
        WHERE user_id = $1 AND created_at >= ${timeframeCondition}
      )
      SELECT 
        ss.*,
        sk.total_skills,
        sk.avg_skill_level,
        sk.advanced_skills,
        gs.total_goals,
        gs.completed_goals,
        gs.avg_goal_progress
      FROM summary_stats ss, skill_stats sk, goal_stats gs
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      const stats = result.rows[0];

      return {
        coursesEngaged: parseInt(stats.courses_engaged || 0),
        modulesCompleted: parseInt(stats.modules_completed || 0),
        totalTimeSpent: parseInt(stats.total_time_spent || 0),
        activeDays: parseInt(stats.active_days || 0),
        averageProgress: parseFloat(stats.avg_progress || 0).toFixed(1),
        totalSkills: parseInt(stats.total_skills || 0),
        averageSkillLevel: parseFloat(stats.avg_skill_level || 0).toFixed(1),
        advancedSkills: parseInt(stats.advanced_skills || 0),
        totalGoals: parseInt(stats.total_goals || 0),
        completedGoals: parseInt(stats.completed_goals || 0),
        averageGoalProgress: parseFloat(stats.avg_goal_progress || 0).toFixed(1)
      };
    } catch (error) {
      throw error;
    }
  }

  // Generate performance insights
  static async generatePerformanceInsights(userId, timeframe) {
    const timeframeCondition = this.getTimeframeCondition(timeframe);
    
    const query = `
      WITH weekly_performance AS (
        SELECT 
          DATE_TRUNC('week', updated_at) as week,
          COUNT(CASE WHEN progress_value >= 100 THEN 1 END) as completions,
          AVG(progress_value) as avg_progress,
          SUM(time_spent) as time_spent
        FROM progress
        WHERE user_id = $1 AND updated_at >= ${timeframeCondition}
        GROUP BY week
        ORDER BY week
      ),
      performance_trend AS (
        SELECT 
          week,
          completions,
          avg_progress,
          time_spent,
          LAG(completions) OVER (ORDER BY week) as prev_completions,
          LAG(avg_progress) OVER (ORDER BY week) as prev_avg_progress
        FROM weekly_performance
      )
      SELECT 
        json_agg(
          json_build_object(
            'week', week,
            'completions', completions,
            'avg_progress', ROUND(avg_progress, 1),
            'time_spent_hours', ROUND(time_spent / 3600.0, 1),
            'completion_trend', CASE 
              WHEN prev_completions IS NULL THEN 'new'
              WHEN completions > prev_completions THEN 'improving'
              WHEN completions < prev_completions THEN 'declining'
              ELSE 'stable'
            END,
            'progress_trend', CASE 
              WHEN prev_avg_progress IS NULL THEN 'new'
              WHEN avg_progress > prev_avg_progress THEN 'improving'
              WHEN avg_progress < prev_avg_progress THEN 'declining'
              ELSE 'stable'
            END
          )
        ) as performance_data
      FROM performance_trend
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      const performanceData = result.rows[0].performance_data || [];

      // Calculate overall trends
      const recentWeeks = performanceData.slice(-4); // Last 4 weeks
      const improvingWeeks = recentWeeks.filter(w => w.completion_trend === 'improving').length;
      const decliningWeeks = recentWeeks.filter(w => w.completion_trend === 'declining').length;

      let overallTrend = 'stable';
      if (improvingWeeks > decliningWeeks) overallTrend = 'improving';
      else if (decliningWeeks > improvingWeeks) overallTrend = 'declining';

      return {
        weeklyData: performanceData,
        overallTrend,
        insights: this.generatePerformanceInsightText(overallTrend, performanceData)
      };
    } catch (error) {
      throw error;
    }
  }

  // Generate engagement insights
  static async generateEngagementInsights(userId, timeframe) {
    const timeframeCondition = this.getTimeframeCondition(timeframe);
    
    const query = `
      WITH engagement_patterns AS (
        SELECT 
          EXTRACT(hour FROM updated_at) as hour_of_day,
          EXTRACT(dow FROM updated_at) as day_of_week,
          COUNT(*) as activity_count,
          AVG(time_spent) as avg_session_time
        FROM progress
        WHERE user_id = $1 AND updated_at >= ${timeframeCondition}
        GROUP BY hour_of_day, day_of_week
      ),
      daily_engagement AS (
        SELECT 
          day_of_week,
          SUM(activity_count) as total_activities,
          AVG(avg_session_time) as avg_session_duration
        FROM engagement_patterns
        GROUP BY day_of_week
        ORDER BY total_activities DESC
      ),
      hourly_engagement AS (
        SELECT 
          hour_of_day,
          SUM(activity_count) as total_activities,
          AVG(avg_session_time) as avg_session_duration
        FROM engagement_patterns
        GROUP BY hour_of_day
        ORDER BY total_activities DESC
      )
      SELECT 
        json_build_object(
          'peak_days', (SELECT json_agg(day_of_week) FROM daily_engagement LIMIT 3),
          'peak_hours', (SELECT json_agg(hour_of_day) FROM hourly_engagement LIMIT 3),
          'daily_patterns', (
            SELECT json_agg(
              json_build_object(
                'day', day_of_week,
                'activities', total_activities,
                'avg_duration_minutes', ROUND(avg_session_duration / 60.0, 1)
              )
            )
            FROM daily_engagement
          ),
          'hourly_patterns', (
            SELECT json_agg(
              json_build_object(
                'hour', hour_of_day,
                'activities', total_activities,
                'avg_duration_minutes', ROUND(avg_session_duration / 60.0, 1)
              )
            )
            FROM hourly_engagement
          )
        ) as engagement_data
      FROM engagement_patterns
      LIMIT 1
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      const engagementData = result.rows[0].engagement_data || {};

      return {
        peakDays: engagementData.peak_days || [],
        peakHours: engagementData.peak_hours || [],
        dailyPatterns: engagementData.daily_patterns || [],
        hourlyPatterns: engagementData.hourly_patterns || [],
        insights: this.generateEngagementInsightText(engagementData)
      };
    } catch (error) {
      throw error;
    }
  }

  // Generate skill insights
  static async generateSkillInsights(userId, timeframe) {
    try {
      const userSkills = await Skill.findByUserId(userId);
      
      const skillsByLevel = {
        beginner: userSkills.filter(s => s.level <= 2),
        intermediate: userSkills.filter(s => s.level === 3),
        advanced: userSkills.filter(s => s.level >= 4)
      };

      const recentlyImproved = userSkills
        .filter(s => s.lastAssessed && new Date(s.lastAssessed) >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
        .sort((a, b) => new Date(b.lastAssessed) - new Date(a.lastAssessed));

      return {
        totalSkills: userSkills.length,
        skillsByLevel,
        averageLevel: userSkills.length > 0 ? (userSkills.reduce((sum, s) => sum + s.level, 0) / userSkills.length).toFixed(1) : 0,
        recentlyImproved: recentlyImproved.slice(0, 5),
        topSkills: userSkills.filter(s => s.level >= 4).slice(0, 5),
        skillsNeedingAttention: userSkills.filter(s => s.level <= 2).slice(0, 5)
      };
    } catch (error) {
      throw error;
    }
  }

  // Generate goal insights
  static async generateGoalInsights(userId, timeframe) {
    try {
      const userGoals = await Goal.findByUserId(userId);
      
      const goalsByStatus = {
        completed: userGoals.filter(g => g.status === 'completed'),
        inProgress: userGoals.filter(g => g.status === 'in_progress'),
        notStarted: userGoals.filter(g => g.status === 'not_started'),
        overdue: userGoals.filter(g => g.targetDate && new Date(g.targetDate) < new Date() && g.status !== 'completed')
      };

      const averageProgress = userGoals.length > 0 ? 
        (userGoals.reduce((sum, g) => sum + g.progress, 0) / userGoals.length).toFixed(1) : 0;

      return {
        totalGoals: userGoals.length,
        goalsByStatus,
        averageProgress,
        completionRate: userGoals.length > 0 ? 
          ((goalsByStatus.completed.length / userGoals.length) * 100).toFixed(1) : 0,
        upcomingDeadlines: userGoals
          .filter(g => g.targetDate && new Date(g.targetDate) > new Date())
          .sort((a, b) => new Date(a.targetDate) - new Date(b.targetDate))
          .slice(0, 5)
      };
    } catch (error) {
      throw error;
    }
  }

  // Generate personalized recommendations
  static async generateRecommendations(userId, timeframe) {
    try {
      const recommendations = [];

      // Get user's current progress and patterns
      const summary = await this.generateSummaryInsights(userId, timeframe);
      const performance = await this.generatePerformanceInsights(userId, timeframe);
      const engagement = await this.generateEngagementInsights(userId, timeframe);

      // Performance-based recommendations
      if (performance.overallTrend === 'declining') {
        recommendations.push({
          type: 'performance',
          priority: 'high',
          title: 'Boost Your Learning Momentum',
          description: 'Your completion rate has been declining. Try setting smaller, achievable daily goals.',
          action: 'Set a goal to complete 1 module per day'
        });
      }

      // Engagement-based recommendations
      if (summary.activeDays < 5) {
        recommendations.push({
          type: 'engagement',
          priority: 'medium',
          title: 'Increase Learning Consistency',
          description: 'Regular practice leads to better retention. Try to learn something every day.',
          action: 'Schedule 15-30 minutes of daily learning'
        });
      }

      // Skill-based recommendations
      const skills = await this.generateSkillInsights(userId, timeframe);
      if (skills.skillsNeedingAttention.length > 0) {
        recommendations.push({
          type: 'skills',
          priority: 'medium',
          title: 'Focus on Foundational Skills',
          description: `You have ${skills.skillsNeedingAttention.length} skills that need attention.`,
          action: 'Complete beginner courses in these areas'
        });
      }

      // Time-based recommendations
      if (summary.totalTimeSpent < 600) { // Less than 10 hours
        recommendations.push({
          type: 'time',
          priority: 'low',
          title: 'Increase Learning Time',
          description: 'Spending more time learning will accelerate your progress.',
          action: 'Aim for at least 1 hour of learning per week'
        });
      }

      return recommendations.slice(0, 5); // Return top 5 recommendations
    } catch (error) {
      throw error;
    }
  }

  // Helper method to generate performance insight text
  static generatePerformanceInsightText(trend, data) {
    const insights = [];
    
    if (trend === 'improving') {
      insights.push('Great job! Your learning performance is improving over time.');
    } else if (trend === 'declining') {
      insights.push('Your performance has been declining recently. Consider adjusting your learning approach.');
    } else {
      insights.push('Your performance has been consistent. Look for opportunities to challenge yourself more.');
    }

    if (data.length > 0) {
      const latestWeek = data[data.length - 1];
      if (latestWeek.completions > 5) {
        insights.push('You had a very productive week with multiple completions!');
      }
      if (latestWeek.time_spent_hours > 10) {
        insights.push('You invested significant time in learning this week.');
      }
    }

    return insights;
  }

  // Helper method to generate engagement insight text
  static generateEngagementInsightText(data) {
    const insights = [];
    
    if (data.peak_hours && data.peak_hours.length > 0) {
      const peakHour = data.peak_hours[0];
      if (peakHour < 12) {
        insights.push('You learn best in the morning hours.');
      } else if (peakHour < 18) {
        insights.push('You are most active learning in the afternoon.');
      } else {
        insights.push('You prefer evening learning sessions.');
      }
    }

    if (data.peak_days && data.peak_days.length > 0) {
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const peakDay = dayNames[data.peak_days[0]];
      insights.push(`${peakDay} is your most productive learning day.`);
    }

    return insights;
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

module.exports = LearningInsightsService;