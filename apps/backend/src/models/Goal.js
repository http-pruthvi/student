const { pgPool } = require('../config/database');

class Goal {
  constructor(goalData) {
    this.id = goalData.id;
    this.userId = goalData.user_id;
    this.title = goalData.title;
    this.description = goalData.description;
    this.targetDate = goalData.target_date;
    this.progress = goalData.progress || 0;
    this.status = goalData.status || 'active';
    this.milestones = goalData.milestones || [];
    this.createdAt = goalData.created_at;
    this.updatedAt = goalData.updated_at;
  }

  // Create goals table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS goals (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        target_date DATE,
        progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
        status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'cancelled')),
        milestones JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_goals_user_id ON goals(user_id);
      CREATE INDEX IF NOT EXISTS idx_goals_status ON goals(status);
      CREATE INDEX IF NOT EXISTS idx_goals_target_date ON goals(target_date);
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ Goals table created/verified');
    } catch (error) {
      console.error('❌ Error creating goals table:', error);
      throw error;
    }
  }

  // Create new goal
  static async create(goalData) {
    const { userId, title, description, targetDate, progress = 0, status = 'active', milestones = [] } = goalData;

    const query = `
      INSERT INTO goals (user_id, title, description, target_date, progress, status, milestones)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        userId, 
        title, 
        description, 
        targetDate, 
        progress, 
        status, 
        JSON.stringify(milestones)
      ]);
      return new Goal(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Find goals by user ID
  static async findByUserId(userId, status = null) {
    let query = 'SELECT * FROM goals WHERE user_id = $1';
    const params = [userId];
    
    if (status) {
      query += ' AND status = $2';
      params.push(status);
    }
    
    query += ' ORDER BY created_at DESC';
    
    try {
      const result = await pgPool.query(query, params);
      return result.rows.map(row => new Goal(row));
    } catch (error) {
      throw error;
    }
  }

  // Find goal by ID
  static async findById(id) {
    const query = 'SELECT * FROM goals WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new Goal(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update goal
  async update(updateData) {
    const allowedFields = ['title', 'description', 'target_date', 'progress', 'status', 'milestones'];
    const updates = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updateData)) {
      const dbField = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      if (allowedFields.includes(dbField)) {
        if (dbField === 'milestones') {
          updates.push(`${dbField} = $${paramCount}`);
          values.push(JSON.stringify(value));
        } else {
          updates.push(`${dbField} = $${paramCount}`);
          values.push(value);
        }
        paramCount++;
      }
    }

    if (updates.length === 0) {
      return this;
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(this.id);

    const query = `
      UPDATE goals 
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return new Goal(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Delete goal
  async delete() {
    const query = 'DELETE FROM goals WHERE id = $1';
    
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
      title: this.title,
      description: this.description,
      targetDate: this.targetDate,
      progress: this.progress,
      status: this.status,
      milestones: this.milestones,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Goal;