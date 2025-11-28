const { pgPool } = require('../config/database');

class Resource {
  constructor(resourceData) {
    this.id = resourceData.id;
    this.title = resourceData.title;
    this.description = resourceData.description;
    this.category = resourceData.category;
    this.type = resourceData.type;
    this.url = resourceData.url;
    this.thumbnail = resourceData.thumbnail;
    this.is_free = resourceData.is_free;
    this.tags = resourceData.tags;
    this.created_at = resourceData.created_at;
    this.updated_at = resourceData.updated_at;
  }

  // Create resources table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS resources (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          title VARCHAR(255) NOT NULL,
          description TEXT,
          category VARCHAR(100) NOT NULL,
          type VARCHAR(50) NOT NULL,
          url TEXT NOT NULL,
          thumbnail TEXT,
          is_free BOOLEAN DEFAULT true,
          tags TEXT[],
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better query performance
      CREATE INDEX IF NOT EXISTS idx_resources_category ON resources(category);
      CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(type);
      CREATE INDEX IF NOT EXISTS idx_resources_free ON resources(is_free);
      CREATE INDEX IF NOT EXISTS idx_resources_tags ON resources USING GIN(tags);
    `;

    try {
      await pgPool.query(query);
      console.log('✅ Resources table created/verified');
    } catch (error) {
      console.error('❌ Error creating resources table:', error);
      throw error;
    }
  }

  // Create a new resource
  static async create(resourceData) {
    const {
      title,
      description,
      category,
      type,
      url,
      thumbnail,
      is_free,
      tags
    } = resourceData;

    const query = `
      INSERT INTO resources (
        title, description, category, type, url, thumbnail, is_free, tags
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        title,
        description,
        category,
        type,
        url,
        thumbnail,
        is_free !== undefined ? is_free : true,
        tags || []
      ]);

      return new Resource(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Find all resources with filters
  static async find(filters = {}) {
    let query = 'SELECT * FROM resources WHERE is_free = true';
    const values = [];
    let paramCount = 1;

    if (filters.search) {
      query += ` AND (title ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      values.push(`%${filters.search}%`);
      paramCount++;
    }

    if (filters.category) {
      query += ` AND category = $${paramCount}`;
      values.push(filters.category);
      paramCount++;
    }

    if (filters.type) {
      query += ` AND type = $${paramCount}`;
      values.push(filters.type);
      paramCount++;
    }

    if (filters.tag) {
      query += ` AND $${paramCount} = ANY(tags)`;
      values.push(filters.tag);
      paramCount++;
    }

    query += ' ORDER BY created_at DESC';

    if (filters.limit) {
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
      paramCount++;
    }

    try {
      const result = await pgPool.query(query, values);
      return result.rows.map(row => new Resource(row));
    } catch (error) {
      throw error;
    }
  }

  // Find resource by ID
  static async findById(id) {
    const query = 'SELECT * FROM resources WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new Resource(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update resource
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
      UPDATE resources 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return result.rows.length > 0 ? new Resource(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Delete resource
  static async delete(id) {
    const query = 'DELETE FROM resources WHERE id = $1 RETURNING *';
    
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
      title: this.title,
      description: this.description,
      category: this.category,
      type: this.type,
      url: this.url,
      thumbnail: this.thumbnail,
      is_free: this.is_free,
      tags: this.tags,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = Resource;