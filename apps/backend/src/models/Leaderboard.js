const { pgPool } = require('../config/database');

class Leaderboard {
  constructor(leaderboardData) {
    this.id = leaderboardData.id;
    this.userId = leaderboardData.user_id;
    this.leaderboardType = leaderboardData.leaderboard_type;
    this.period = leaderboardData.period;
    this.score = leaderboardData.score;
    this.rankPosition = leaderboardData.rank_position;
    this.periodStart = leaderboardData.period_start;
    this.periodEnd = leaderboardData.period_end;
    this.metadata = leaderboardData.metadata || {};
    this.createdAt = leaderboardData.created_at;
    this.updatedAt = leaderboardData.updated_at;
  }

  // Create leaderboard tables
  static async createTables() {
    const userPointsQuery = `
      CREATE TABLE IF NOT EXISTS user_points (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        category VARCHAR(50) NOT NULL DEFAULT 'general',
        points INTEGER DEFAULT 0,
        lifetime_points INTEGER DEFAULT 0,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, category)
      );
      
      CREATE INDEX IF NOT EXISTS idx_user_points_user_id ON user_points(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_points_category ON user_points(category);
      CREATE INDEX IF NOT EXISTS idx_user_points_points ON user_points(points DESC);
    `;

    const leaderboardQuery = `
      CREATE TABLE IF NOT EXISTS leaderboard_entries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        leaderboard_type VARCHAR(50) NOT NULL,
        period VARCHAR(20) NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly', 'all_time')),
        score INTEGER NOT NULL DEFAULT 0,
        rank_position INTEGER,
        period_start DATE NOT NULL,
        period_end DATE NOT NULL,
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, leaderboard_type, period, period_start)
      );
      
      CREATE INDEX IF NOT EXISTS idx_leaderboard_entries_type_period ON leaderboard_entries(leaderboard_type, period);
      CREATE INDEX IF NOT EXISTS idx_leaderboard_entries_score ON leaderboard_entries(score DESC);
      CREATE INDEX IF NOT EXISTS idx_leaderboard_entries_rank ON leaderboard_entries(rank_position);
      CREATE INDEX IF NOT EXISTS idx_leaderboard_entries_period_dates ON leaderboard_entries(period_start, period_end);
    `;

    try {
      await pgPool.query(userPointsQuery);
      await pgPool.query(leaderboardQuery);
      console.log('✅ Leaderboard and points tables created/verified');
    } catch (error) {
      console.error('❌ Error creating leaderboard tables:', error);
      throw error;
    }
  }

  // Add points to user
  static async addPoints(userId, points, category = 'general', source = 'activity') {
    const query = `
      INSERT INTO user_points (user_id, category, points, lifetime_points, last_updated)
      VALUES ($1, $2, $3, $3, CURRENT_TIMESTAMP)
      ON CONFLICT (user_id, category)
      DO UPDATE SET
        points = user_points.points + $3,
        lifetime_points = user_points.lifetime_points + $3,
        last_updated = CURRENT_TIMESTAMP
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [userId, category, points]);
      
      // Update leaderboards after adding points
      await this.updateLeaderboards(userId, category);
      
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Get user points
  static async getUserPoints(userId, category = null) {
    let query = 'SELECT * FROM user_points WHERE user_id = $1';
    const params = [userId];

    if (category) {
      query += ' AND category = $2';
      params.push(category);
    }

    try {
      const result = await pgPool.query(query, params);
      return category ? (result.rows[0] || null) : result.rows;
    } catch (error) {
      throw error;
    }
  }

  // Get user total points across all categories
  static async getUserTotalPoints(userId) {
    const query = `
      SELECT 
        SUM(points) as total_points,
        SUM(lifetime_points) as total_lifetime_points,
        COUNT(*) as categories_count
      FROM user_points 
      WHERE user_id = $1
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Update leaderboards for a user
  static async updateLeaderboards(userId, category = 'general') {
    const periods = [
      { type: 'daily', start: 'CURRENT_DATE', end: 'CURRENT_DATE' },
      { type: 'weekly', start: 'DATE_TRUNC(\'week\', CURRENT_DATE)', end: 'DATE_TRUNC(\'week\', CURRENT_DATE) + INTERVAL \'6 days\'' },
      { type: 'monthly', start: 'DATE_TRUNC(\'month\', CURRENT_DATE)', end: 'DATE_TRUNC(\'month\', CURRENT_DATE) + INTERVAL \'1 month\' - INTERVAL \'1 day\'' },
      { type: 'all_time', start: '\'1970-01-01\'::date', end: '\'2099-12-31\'::date' }
    ];

    try {
      for (const period of periods) {
        // Calculate user's score for this period
        let scoreQuery;
        if (period.type === 'all_time') {
          scoreQuery = `
            SELECT COALESCE(lifetime_points, 0) as score
            FROM user_points 
            WHERE user_id = $1 AND category = $2
          `;
        } else {
          // For time-based periods, we need to calculate points earned in that period
          // This is a simplified version - in practice, you'd want to track point transactions
          scoreQuery = `
            SELECT COALESCE(points, 0) as score
            FROM user_points 
            WHERE user_id = $1 AND category = $2
          `;
        }

        const scoreResult = await pgPool.query(scoreQuery, [userId, category]);
        const score = scoreResult.rows[0]?.score || 0;

        // Update leaderboard entry
        const updateQuery = `
          INSERT INTO leaderboard_entries (
            user_id, leaderboard_type, period, score, 
            period_start, period_end, metadata
          )
          VALUES (
            $1, $2, $3, $4, 
            ${period.start}, ${period.end}, 
            '{"category": "${category}"}'::jsonb
          )
          ON CONFLICT (user_id, leaderboard_type, period, period_start)
          DO UPDATE SET
            score = $4,
            updated_at = CURRENT_TIMESTAMP
          RETURNING *
        `;

        await pgPool.query(updateQuery, [userId, category, period.type, score]);
      }

      // Update rankings for all affected leaderboards
      await this.updateRankings(category);
    } catch (error) {
      throw error;
    }
  }

  // Update rankings for a leaderboard type
  static async updateRankings(leaderboardType, period = null) {
    let whereClause = 'WHERE leaderboard_type = $1';
    const params = [leaderboardType];

    if (period) {
      whereClause += ' AND period = $2';
      params.push(period);
    }

    const query = `
      WITH ranked_entries AS (
        SELECT 
          id,
          ROW_NUMBER() OVER (
            PARTITION BY leaderboard_type, period, period_start 
            ORDER BY score DESC, updated_at ASC
          ) as new_rank
        FROM leaderboard_entries
        ${whereClause}
      )
      UPDATE leaderboard_entries 
      SET rank_position = ranked_entries.new_rank
      FROM ranked_entries
      WHERE leaderboard_entries.id = ranked_entries.id
    `;

    try {
      await pgPool.query(query, params);
    } catch (error) {
      throw error;
    }
  }

  // Get leaderboard
  static async getLeaderboard(leaderboardType, period = 'all_time', limit = 50, offset = 0) {
    const query = `
      SELECT 
        le.*,
        u.name as user_name,
        u.email as user_email
      FROM leaderboard_entries le
      JOIN users u ON le.user_id = u.id
      WHERE le.leaderboard_type = $1 AND le.period = $2
      AND le.period_start = (
        SELECT MAX(period_start) 
        FROM leaderboard_entries 
        WHERE leaderboard_type = $1 AND period = $2
      )
      ORDER BY le.rank_position ASC
      LIMIT $3 OFFSET $4
    `;

    try {
      const result = await pgPool.query(query, [leaderboardType, period, limit, offset]);
      return result.rows.map(row => ({
        ...new Leaderboard(row).toJSON(),
        userName: row.user_name,
        userEmail: row.user_email
      }));
    } catch (error) {
      throw error;
    }
  }

  // Get user's leaderboard position
  static async getUserLeaderboardPosition(userId, leaderboardType, period = 'all_time') {
    const query = `
      SELECT 
        rank_position,
        score,
        (SELECT COUNT(*) FROM leaderboard_entries 
         WHERE leaderboard_type = $2 AND period = $3
         AND period_start = (
           SELECT MAX(period_start) 
           FROM leaderboard_entries 
           WHERE leaderboard_type = $2 AND period = $3
         )
        ) as total_participants
      FROM leaderboard_entries
      WHERE user_id = $1 AND leaderboard_type = $2 AND period = $3
      AND period_start = (
        SELECT MAX(period_start) 
        FROM leaderboard_entries 
        WHERE leaderboard_type = $2 AND period = $3
      )
    `;

    try {
      const result = await pgPool.query(query, [userId, leaderboardType, period]);
      return result.rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // Get top performers around a user
  static async getLeaderboardAroundUser(userId, leaderboardType, period = 'all_time', range = 5) {
    const userPositionQuery = `
      SELECT rank_position
      FROM leaderboard_entries
      WHERE user_id = $1 AND leaderboard_type = $2 AND period = $3
      AND period_start = (
        SELECT MAX(period_start) 
        FROM leaderboard_entries 
        WHERE leaderboard_type = $2 AND period = $3
      )
    `;

    try {
      const positionResult = await pgPool.query(userPositionQuery, [userId, leaderboardType, period]);
      
      if (positionResult.rows.length === 0) {
        return [];
      }

      const userRank = positionResult.rows[0].rank_position;
      const startRank = Math.max(1, userRank - range);
      const endRank = userRank + range;

      const query = `
        SELECT 
          le.*,
          u.name as user_name,
          u.email as user_email
        FROM leaderboard_entries le
        JOIN users u ON le.user_id = u.id
        WHERE le.leaderboard_type = $1 AND le.period = $2
        AND le.period_start = (
          SELECT MAX(period_start) 
          FROM leaderboard_entries 
          WHERE leaderboard_type = $1 AND period = $2
        )
        AND le.rank_position BETWEEN $3 AND $4
        ORDER BY le.rank_position ASC
      `;

      const result = await pgPool.query(query, [leaderboardType, period, startRank, endRank]);
      return result.rows.map(row => ({
        ...new Leaderboard(row).toJSON(),
        userName: row.user_name,
        userEmail: row.user_email,
        isCurrentUser: row.user_id === userId
      }));
    } catch (error) {
      throw error;
    }
  }

  // Get leaderboard statistics
  static async getLeaderboardStats(leaderboardType, period = 'all_time') {
    const query = `
      SELECT 
        COUNT(*) as total_participants,
        AVG(score) as average_score,
        MAX(score) as highest_score,
        MIN(score) as lowest_score,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY score) as median_score
      FROM leaderboard_entries
      WHERE leaderboard_type = $1 AND period = $2
      AND period_start = (
        SELECT MAX(period_start) 
        FROM leaderboard_entries 
        WHERE leaderboard_type = $1 AND period = $2
      )
    `;

    try {
      const result = await pgPool.query(query, [leaderboardType, period]);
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
      leaderboardType: this.leaderboardType,
      period: this.period,
      score: this.score,
      rankPosition: this.rankPosition,
      periodStart: this.periodStart,
      periodEnd: this.periodEnd,
      metadata: this.metadata,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Leaderboard;