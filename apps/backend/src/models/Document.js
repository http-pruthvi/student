const { pgPool } = require('../config/database');

class Document {
  constructor(documentData) {
    this.id = documentData.id;
    this.user_id = documentData.user_id;
    this.title = documentData.title;
    this.description = documentData.description;
    this.file_name = documentData.file_name;
    this.file_path = documentData.file_path;
    this.file_size = documentData.file_size;
    this.file_type = documentData.file_type;
    this.category = documentData.category; // certificate, marksheet, id_proof, resume, other
    this.tags = documentData.tags;
    this.is_encrypted = documentData.is_encrypted;
    this.encryption_key = documentData.encryption_key;
    this.uploaded_at = documentData.uploaded_at;
    this.updated_at = documentData.updated_at;
  }

  // Create documents table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS documents (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title VARCHAR(255) NOT NULL,
          description TEXT,
          file_name VARCHAR(255) NOT NULL,
          file_path VARCHAR(500) NOT NULL,
          file_size BIGINT,
          file_type VARCHAR(100),
          category VARCHAR(50) CHECK (category IN ('certificate', 'marksheet', 'id_proof', 'resume', 'other')),
          tags TEXT[],
          is_encrypted BOOLEAN DEFAULT false,
          encryption_key VARCHAR(255),
          uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better query performance
      CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);
      CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(category);
      CREATE INDEX IF NOT EXISTS idx_documents_file_type ON documents(file_type);
      CREATE INDEX IF NOT EXISTS idx_documents_uploaded_at ON documents(uploaded_at);
    `;

    try {
      await pgPool.query(query);
      console.log('✅ Documents table created/verified');
    } catch (error) {
      console.error('❌ Error creating documents table:', error);
      throw error;
    }
  }

  // Create a new document
  static async create(documentData) {
    const {
      user_id, title, description, file_name, file_path, file_size, file_type,
      category, tags, is_encrypted, encryption_key
    } = documentData;

    const query = `
      INSERT INTO documents (
        user_id, title, description, file_name, file_path, file_size, file_type,
        category, tags, is_encrypted, encryption_key
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        user_id, title, description, file_name, file_path, file_size, file_type,
        category, tags, is_encrypted, encryption_key
      ]);
      return new Document(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Find all documents for a user with filters
  static async findByUserId(user_id, filters = {}) {
    let query = 'SELECT * FROM documents WHERE user_id = $1';
    const values = [user_id];
    let paramCount = 2;

    // Add filters
    if (filters.category) {
      query += ` AND category = $${paramCount}`;
      values.push(filters.category);
      paramCount++;
    }

    if (filters.file_type) {
      query += ` AND file_type = $${paramCount}`;
      values.push(filters.file_type);
      paramCount++;
    }

    if (filters.search) {
      query += ` AND (title ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      values.push(`%${filters.search}%`);
      paramCount++;
    }

    query += ' ORDER BY uploaded_at DESC';

    // Add limit and offset for pagination
    if (filters.limit) {
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
      paramCount++;
    }

    if (filters.offset) {
      query += ` OFFSET $${paramCount}`;
      values.push(filters.offset);
    }

    try {
      const result = await pgPool.query(query, values);
      return result.rows.map(row => new Document(row));
    } catch (error) {
      throw error;
    }
  }

  // Find document by ID
  static async findById(id) {
    const query = 'SELECT * FROM documents WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new Document(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Find document by ID and user ID (for security)
  static async findByIdAndUserId(id, user_id) {
    const query = 'SELECT * FROM documents WHERE id = $1 AND user_id = $2';
    
    try {
      const result = await pgPool.query(query, [id, user_id]);
      return result.rows.length > 0 ? new Document(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update document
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
      UPDATE documents 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return result.rows.length > 0 ? new Document(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Delete document
  static async delete(id) {
    const query = 'DELETE FROM documents WHERE id = $1 RETURNING *';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Get document categories with counts for a user
  static async getCategoriesWithCounts(user_id) {
    const query = `
      SELECT category, COUNT(*) as count
      FROM documents
      WHERE user_id = $1
      GROUP BY category
      ORDER BY count DESC
    `;
    
    try {
      const result = await pgPool.query(query, [user_id]);
      return result.rows;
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
      description: this.description,
      file_name: this.file_name,
      file_path: this.file_path,
      file_size: this.file_size,
      file_type: this.file_type,
      category: this.category,
      tags: this.tags,
      is_encrypted: this.is_encrypted,
      encryption_key: this.encryption_key,
      uploaded_at: this.uploaded_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = Document;