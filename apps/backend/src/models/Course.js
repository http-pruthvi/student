const { pgPool } = require('../config/database');
const Joi = require('joi');

// Course validation schema
const courseSchema = Joi.object({
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().min(10).max(2000).required(),
  category: Joi.string().min(2).max(100).required(),
  difficulty: Joi.string().valid('beginner', 'intermediate', 'advanced').required(),
  duration: Joi.number().integer().min(1).max(10000).required(), // in minutes
  prerequisites: Joi.array().items(Joi.string()).default([]),
  skills: Joi.array().items(Joi.string()).default([]),
  language: Joi.string().min(2).max(10).default('en'),
  tags: Joi.array().items(Joi.string()).default([]),
  isPublished: Joi.boolean().default(false),
  price: Joi.number().min(0).default(0),
  thumbnailUrl: Joi.string().uri().allow('').default(''),
  createdBy: Joi.string().uuid().required()
});

// Module validation schema
const moduleSchema = Joi.object({
  courseId: Joi.string().uuid().required(),
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().max(1000).default(''),
  type: Joi.string().valid('video', 'text', 'quiz', 'interactive', 'pdf').required(),
  content: Joi.string().allow('').default(''),
  contentUrl: Joi.string().uri().allow('').default(''),
  duration: Joi.number().integer().min(0).default(0), // in minutes
  order: Joi.number().integer().min(1).required(),
  isRequired: Joi.boolean().default(true)
});

class Course {
  static async create(courseData) {
    const { error, value } = courseSchema.validate(courseData);
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      const courseQuery = `
        INSERT INTO courses (
          title, description, category, difficulty, duration, 
          prerequisites, skills, language, tags, is_published, 
          price, thumbnail_url, created_by, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), NOW())
        RETURNING *
      `;

      const courseValues = [
        value.title,
        value.description,
        value.category,
        value.difficulty,
        value.duration,
        JSON.stringify(value.prerequisites),
        JSON.stringify(value.skills),
        value.language,
        JSON.stringify(value.tags),
        value.isPublished,
        value.price,
        value.thumbnailUrl,
        value.createdBy
      ];

      const result = await client.query(courseQuery, courseValues);
      await client.query('COMMIT');

      return this.formatCourse(result.rows[0]);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async findById(id) {
    const query = `
      SELECT c.*, 
             COUNT(m.id) as module_count,
             AVG(r.rating) as average_rating,
             COUNT(r.id) as rating_count
      FROM courses c
      LEFT JOIN course_modules m ON c.id = m.course_id
      LEFT JOIN course_ratings r ON c.id = r.course_id
      WHERE c.id = $1
      GROUP BY c.id
    `;

    const result = await pgPool.query(query, [id]);
    if (result.rows.length === 0) {
      return null;
    }

    const course = this.formatCourse(result.rows[0]);
    course.modules = await this.getModulesByCourseId(id);
    return course;
  }

  static async findAll(filters = {}) {
    let query = `
      SELECT c.*, 
             COUNT(m.id) as module_count,
             AVG(r.rating) as average_rating,
             COUNT(r.id) as rating_count
      FROM courses c
      LEFT JOIN course_modules m ON c.id = m.course_id
      LEFT JOIN course_ratings r ON c.id = r.course_id
    `;

    const conditions = [];
    const values = [];
    let paramCount = 0;

    // Add filters
    if (filters.category) {
      paramCount++;
      conditions.push(`c.category = $${paramCount}`);
      values.push(filters.category);
    }

    if (filters.difficulty) {
      paramCount++;
      conditions.push(`c.difficulty = $${paramCount}`);
      values.push(filters.difficulty);
    }

    if (filters.language) {
      paramCount++;
      conditions.push(`c.language = $${paramCount}`);
      values.push(filters.language);
    }

    if (filters.isPublished !== undefined) {
      paramCount++;
      conditions.push(`c.is_published = $${paramCount}`);
      values.push(filters.isPublished);
    }

    if (filters.search) {
      paramCount++;
      conditions.push(`(c.title ILIKE $${paramCount} OR c.description ILIKE $${paramCount})`);
      values.push(`%${filters.search}%`);
    }

    if (filters.tags && filters.tags.length > 0) {
      paramCount++;
      conditions.push(`c.tags::jsonb ?| $${paramCount}`);
      values.push(filters.tags);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' GROUP BY c.id';

    // Add sorting
    if (filters.sortBy) {
      const sortField = filters.sortBy === 'rating' ? 'average_rating' : 
                       filters.sortBy === 'created' ? 'c.created_at' : 'c.title';
      const sortOrder = filters.sortOrder === 'desc' ? 'DESC' : 'ASC';
      query += ` ORDER BY ${sortField} ${sortOrder}`;
    } else {
      query += ' ORDER BY c.created_at DESC';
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
    return result.rows.map(row => this.formatCourse(row));
  }

  static async update(id, updateData) {
    const { error, value } = courseSchema.validate(updateData, { allowUnknown: true });
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    const fields = [];
    const values = [];
    let paramCount = 0;

    Object.keys(value).forEach(key => {
      if (key !== 'createdBy') { // Don't allow updating creator
        paramCount++;
        const dbField = key === 'isPublished' ? 'is_published' :
                       key === 'thumbnailUrl' ? 'thumbnail_url' :
                       key === 'createdBy' ? 'created_by' :
                       key.replace(/([A-Z])/g, '_$1').toLowerCase();
        
        fields.push(`${dbField} = $${paramCount}`);
        
        if (Array.isArray(value[key])) {
          values.push(JSON.stringify(value[key]));
        } else {
          values.push(value[key]);
        }
      }
    });

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    paramCount++;
    values.push(id);

    const query = `
      UPDATE courses 
      SET ${fields.join(', ')}, updated_at = NOW()
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pgPool.query(query, values);
    if (result.rows.length === 0) {
      return null;
    }

    return this.formatCourse(result.rows[0]);
  }

  static async delete(id) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      // Delete modules first (foreign key constraint)
      await client.query('DELETE FROM course_modules WHERE course_id = $1', [id]);
      
      // Delete ratings
      await client.query('DELETE FROM course_ratings WHERE course_id = $1', [id]);
      
      // Delete enrollments
      await client.query('DELETE FROM course_enrollments WHERE course_id = $1', [id]);
      
      // Delete course
      const result = await client.query('DELETE FROM courses WHERE id = $1 RETURNING *', [id]);
      
      await client.query('COMMIT');
      return result.rows.length > 0;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Module methods
  static async createModule(moduleData) {
    const { error, value } = moduleSchema.validate(moduleData);
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    const query = `
      INSERT INTO course_modules (
        course_id, title, description, type, content, content_url, 
        duration, order_index, is_required, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
      RETURNING *
    `;

    const values = [
      value.courseId,
      value.title,
      value.description,
      value.type,
      value.content,
      value.contentUrl,
      value.duration,
      value.order,
      value.isRequired
    ];

    const result = await pgPool.query(query, values);
    return this.formatModule(result.rows[0]);
  }

  static async getModulesByCourseId(courseId) {
    const query = `
      SELECT * FROM course_modules 
      WHERE course_id = $1 
      ORDER BY order_index ASC
    `;

    const result = await pgPool.query(query, [courseId]);
    return result.rows.map(row => this.formatModule(row));
  }

  static async updateModule(id, updateData) {
    const { error, value } = moduleSchema.validate(updateData, { allowUnknown: true });
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    const fields = [];
    const values = [];
    let paramCount = 0;

    Object.keys(value).forEach(key => {
      if (key !== 'courseId') { // Don't allow updating course ID
        paramCount++;
        const dbField = key === 'contentUrl' ? 'content_url' :
                       key === 'isRequired' ? 'is_required' :
                       key === 'order' ? 'order_index' :
                       key.replace(/([A-Z])/g, '_$1').toLowerCase();
        
        fields.push(`${dbField} = $${paramCount}`);
        values.push(value[key]);
      }
    });

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    paramCount++;
    values.push(id);

    const query = `
      UPDATE course_modules 
      SET ${fields.join(', ')}, updated_at = NOW()
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pgPool.query(query, values);
    if (result.rows.length === 0) {
      return null;
    }

    return this.formatModule(result.rows[0]);
  }

  static async deleteModule(id) {
    const result = await pgPool.query('DELETE FROM course_modules WHERE id = $1 RETURNING *', [id]);
    return result.rows.length > 0;
  }

  // Helper methods
  static formatCourse(row) {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      difficulty: row.difficulty,
      duration: row.duration,
      prerequisites: JSON.parse(row.prerequisites || '[]'),
      skills: JSON.parse(row.skills || '[]'),
      language: row.language,
      tags: JSON.parse(row.tags || '[]'),
      isPublished: row.is_published,
      price: parseFloat(row.price || 0),
      thumbnailUrl: row.thumbnail_url,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      moduleCount: parseInt(row.module_count || 0),
      averageRating: parseFloat(row.average_rating || 0),
      ratingCount: parseInt(row.rating_count || 0)
    };
  }

  static formatModule(row) {
    return {
      id: row.id,
      courseId: row.course_id,
      title: row.title,
      description: row.description,
      type: row.type,
      content: row.content,
      contentUrl: row.content_url,
      duration: row.duration,
      order: row.order_index,
      isRequired: row.is_required,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}

module.exports = Course;