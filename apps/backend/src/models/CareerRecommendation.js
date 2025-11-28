const { pgPool } = require('../config/database');

class CareerRecommendation {
  constructor(recommendationData) {
    this.id = recommendationData.id;
    this.userId = recommendationData.user_id;
    this.careerId = recommendationData.career_id;
    this.careerTitle = recommendationData.career_title;
    this.matchScore = recommendationData.match_score;
    this.matchReasons = recommendationData.match_reasons || [];
    this.skillGaps = recommendationData.skill_gaps || [];
    this.confidence = recommendationData.confidence;
    this.reasoning = recommendationData.reasoning;
    this.feedback = recommendationData.feedback;
    this.createdAt = recommendationData.created_at;
    this.updatedAt = recommendationData.updated_at;
  }

  // Create career_recommendations table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS career_recommendations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        career_id VARCHAR(255) NOT NULL,
        career_title VARCHAR(255) NOT NULL,
        match_score DECIMAL(3,2) NOT NULL CHECK (match_score >= 0 AND match_score <= 1),
        match_reasons JSONB DEFAULT '[]'::jsonb,
        skill_gaps JSONB DEFAULT '[]'::jsonb,
        confidence DECIMAL(3,2) CHECK (confidence >= 0 AND confidence <= 1),
        reasoning TEXT,
        feedback JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_career_recommendations_user_id ON career_recommendations(user_id);
      CREATE INDEX IF NOT EXISTS idx_career_recommendations_career_id ON career_recommendations(career_id);
      CREATE INDEX IF NOT EXISTS idx_career_recommendations_match_score ON career_recommendations(match_score);
      CREATE INDEX IF NOT EXISTS idx_career_recommendations_created_at ON career_recommendations(created_at);
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ Career recommendations table created/verified');
    } catch (error) {
      console.error('❌ Error creating career_recommendations table:', error);
      throw error;
    }
  }

  // Create new career recommendation
  static async create(recommendationData) {
    const {
      userId,
      careerId,
      careerTitle,
      matchScore,
      matchReasons = [],
      skillGaps = [],
      confidence,
      reasoning
    } = recommendationData;

    const query = `
      INSERT INTO career_recommendations (
        user_id, career_id, career_title, match_score, match_reasons, 
        skill_gaps, confidence, reasoning
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        userId,
        careerId,
        careerTitle,
        matchScore,
        JSON.stringify(matchReasons),
        JSON.stringify(skillGaps),
        confidence,
        reasoning
      ]);

      return new CareerRecommendation(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Batch create multiple recommendations
  static async createBatch(recommendations) {
    if (!recommendations || recommendations.length === 0) {
      return [];
    }

    const values = [];
    const placeholders = [];
    
    recommendations.forEach((rec, index) => {
      const baseIndex = index * 8;
      placeholders.push(
        `($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4}, $${baseIndex + 5}, $${baseIndex + 6}, $${baseIndex + 7}, $${baseIndex + 8})`
      );
      
      values.push(
        rec.userId,
        rec.careerId,
        rec.careerTitle,
        rec.matchScore,
        JSON.stringify(rec.matchReasons || []),
        JSON.stringify(rec.skillGaps || []),
        rec.confidence,
        rec.reasoning
      );
    });

    const query = `
      INSERT INTO career_recommendations (
        user_id, career_id, career_title, match_score, match_reasons, 
        skill_gaps, confidence, reasoning
      )
      VALUES ${placeholders.join(', ')}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return result.rows.map(row => new CareerRecommendation(row));
    } catch (error) {
      throw error;
    }
  }

  // Find recommendations by user ID
  static async findByUserId(userId, limit = 10) {
    const query = `
      SELECT * FROM career_recommendations 
      WHERE user_id = $1 
      ORDER BY match_score DESC, created_at DESC 
      LIMIT $2
    `;
    
    try {
      const result = await pgPool.query(query, [userId, limit]);
      return result.rows.map(row => new CareerRecommendation(row));
    } catch (error) {
      throw error;
    }
  }

  // Find recommendation by ID
  static async findById(id) {
    const query = 'SELECT * FROM career_recommendations WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new CareerRecommendation(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Find latest recommendations for user
  static async findLatestByUserId(userId, hoursBack = 24) {
    const query = `
      SELECT * FROM career_recommendations 
      WHERE user_id = $1 
        AND created_at > NOW() - INTERVAL '${hoursBack} hours'
      ORDER BY match_score DESC, created_at DESC
    `;
    
    try {
      const result = await pgPool.query(query, [userId]);
      return result.rows.map(row => new CareerRecommendation(row));
    } catch (error) {
      throw error;
    }
  }

  // Update recommendation feedback
  async updateFeedback(feedback) {
    const query = `
      UPDATE career_recommendations 
      SET feedback = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [JSON.stringify(feedback), this.id]);
      return new CareerRecommendation(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Delete old recommendations for user (keep only latest N)
  static async cleanupOldRecommendations(userId, keepCount = 50) {
    const query = `
      DELETE FROM career_recommendations 
      WHERE user_id = $1 
        AND id NOT IN (
          SELECT id FROM career_recommendations 
          WHERE user_id = $1 
          ORDER BY created_at DESC 
          LIMIT $2
        )
    `;

    try {
      const result = await pgPool.query(query, [userId, keepCount]);
      return result.rowCount;
    } catch (error) {
      throw error;
    }
  }

  // Get recommendation statistics for user
  static async getUserStats(userId) {
    const query = `
      SELECT 
        COUNT(*) as total_recommendations,
        AVG(match_score) as average_match_score,
        MAX(match_score) as best_match_score,
        COUNT(DISTINCT career_id) as unique_careers_recommended,
        COUNT(CASE WHEN feedback IS NOT NULL THEN 1 END) as recommendations_with_feedback
      FROM career_recommendations 
      WHERE user_id = $1
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Get global recommendation statistics
  static async getGlobalStats() {
    const query = `
      SELECT 
        COUNT(*) as total_recommendations,
        COUNT(DISTINCT user_id) as unique_users,
        COUNT(DISTINCT career_id) as unique_careers,
        AVG(match_score) as average_match_score,
        COUNT(CASE WHEN feedback IS NOT NULL THEN 1 END) as recommendations_with_feedback
      FROM career_recommendations
    `;

    try {
      const result = await pgPool.query(query);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Delete recommendation
  async delete() {
    const query = 'DELETE FROM career_recommendations WHERE id = $1';
    
    try {
      await pgPool.query(query, [this.id]);
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      careerId: this.careerId,
      careerTitle: this.careerTitle,
      matchScore: parseFloat(this.matchScore),
      matchReasons: this.matchReasons,
      skillGaps: this.skillGaps,
      confidence: this.confidence ? parseFloat(this.confidence) : null,
      reasoning: this.reasoning,
      feedback: this.feedback,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = CareerRecommendation;