const { pgPool } = require('../config/database');
const Joi = require('joi');

// Tag validation schema
const tagSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  description: Joi.string().max(200).default(''),
  color: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).default('#6B7280'),
  isActive: Joi.boolean().default(true)
});

class Tag {
  static async create(tagData) {
    const { error, value } = tagSchema.validate(tagData);
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    // Check if tag name already exists
    const existingTag = await this.findByName(value.name);
    if (existingTag) {
      throw new Error('Tag with this name already exists');
    }

    const query = `
      INSERT INTO tags (name, description, color, is_active, created_at, updated_at)
      VALUES ($1, $2, $3, $4, NOW(), NOW())
      RETURNING *
    `;

    const values = [
      value.name.toLowerCase().trim(),
      value.description,
      value.color,
      value.isActive
    ];

    const result = await pgPool.query(query, values);
    return this.formatTag(result.rows[0]);
  }

  static async findById(id) {
    const query = `
      SELECT t.*, 
             COUNT(DISTINCT ct.course_id) as usage_count
      FROM tags t
      LEFT JOIN course_tags ct ON t.id = ct.tag_id
      WHERE t.id = $1
      GROUP BY t.id
    `;

    const result = await pgPool.query(query, [id]);
    if (result.rows.length === 0) {
      return null;
    }

    return this.formatTag(result.rows[0]);
  }

  static async findByName(name) {
    const query = `
      SELECT t.*, 
             COUNT(DISTINCT ct.course_id) as usage_count
      FROM tags t
      LEFT JOIN course_tags ct ON t.id = ct.tag_id
      WHERE LOWER(t.name) = LOWER($1)
      GROUP BY t.id
    `;

    const result = await pgPool.query(query, [name.trim()]);
    if (result.rows.length === 0) {
      return null;
    }

    return this.formatTag(result.rows[0]);
  }

  static async findAll(filters = {}) {
    let query = `
      SELECT t.*, 
             COUNT(DISTINCT ct.course_id) as usage_count
      FROM tags t
      LEFT JOIN course_tags ct ON t.id = ct.tag_id
    `;

    const conditions = [];
    const values = [];
    let paramCount = 0;

    // Add filters
    if (filters.isActive !== undefined) {
      paramCount++;
      conditions.push(`t.is_active = $${paramCount}`);
      values.push(filters.isActive);
    }

    if (filters.search) {
      paramCount++;
      conditions.push(`(t.name ILIKE $${paramCount} OR t.description ILIKE $${paramCount})`);
      values.push(`%${filters.search}%`);
    }

    if (filters.minUsage) {
      // This will be applied after GROUP BY
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' GROUP BY t.id';

    // Add usage filter after GROUP BY
    if (filters.minUsage) {
      paramCount++;
      query += ` HAVING COUNT(DISTINCT ct.course_id) >= $${paramCount}`;
      values.push(filters.minUsage);
    }

    // Add sorting
    const sortBy = filters.sortBy || 'name';
    const sortOrder = filters.sortOrder === 'desc' ? 'DESC' : 'ASC';
    
    if (sortBy === 'usage') {
      query += ` ORDER BY usage_count ${sortOrder}, t.name ASC`;
    } else {
      query += ` ORDER BY t.${sortBy} ${sortOrder}`;
    }

    // Add pagination
    if (filters.limit) {
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
    }

    if (filters.offset) {
      paramCount++;
      query += ` OFFSET $${paramCount}`;
      values.push(filters.offset);
    }

    const result = await pgPool.query(query, values);
    return result.rows.map(row => this.formatTag(row));
  }

  static async getPopularTags(limit = 20) {
    const query = `
      SELECT t.*, 
             COUNT(DISTINCT ct.course_id) as usage_count
      FROM tags t
      INNER JOIN course_tags ct ON t.id = ct.tag_id
      WHERE t.is_active = true
      GROUP BY t.id
      HAVING COUNT(DISTINCT ct.course_id) > 0
      ORDER BY usage_count DESC, t.name ASC
      LIMIT $1
    `;

    const result = await pgPool.query(query, [limit]);
    return result.rows.map(row => this.formatTag(row));
  }

  static async update(id, updateData) {
    const { error, value } = tagSchema.validate(updateData, { allowUnknown: true });
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    // Check if new name conflicts with existing tag
    if (value.name) {
      const existingTag = await this.findByName(value.name);
      if (existingTag && existingTag.id !== id) {
        throw new Error('Tag with this name already exists');
      }
    }

    const fields = [];
    const values = [];
    let paramCount = 0;

    Object.keys(value).forEach(key => {
      paramCount++;
      const dbField = key === 'isActive' ? 'is_active' : key;
      fields.push(`${dbField} = $${paramCount}`);
      
      if (key === 'name') {
        values.push(value[key].toLowerCase().trim());
      } else {
        values.push(value[key]);
      }
    });

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    paramCount++;
    values.push(id);

    const query = `
      UPDATE tags 
      SET ${fields.join(', ')}, updated_at = NOW()
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pgPool.query(query, values);
    if (result.rows.length === 0) {
      return null;
    }

    return this.formatTag(result.rows[0]);
  }

  static async delete(id) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      // Remove tag associations first
      await client.query('DELETE FROM course_tags WHERE tag_id = $1', [id]);
      
      // Delete the tag
      const result = await client.query('DELETE FROM tags WHERE id = $1 RETURNING *', [id]);
      
      await client.query('COMMIT');
      return result.rows.length > 0;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Tag association methods
  static async addTagToCourse(courseId, tagId) {
    const query = `
      INSERT INTO course_tags (course_id, tag_id, created_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (course_id, tag_id) DO NOTHING
      RETURNING *
    `;

    const result = await pgPool.query(query, [courseId, tagId]);
    return result.rows.length > 0;
  }

  static async removeTagFromCourse(courseId, tagId) {
    const result = await pgPool.query(
      'DELETE FROM course_tags WHERE course_id = $1 AND tag_id = $2 RETURNING *',
      [courseId, tagId]
    );
    return result.rows.length > 0;
  }

  static async getTagsByCourseId(courseId) {
    const query = `
      SELECT t.*
      FROM tags t
      INNER JOIN course_tags ct ON t.id = ct.tag_id
      WHERE ct.course_id = $1 AND t.is_active = true
      ORDER BY t.name ASC
    `;

    const result = await pgPool.query(query, [courseId]);
    return result.rows.map(row => this.formatTag(row));
  }

  static async getCoursesByTagId(tagId, filters = {}) {
    let query = `
      SELECT c.*
      FROM courses c
      INNER JOIN course_tags ct ON c.id = ct.course_id
      WHERE ct.tag_id = $1
    `;

    const values = [tagId];
    let paramCount = 1;

    if (filters.isPublished !== undefined) {
      paramCount++;
      query += ` AND c.is_published = $${paramCount}`;
      values.push(filters.isPublished);
    }

    query += ' ORDER BY c.created_at DESC';

    if (filters.limit) {
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
    }

    const result = await pgPool.query(query, values);
    return result.rows;
  }

  static formatTag(row) {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      color: row.color,
      isActive: row.is_active,
      usageCount: parseInt(row.usage_count || 0),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}

module.exports = Tag;