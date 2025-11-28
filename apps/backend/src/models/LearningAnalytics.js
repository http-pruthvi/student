const { pgPool } = require('../config/database');

class LearningAnalytics {
  constructor(analyticsData) {
    this.id = analyticsData.id;
    this.userId = analyticsData.user_id;
    this.analyticsType = analyticsData.analytics_type;
    this.timeframe = analyticsData.timeframe;
    this.data = analyticsData.data || {};
    this.calculatedAt = analyticsData.calculated_at;
    this.createdAt = analyticsData.created_at;
    this.updatedAt = analyticsData.updated_at;
  }

  // Create learning_analytics table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS learning_analytics (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        analytics_type VARCHAR(50) NOT NULL CHECK (analytics_type IN ('skill_progress', 'learning_velocity', 'engagement_pattern', 'performance_trend', 'goal_achievement')),
        timeframe VARCHAR(20) NOT NULL CHECK (timeframe IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
        data JSONB NOT NULL DEFAULT '{}'::jsonb,
        calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, analytics_type, timeframe, calculated_at::date)
      );
      
      CREATE INDEX IF NOT EXISTS idx_learning_analytics_user_id ON learning_analytics(user_id);
      CREATE INDEX IF NOT EXISTS idx_learning_analytics_type ON learning_analytics(analytics_type);
      CREATE INDEX IF NOT EXISTS idx_learning_analytics_timeframe ON learning_analytics(timeframe);
      CREATE INDEX IF NOT EXISTS idx_learning_analytics_calculated ON learning_analytics(calculated_at);
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ Learning analytics table created/verified');
    } catch (error) {
      console.error('❌ Error creating learning_analytics table:', error);
      throw error;
    }
  }

  // Calculate and store skill progress analytics
  static async calculateSkillProgress(userId, timeframe = 'weekly') {
    const timeframeCondition = this.getTimeframeCondition(timeframe);
    
    const query = `
      WITH skill_assessments AS (
        SELECT 
          s.skill_name,
          s.level as current_level,
          s.last_assessed,
          LAG(s.level) OVER (PARTITION BY s.skill_name ORDER BY s.last_assessed) as previous_level
        FROM skills s
        WHERE s.user_id = $1 AND s.last_assessed >= ${timeframeCondition}
      ),
      skill_improvements AS (
        SELECT 
          skill_name,
          current_level,
          previous_level,
          COALESCE(current_level - previous_level, 0) as improvement
        FROM skill_assessments
      )
      SELECT 
        json_build_object(
          'skills_improved', COUNT(CASE WHEN improvement > 0 THEN 1 END),
          'total_skills', COUNT(*),
          'average_level', ROUND(AVG(current_level), 2),
          'skill_details', json_agg(
            json_build_object(
              'skill_name', skill_name,
              'current_level', current_level,
              'improvement', improvement
            )
          )
        ) as analytics_data
      FROM skill_improvements
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      const analyticsData = result.rows[0].analytics_data;

      return await this.upsert({
        userId,
        analyticsType: 'skill_progress',
        timeframe,
        data: analyticsData
      });
    } catch (error) {
      throw error;
    }
  }

  // Calculate learning velocity (modules completed per time period)
  static async calculateLearningVelocity(userId, timeframe = 'weekly') {
    const timeframeCondition = this.getTimeframeCondition(timeframe);
    
    const query = `
      WITH completion_data AS (
        SELECT 
          DATE_TRUNC('${timeframe === 'daily' ? 'day' : timeframe === 'weekly' ? 'week' : 'month'}', completed_at) as period,
          COUNT(*) as completions,
          SUM(time_spent) as total_time_spent,
          COUNT(DISTINCT course_id) as courses_engaged
        FROM progress
        WHERE user_id = $1 AND completed_at >= ${timeframeCondition} AND progress_value >= 100
        GROUP BY period
        ORDER BY period
      )
      SELECT 
        json_build_object(
          'average_completions_per_period', ROUND(AVG(completions), 2),
          'total_completions', SUM(completions),
          'average_time_per_completion', CASE 
            WHEN SUM(completions) = 0 THEN 0 
            ELSE ROUND(SUM(total_time_spent)::DECIMAL / SUM(completions) / 60, 2) 
          END,
          'courses_engaged', MAX(courses_engaged),
          'period_data', json_agg(
            json_build_object(
              'period', period,
              'completions', completions,
              'time_spent_minutes', ROUND(total_time_spent / 60.0, 2)
            )
          )
        ) as analytics_data
      FROM completion_data
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      const analyticsData = result.rows[0].analytics_data;

      return await this.upsert({
        userId,
        analyticsType: 'learning_velocity',
        timeframe,
        data: analyticsData
      });
    } catch (error) {
      throw error;
    }
  }

  // Calculate engagement patterns
  static async calculateEngagementPattern(userId, timeframe = 'weekly') {
    const timeframeCondition = this.getTimeframeCondition(timeframe);
    
    const query = `
      WITH hourly_activity AS (
        SELECT 
          EXTRACT(hour FROM updated_at) as hour_of_day,
          EXTRACT(dow FROM updated_at) as day_of_week,
          COUNT(*) as activity_count,
          SUM(time_spent) as time_spent
        FROM progress
        WHERE user_id = $1 AND updated_at >= ${timeframeCondition}
        GROUP BY hour_of_day, day_of_week
      ),
      peak_hours AS (
        SELECT hour_of_day, SUM(activity_count) as total_activity
        FROM hourly_activity
        GROUP BY hour_of_day
        ORDER BY total_activity DESC
        LIMIT 3
      ),
      peak_days AS (
        SELECT day_of_week, SUM(activity_count) as total_activity
        FROM hourly_activity
        GROUP BY day_of_week
        ORDER BY total_activity DESC
        LIMIT 3
      )
      SELECT 
        json_build_object(
          'peak_learning_hours', (SELECT json_agg(hour_of_day) FROM peak_hours),
          'peak_learning_days', (SELECT json_agg(day_of_week) FROM peak_days),
          'total_sessions', (SELECT COUNT(DISTINCT DATE(updated_at)) FROM progress WHERE user_id = $1 AND updated_at >= ${timeframeCondition}),
          'average_session_duration', (
            SELECT ROUND(AVG(session_duration), 2)
            FROM (
              SELECT SUM(time_spent) / 60.0 as session_duration
              FROM progress
              WHERE user_id = $1 AND updated_at >= ${timeframeCondition}
              GROUP BY DATE(updated_at)
            ) sessions
          ),
          'activity_heatmap', (
            SELECT json_agg(
              json_build_object(
                'hour', hour_of_day,
                'day', day_of_week,
                'activity', activity_count
              )
            )
            FROM hourly_activity
          )
        ) as analytics_data
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      const analyticsData = result.rows[0].analytics_data;

      return await this.upsert({
        userId,
        analyticsType: 'engagement_pattern',
        timeframe,
        data: analyticsData
      });
    } catch (error) {
      throw error;
    }
  }

  // Calculate performance trends
  static async calculatePerformanceTrend(userId, timeframe = 'monthly') {
    const timeframeCondition = this.getTimeframeCondition(timeframe);
    
    const query = `
      WITH monthly_performance AS (
        SELECT 
          DATE_TRUNC('month', p.updated_at) as month,
          AVG(p.progress_value) as avg_progress,
          COUNT(CASE WHEN p.progress_value >= 100 THEN 1 END) as completions,
          COUNT(*) as total_activities,
          AVG(s.level) as avg_skill_level
        FROM progress p
        LEFT JOIN skills s ON p.user_id = s.user_id
        WHERE p.user_id = $1 AND p.updated_at >= ${timeframeCondition}
        GROUP BY month
        ORDER BY month
      )
      SELECT 
        json_build_object(
          'performance_trend', json_agg(
            json_build_object(
              'month', month,
              'avg_progress', ROUND(avg_progress, 2),
              'completions', completions,
              'completion_rate', ROUND((completions::DECIMAL / total_activities) * 100, 2),
              'avg_skill_level', ROUND(avg_skill_level, 2)
            )
          ),
          'overall_improvement', (
            SELECT 
              CASE 
                WHEN COUNT(*) < 2 THEN 0
                ELSE ROUND(
                  (LAST_VALUE(avg_progress) OVER (ORDER BY month ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) - 
                   FIRST_VALUE(avg_progress) OVER (ORDER BY month ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)), 2
                )
              END
            FROM monthly_performance
            LIMIT 1
          )
        ) as analytics_data
      FROM monthly_performance
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      const analyticsData = result.rows[0].analytics_data;

      return await this.upsert({
        userId,
        analyticsType: 'performance_trend',
        timeframe,
        data: analyticsData
      });
    } catch (error) {
      throw error;
    }
  }

  // Calculate goal achievement analytics
  static async calculateGoalAchievement(userId, timeframe = 'monthly') {
    const timeframeCondition = this.getTimeframeCondition(timeframe);
    
    const query = `
      WITH goal_progress AS (
        SELECT 
          g.id,
          g.title,
          g.progress,
          g.status,
          g.target_date,
          g.created_at,
          CASE 
            WHEN g.target_date < CURRENT_DATE AND g.progress < 100 THEN 'overdue'
            WHEN g.progress >= 100 THEN 'completed'
            WHEN g.target_date - CURRENT_DATE <= 7 THEN 'due_soon'
            ELSE 'on_track'
          END as goal_status
        FROM goals g
        WHERE g.user_id = $1 AND g.created_at >= ${timeframeCondition}
      )
      SELECT 
        json_build_object(
          'total_goals', COUNT(*),
          'completed_goals', COUNT(CASE WHEN goal_status = 'completed' THEN 1 END),
          'overdue_goals', COUNT(CASE WHEN goal_status = 'overdue' THEN 1 END),
          'due_soon_goals', COUNT(CASE WHEN goal_status = 'due_soon' THEN 1 END),
          'on_track_goals', COUNT(CASE WHEN goal_status = 'on_track' THEN 1 END),
          'completion_rate', ROUND(
            (COUNT(CASE WHEN goal_status = 'completed' THEN 1 END)::DECIMAL / 
             NULLIF(COUNT(*), 0)) * 100, 2
          ),
          'average_progress', ROUND(AVG(progress), 2),
          'goal_details', json_agg(
            json_build_object(
              'id', id,
              'title', title,
              'progress', progress,
              'status', goal_status,
              'target_date', target_date
            )
          )
        ) as analytics_data
      FROM goal_progress
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      const analyticsData = result.rows[0].analytics_data;

      return await this.upsert({
        userId,
        analyticsType: 'goal_achievement',
        timeframe,
        data: analyticsData
      });
    } catch (error) {
      throw error;
    }
  }

  // Upsert analytics data
  static async upsert(analyticsData) {
    const { userId, analyticsType, timeframe, data } = analyticsData;

    const query = `
      INSERT INTO learning_analytics (user_id, analytics_type, timeframe, data, calculated_at)
      VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
      ON CONFLICT (user_id, analytics_type, timeframe, calculated_at::date)
      DO UPDATE SET
        data = EXCLUDED.data,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        userId,
        analyticsType,
        timeframe,
        JSON.stringify(data)
      ]);
      return new LearningAnalytics(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Get analytics by user and type
  static async getByUserAndType(userId, analyticsType, timeframe = null, limit = 10) {
    let query = `
      SELECT * FROM learning_analytics 
      WHERE user_id = $1 AND analytics_type = $2
    `;
    const params = [userId, analyticsType];

    if (timeframe) {
      query += ' AND timeframe = $3';
      params.push(timeframe);
    }

    query += ' ORDER BY calculated_at DESC LIMIT $' + (params.length + 1);
    params.push(limit);

    try {
      const result = await pgPool.query(query, params);
      return result.rows.map(row => new LearningAnalytics(row));
    } catch (error) {
      throw error;
    }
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
        return 'CURRENT_DATE - INTERVAL \'7 days\'';
    }
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      analyticsType: this.analyticsType,
      timeframe: this.timeframe,
      data: this.data,
      calculatedAt: this.calculatedAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = LearningAnalytics;