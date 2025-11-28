const pool = require('../config/database').pgPool || require('../config/database');

class Forum {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.description = data.description;
    this.category = data.category;
    this.career_field = data.career_field;
    this.is_active = data.is_active;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  static async findAll() {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const forums = await pool.findAll('forums');
      return forums.map(forum => new Forum(forum));
    }
    
    const query = `
      SELECT f.*, 
             COUNT(d.id) as discussion_count,
             MAX(d.last_activity_at) as last_activity
      FROM forums f
      LEFT JOIN discussions d ON f.id = d.forum_id AND d.is_moderated = false
      WHERE f.is_active = true
      GROUP BY f.id
      ORDER BY f.category, f.name
    `;
    const result = await pool.query(query);
    return result.rows.map(row => new Forum(row));
  }

  static async findById(id) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const forum = await pool.findById('forums', id);
      return forum ? new Forum(forum) : null;
    }
    
    const query = `
      SELECT f.*, 
             COUNT(d.id) as discussion_count,
             MAX(d.last_activity_at) as last_activity
      FROM forums f
      LEFT JOIN discussions d ON f.id = d.forum_id AND d.is_moderated = false
      WHERE f.id = $1 AND f.is_active = true
      GROUP BY f.id
    `;
    const result = await pool.query(query, [id]);
    return result.rows.length > 0 ? new Forum(result.rows[0]) : null;
  }

  static async findByCategory(category) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const forums = await pool.findAll('forums', { category });
      return forums.map(forum => new Forum(forum));
    }
    
    const query = `
      SELECT f.*, 
             COUNT(d.id) as discussion_count,
             MAX(d.last_activity_at) as last_activity
      FROM forums f
      LEFT JOIN discussions d ON f.id = d.forum_id AND d.is_moderated = false
      WHERE f.category = $1 AND f.is_active = true
      GROUP BY f.id
      ORDER BY f.name
    `;
    const result = await pool.query(query, [category]);
    return result.rows.map(row => new Forum(row));
  }

  static async create(forumData) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const data = {
        ...forumData,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const forum = await pool.insert('forums', data);
      return new Forum(forum);
    }
    
    const { name, description, category, career_field } = forumData;
    const query = `
      INSERT INTO forums (name, description, category, career_field)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const result = await pool.query(query, [name, description, category, career_field]);
    return new Forum(result.rows[0]);
  }

  async update(updateData) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const data = {
        ...updateData,
        updated_at: new Date().toISOString()
      };
      const forum = await pool.update('forums', this.id, data);
      return forum ? new Forum(forum) : null;
    }
    
    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        fields.push(`${key} = $${paramCount}`);
        values.push(updateData[key]);
        paramCount++;
      }
    });

    if (fields.length === 0) return this;

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(this.id);

    const query = `
      UPDATE forums 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return new Forum(result.rows[0]);
  }

  async delete() {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const result = await pool.update('forums', this.id, { is_active: false });
      return !!result;
    }
    
    const query = 'UPDATE forums SET is_active = false WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [this.id]);
    return result.rows.length > 0;
  }
}

module.exports = Forum;