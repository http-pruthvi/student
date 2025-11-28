const { pgPool } = require('../config/database');

class DeveloperTool {
  constructor(toolData) {
    this.id = toolData.id;
    this.title = toolData.title;
    this.description = toolData.description;
    this.category = toolData.category; // roadmap, cheat_sheet, dsa_pattern, compiler, system_design, other
    this.content = toolData.content; // For text-based tools
    this.url = toolData.url; // For external tools
    this.file_path = toolData.file_path; // For downloadable resources
    this.file_size = toolData.file_size;
    this.file_type = toolData.file_type;
    this.tags = toolData.tags;
    this.is_featured = toolData.is_featured;
    this.created_at = toolData.created_at;
    this.updated_at = toolData.updated_at;
  }

  // Create developer_tools table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS developer_tools (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          title VARCHAR(255) NOT NULL,
          description TEXT,
          category VARCHAR(50) CHECK (category IN ('roadmap', 'cheat_sheet', 'dsa_pattern', 'compiler', 'system_design', 'other')),
          content TEXT,
          url TEXT,
          file_path VARCHAR(500),
          file_size BIGINT,
          file_type VARCHAR(100),
          tags TEXT[],
          is_featured BOOLEAN DEFAULT false,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better query performance
      CREATE INDEX IF NOT EXISTS idx_developer_tools_category ON developer_tools(category);
      CREATE INDEX IF NOT EXISTS idx_developer_tools_featured ON developer_tools(is_featured);
      CREATE INDEX IF NOT EXISTS idx_developer_tools_tags ON developer_tools(tags);
      CREATE INDEX IF NOT EXISTS idx_developer_tools_created_at ON developer_tools(created_at);
    `;

    try {
      await pgPool.query(query);
      console.log('✅ Developer Tools table created/verified');
    } catch (error) {
      console.error('❌ Error creating developer tools table:', error);
      throw error;
    }
  }

  // Create a new developer tool
  static async create(toolData) {
    const {
      title, description, category, content, url, file_path, file_size, file_type, tags, is_featured
    } = toolData;

    const query = `
      INSERT INTO developer_tools (
        title, description, category, content, url, file_path, file_size, file_type, tags, is_featured
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        title, description, category, content, url, file_path, file_size, file_type, tags, is_featured
      ]);
      return new DeveloperTool(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Find all developer tools with filters
  static async findAll(filters = {}) {
    let query = 'SELECT * FROM developer_tools WHERE 1=1';
    const values = [];
    let paramCount = 1;

    // Add filters
    if (filters.category) {
      query += ` AND category = $${paramCount}`;
      values.push(filters.category);
      paramCount++;
    }

    if (filters.is_featured) {
      query += ` AND is_featured = $${paramCount}`;
      values.push(filters.is_featured);
      paramCount++;
    }

    if (filters.search) {
      query += ` AND (title ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      values.push(`%${filters.search}%`);
      paramCount++;
    }

    if (filters.tag) {
      query += ` AND $${paramCount} = ANY(tags)`;
      values.push(filters.tag);
      paramCount++;
    }

    query += ' ORDER BY created_at DESC';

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
      return result.rows.map(row => new DeveloperTool(row));
    } catch (error) {
      throw error;
    }
  }

  // Find tool by ID
  static async findById(id) {
    const query = 'SELECT * FROM developer_tools WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new DeveloperTool(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update tool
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
      UPDATE developer_tools 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return result.rows.length > 0 ? new DeveloperTool(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Delete tool
  static async delete(id) {
    const query = 'DELETE FROM developer_tools WHERE id = $1 RETURNING *';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Get featured tools
  static async getFeatured(limit = 6) {
    const query = 'SELECT * FROM developer_tools WHERE is_featured = true ORDER BY created_at DESC LIMIT $1';
    
    try {
      const result = await pgPool.query(query, [limit]);
      return result.rows.map(row => new DeveloperTool(row));
    } catch (error) {
      throw error;
    }
  }

  // Get tools by category
  static async getByCategory(category, limit = 10) {
    const query = 'SELECT * FROM developer_tools WHERE category = $1 ORDER BY created_at DESC LIMIT $2';
    
    try {
      const result = await pgPool.query(query, [category, limit]);
      return result.rows.map(row => new DeveloperTool(row));
    } catch (error) {
      throw error;
    }
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      category: this.category,
      content: this.content,
      url: this.url,
      file_path: this.file_path,
      file_size: this.file_size,
      file_type: this.file_type,
      tags: this.tags,
      is_featured: this.is_featured,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = DeveloperTool;