const { pgPool } = require('../config/database');

class Badge {
  constructor(badgeData = {}) {
    this.id = badgeData.id;
    this.name = badgeData.name;
    this.title = badgeData.title;
    this.description = badgeData.description;
    this.icon = badgeData.icon;
    this.category = badgeData.category;
    this.rarity = badgeData.rarity;
    this.points = badgeData.points;
    this.unlockCriteria = badgeData.unlock_criteria || {};
    this.isActive = badgeData.is_active;
    this.createdAt = badgeData.created_at;
    this.updatedAt = badgeData.updated_at;
  }

  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS badge_definitions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(100) NOT NULL UNIQUE,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        icon VARCHAR(100) NOT NULL,
        category VARCHAR(50) NOT NULL CHECK (category IN ('learning', 'achievement', 'social', 'milestone', 'special')),
        rarity VARCHAR(20) DEFAULT 'common' CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary')),
        points INTEGER DEFAULT 0,
        unlock_criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_badge_definitions_category ON badge_definitions(category);
      CREATE INDEX IF NOT EXISTS idx_badge_definitions_rarity ON badge_definitions(rarity);
      CREATE INDEX IF NOT EXISTS idx_badge_definitions_active ON badge_definitions(is_active);
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ Badge definitions table created/verified');
    } catch (error) {
      console.error('❌ Error creating badge definitions table:', error);
      throw error;
    }
  }

  static async createUserBadgesTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS user_badges (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        badge_id UUID NOT NULL REFERENCES badge_definitions(id) ON DELETE CASCADE,
        earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        progress_data JSONB DEFAULT '{}'::jsonb,
        UNIQUE(user_id, badge_id)
      );
      
      CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_badges_badge_id ON user_badges(badge_id);
      CREATE INDEX IF NOT EXISTS idx_user_badges_earned_at ON user_badges(earned_at);
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ User badges table created/verified');
    } catch (error) {
      console.error('❌ Error creating user badges table:', error);
      throw error;
    }
  }

  static async getUserBadges(userId, category = null) {
    let query = `
      SELECT 
        ub.*,
        bd.name,
        bd.title,
        bd.description,
        bd.icon,
        bd.category,
        bd.rarity,
        bd.points
      FROM user_badges ub
      JOIN badge_definitions bd ON ub.badge_id = bd.id
      WHERE ub.user_id = $1
    `;
    const params = [userId];

    if (category) {
      query += ' AND bd.category = $2';
      params.push(category);
    }

    query += ' ORDER BY ub.earned_at DESC';

    try {
      const result = await pgPool.query(query, params);
      return result.rows;
    } catch (error) {
      throw error;
    }
  }

  static async getUserBadgeProgress(userId) {
    const query = `
      SELECT 
        bd.category,
        COUNT(ub.id) as earned_count,
        COUNT(bd.id) as total_count,
        SUM(CASE WHEN ub.id IS NOT NULL THEN bd.points ELSE 0 END) as earned_points,
        SUM(bd.points) as total_points
      FROM badge_definitions bd
      LEFT JOIN user_badges ub ON bd.id = ub.badge_id AND ub.user_id = $1
      WHERE bd.is_active = true
      GROUP BY bd.category
      ORDER BY bd.category
    `;

    try {
      const result = await pgPool.query(query, [userId]);
      return result.rows;
    } catch (error) {
      throw error;
    }
  }

  static async awardToUser(userId, badgeId, progressData = {}) {
    const query = `
      INSERT INTO user_badges (user_id, badge_id, progress_data)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id, badge_id) DO NOTHING
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [userId, badgeId, JSON.stringify(progressData)]);
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      throw error;
    }
  }

  static async checkAndAwardBadges(userId, eventType, eventData = {}) {
    // Simplified implementation for now
    return [];
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      title: this.title,
      description: this.description,
      icon: this.icon,
      category: this.category,
      rarity: this.rarity,
      points: this.points,
      unlockCriteria: this.unlockCriteria,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Badge;