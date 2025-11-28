const { pgPool } = require('../config/database');
const Joi = require('joi');

// Category validation schema
const categorySchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().max(500).default(''),
  parentId: Joi.string().uuid().allow(null).default(null),
  iconUrl: Joi.string().uri().allow('').default(''),
  color: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).default('#6B7280'),
  isActive: Joi.boolean().default(true),
  sortOrder: Joi.number().integer().min(0).default(0)
});

class Category {
  static async create(categoryData) {
    const { error, value } = categorySchema.validate(categoryData);
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    // Check if parent exists (if parentId is provided)
    if (value.parentId) {
      const parentExists = await this.findById(value.parentId);
      if (!parentExists) {
        throw new Error('Parent category does not exist');
      }
    }

    const query = `
      INSERT INTO categories (
        name, description, parent_id, icon_url, color, 
        is_active, sort_order, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
      RETURNING *
    `;

    const values = [
      value.name,
      value.description,
      value.parentId,
      value.iconUrl,
      value.color,
      value.isActive,
      value.sortOrder
    ];

    const result = await pgPool.query(query, values);
    return this.formatCategory(result.rows[0]);
  }

  static async findById(id) {
    const query = `
      SELECT c.*, 
             p.name as parent_name,
             COUNT(DISTINCT courses.id) as course_count,
             COUNT(DISTINCT children.id) as children_count
      FROM categories c
      LEFT JOIN categories p ON c.parent_id = p.id
      LEFT JOIN courses ON courses.category = c.name
      LEFT JOIN categories children ON children.parent_id = c.id
      WHERE c.id = $1
      GROUP BY c.id, p.name
    `;

    const result = await pgPool.query(query, [id]);
    if (result.rows.length === 0) {
      return null;
    }

    return this.formatCategory(result.rows[0]);
  }

  static async findAll(filters = {}) {
    let query = `
      SELECT c.*, 
             p.name as parent_name,
             COUNT(DISTINCT courses.id) as course_count,
             COUNT(DISTINCT children.id) as children_count
      FROM categories c
      LEFT JOIN categories p ON c.parent_id = p.id
      LEFT JOIN courses ON courses.category = c.name
      LEFT JOIN categories children ON children.parent_id = c.id
    `;

    const conditions = [];
    const values = [];
    let paramCount = 0;

    // Add filters
    if (filters.parentId !== undefined) {
      paramCount++;
      if (filters.parentId === null) {
        conditions.push('c.parent_id IS NULL');
      } else {
        conditions.push(`c.parent_id = $${paramCount}`);
        values.push(filters.parentId);
      }
    }

    if (filters.isActive !== undefined) {
      paramCount++;
      conditions.push(`c.is_active = $${paramCount}`);
      values.push(filters.isActive);
    }

    if (filters.search) {
      paramCount++;
      conditions.push(`(c.name ILIKE $${paramCount} OR c.description ILIKE $${paramCount})`);
      values.push(`%${filters.search}%`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' GROUP BY c.id, p.name ORDER BY c.sort_order ASC, c.name ASC';

    const result = await pgPool.query(query, values);
    return result.rows.map(row => this.formatCategory(row));
  }

  static async getHierarchy() {
    const query = `
      WITH RECURSIVE category_tree AS (
        -- Base case: root categories
        SELECT c.*, p.name as parent_name, 0 as level,
               COUNT(DISTINCT courses.id) as course_count
        FROM categories c
        LEFT JOIN categories p ON c.parent_id = p.id
        LEFT JOIN courses ON courses.category = c.name
        WHERE c.parent_id IS NULL AND c.is_active = true
        GROUP BY c.id, p.name
        
        UNION ALL
        
        -- Recursive case: child categories
        SELECT c.*, p.name as parent_name, ct.level + 1,
               COUNT(DISTINCT courses.id) as course_count
        FROM categories c
        LEFT JOIN categories p ON c.parent_id = p.id
        LEFT JOIN courses ON courses.category = c.name
        INNER JOIN category_tree ct ON c.parent_id = ct.id
        WHERE c.is_active = true
        GROUP BY c.id, p.name, ct.level
      )
      SELECT * FROM category_tree
      ORDER BY level, sort_order, name
    `;

    const result = await pgPool.query(query);
    return result.rows.map(row => ({
      ...this.formatCategory(row),
      level: row.level
    }));
  }

  static async update(id, updateData) {
    const { error, value } = categorySchema.validate(updateData, { allowUnknown: true });
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    // Check if parent exists (if parentId is provided)
    if (value.parentId) {
      const parentExists = await this.findById(value.parentId);
      if (!parentExists) {
        throw new Error('Parent category does not exist');
      }
      
      // Prevent circular references
      if (value.parentId === id) {
        throw new Error('Category cannot be its own parent');
      }
    }

    const fields = [];
    const values = [];
    let paramCount = 0;

    Object.keys(value).forEach(key => {
      paramCount++;
      const dbField = key === 'parentId' ? 'parent_id' :
                     key === 'iconUrl' ? 'icon_url' :
                     key === 'isActive' ? 'is_active' :
                     key === 'sortOrder' ? 'sort_order' :
                     key.replace(/([A-Z])/g, '_$1').toLowerCase();
      
      fields.push(`${dbField} = $${paramCount}`);
      values.push(value[key]);
    });

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    paramCount++;
    values.push(id);

    const query = `
      UPDATE categories 
      SET ${fields.join(', ')}, updated_at = NOW()
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pgPool.query(query, values);
    if (result.rows.length === 0) {
      return null;
    }

    return this.formatCategory(result.rows[0]);
  }

  static async delete(id) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      // Check if category has children
      const childrenResult = await client.query('SELECT id FROM categories WHERE parent_id = $1', [id]);
      if (childrenResult.rows.length > 0) {
        throw new Error('Cannot delete category with child categories');
      }

      // Check if category has courses
      const coursesResult = await client.query('SELECT id FROM courses WHERE category = (SELECT name FROM categories WHERE id = $1)', [id]);
      if (coursesResult.rows.length > 0) {
        throw new Error('Cannot delete category with associated courses');
      }

      const result = await client.query('DELETE FROM categories WHERE id = $1 RETURNING *', [id]);
      
      await client.query('COMMIT');
      return result.rows.length > 0;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static formatCategory(row) {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      parentId: row.parent_id,
      parentName: row.parent_name,
      iconUrl: row.icon_url,
      color: row.color,
      isActive: row.is_active,
      sortOrder: row.sort_order,
      courseCount: parseInt(row.course_count || 0),
      childrenCount: parseInt(row.children_count || 0),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}

module.exports = Category;