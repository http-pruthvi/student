const { pgPool } = require('../config/database');

class Message {
  constructor(messageData) {
    this.id = messageData.id;
    this.chat_id = messageData.chat_id;
    this.user_id = messageData.user_id;
    this.content = messageData.content;
    this.role = messageData.role; // 'user' or 'assistant'
    this.created_at = messageData.created_at;
  }

  // Create messages table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS messages (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          content TEXT NOT NULL,
          role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better query performance
      CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id);
      CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);
      CREATE INDEX IF NOT EXISTS idx_messages_role ON messages(role);
      CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
    `;

    try {
      await pgPool.query(query);
      console.log('✅ Messages table created/verified');
    } catch (error) {
      console.error('❌ Error creating messages table:', error);
      throw error;
    }
  }

  // Create a new message
  static async create(messageData) {
    const { chat_id, user_id, content, role } = messageData;

    const query = `
      INSERT INTO messages (chat_id, user_id, content, role)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [chat_id, user_id, content, role]);
      return new Message(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Find messages by chat ID
  static async findByChatId(chat_id) {
    const query = 'SELECT * FROM messages WHERE chat_id = $1 ORDER BY created_at ASC';
    
    try {
      const result = await pgPool.query(query, [chat_id]);
      return result.rows.map(row => new Message(row));
    } catch (error) {
      throw error;
    }
  }

  // Find message by ID
  static async findById(id) {
    const query = 'SELECT * FROM messages WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new Message(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Delete message
  static async delete(id) {
    const query = 'DELETE FROM messages WHERE id = $1 RETURNING *';
    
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
      chat_id: this.chat_id,
      user_id: this.user_id,
      content: this.content,
      role: this.role,
      created_at: this.created_at
    };
  }
}

module.exports = Message;