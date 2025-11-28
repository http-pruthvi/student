const { pgPool } = require('../config/database');

class Skill {
  constructor(skillData) {
    this.id = skillData.id;
    this.userId = skillData.user_id;
    this.skillName = skillData.skill_name;
    this.level = skillData.level;
    this.verified = skillData.verified || false;
    this.lastAssessed = skillData.last_assessed;
    this.createdAt = skillData.created_at;
    this.updatedAt = skillData.updated_at;
  }

  // Create skills table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS skills (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        skill_name VARCHAR(255) NOT NULL,
        level INTEGER NOT NULL CHECK (level >= 1 AND level <= 5),
        verified BOOLEAN DEFAULT false,
        last_assessed TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, skill_name)
      );
      
      CREATE INDEX IF NOT EXISTS idx_skills_user_id ON skills(user_id);
      CREATE INDEX IF NOT EXISTS idx_skills_name ON skills(skill_name);
      CREATE INDEX IF NOT EXISTS idx_skills_level ON skills(level);
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ Skills table created/verified');
    } catch (error) {
      console.error('❌ Error creating skills table:', error);
      throw error;
    }
  }

  // Create new skill
  static async create(skillData) {
    const { userId, skillName, level, verified = false } = skillData;

    const query = `
      INSERT INTO skills (user_id, skill_name, level, verified)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [userId, skillName, level, verified]);
      return new Skill(result.rows[0]);
    } catch (error) {
      if (error.code === '23505') { // Unique violation
        throw new Error('Skill already exists for this user');
      }
      throw error;
    }
  }

  // Find skills by user ID
  static async findByUserId(userId) {
    const query = 'SELECT * FROM skills WHERE user_id = $1 ORDER BY skill_name';
    
    try {
      const result = await pgPool.query(query, [userId]);
      return result.rows.map(row => new Skill(row));
    } catch (error) {
      throw error;
    }
  }

  // Find skill by ID
  static async findById(id) {
    const query = 'SELECT * FROM skills WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new Skill(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update skill
  async update(updateData) {
    const allowedFields = ['skill_name', 'level', 'verified'];
    const updates = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updateData)) {
      const dbField = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      if (allowedFields.includes(dbField)) {
        updates.push(`${dbField} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (updates.length === 0) {
      return this;
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    updates.push(`last_assessed = CURRENT_TIMESTAMP`);
    values.push(this.id);

    const query = `
      UPDATE skills 
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return new Skill(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Delete skill
  async delete() {
    const query = 'DELETE FROM skills WHERE id = $1';
    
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
      skillName: this.skillName,
      level: this.level,
      verified: this.verified,
      lastAssessed: this.lastAssessed,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Skill;