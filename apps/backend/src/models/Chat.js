const { pgPool } = require('../config/database');

class Chat {
  constructor(chatData) {
    this.id = chatData.id;
    this.user_id = chatData.user_id;
    this.title = chatData.title;
    this.created_at = chatData.created_at;
    this.updated_at = chatData.updated_at;
  }

  // Create chats table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS chats (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title VARCHAR(255) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better query performance
      CREATE INDEX IF NOT EXISTS idx_chats_user_id ON chats(user_id);
      CREATE INDEX IF NOT EXISTS idx_chats_created_at ON chats(created_at);
    `;

    try {
      await pgPool.query(query);
      console.log('✅ Chats table created/verified');
    } catch (error) {
      console.error('❌ Error creating chats table:', error);
      throw error;
    }
  }

  // Create a new chat
  static async create(chatData) {
    const { user_id, title } = chatData;

    const query = `
      INSERT INTO chats (user_id, title)
      VALUES ($1, $2)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [user_id, title]);
      return new Chat(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Find chats by user ID
  static async findByUserId(user_id) {
    const query = 'SELECT * FROM chats WHERE user_id = $1 ORDER BY created_at DESC';
    
    try {
      const result = await pgPool.query(query, [user_id]);
      return result.rows.map(row => new Chat(row));
    } catch (error) {
      throw error;
    }
  }

  // Find chat by ID
  static async findById(id) {
    const query = 'SELECT * FROM chats WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new Chat(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update chat
  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updateData)) {
      fields.push(`${key} = $${paramCount}`);
      values.push(value);
      paramCount++;
    }

    if (fields.length === 0) {
      throw new Error('No update data provided');
    }

    values.push(id);
    const query = `
      UPDATE chats 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return result.rows.length > 0 ? new Chat(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Delete chat
  static async delete(id) {
    const query = 'DELETE FROM chats WHERE id = $1 RETURNING *';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      user_id: this.user_id,
      title: this.title,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = Chat;