const pool = require('../config/database').pgPool || require('../config/database');

class Discussion {
  constructor(data) {
    this.id = data.id;
    this.forum_id = data.forum_id;
    this.user_id = data.user_id;
    this.title = data.title;
    this.content = data.content;
    this.is_pinned = data.is_pinned;
    this.is_locked = data.is_locked;
    this.is_moderated = data.is_moderated;
    this.view_count = data.view_count;
    this.reply_count = data.reply_count;
    this.last_activity_at = data.last_activity_at;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    
    // Additional fields from joins
    this.author_name = data.author_name;
    this.forum_name = data.forum_name;
    this.like_count = data.like_count;
    this.user_liked = data.user_liked;
  }

  static async findByForum(forumId, options = {}) {
    const { page = 1, limit = 20, userId = null } = options;
    const offset = (page - 1) * limit;

    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const discussions = await pool.findAll('discussions', { forum_id: forumId });
      return discussions.map(discussion => new Discussion(discussion));
    }

    const query = `
      SELECT d.*, 
             u.name as author_name,
             f.name as forum_name,
             COUNT(DISTINCT di.id) FILTER (WHERE di.interaction_type = 'like') as like_count,
             CASE WHEN user_likes.user_id IS NOT NULL THEN true ELSE false END as user_liked
      FROM discussions d
      JOIN users u ON d.user_id = u.id
      JOIN forums f ON d.forum_id = f.id
      LEFT JOIN discussion_interactions di ON d.id = di.discussion_id
      LEFT JOIN discussion_interactions user_likes ON d.id = user_likes.discussion_id 
        AND user_likes.user_id = $2 AND user_likes.interaction_type = 'like'
      WHERE d.forum_id = $1 AND d.is_moderated = false
      GROUP BY d.id, u.name, f.name, user_likes.user_id
      ORDER BY d.is_pinned DESC, d.last_activity_at DESC
      LIMIT $3 OFFSET $4
    `;
    
    const result = await pool.query(query, [forumId, userId, limit, offset]);
    return result.rows.map(row => new Discussion(row));
  }

  static async findById(id, userId = null) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const discussion = await pool.findById('discussions', id);
      return discussion ? new Discussion(discussion) : null;
    }

    const query = `
      SELECT d.*, 
             u.name as author_name,
             f.name as forum_name,
             COUNT(DISTINCT di.id) FILTER (WHERE di.interaction_type = 'like') as like_count,
             CASE WHEN user_likes.user_id IS NOT NULL THEN true ELSE false END as user_liked
      FROM discussions d
      JOIN users u ON d.user_id = u.id
      JOIN forums f ON d.forum_id = f.id
      LEFT JOIN discussion_interactions di ON d.id = di.discussion_id
      LEFT JOIN discussion_interactions user_likes ON d.id = user_likes.discussion_id 
        AND user_likes.user_id = $2 AND user_likes.interaction_type = 'like'
      WHERE d.id = $1 AND d.is_moderated = false
      GROUP BY d.id, u.name, f.name, user_likes.user_id
    `;
    
    const result = await pool.query(query, [id, userId]);
    return result.rows.length > 0 ? new Discussion(result.rows[0]) : null;
  }

  static async search(searchTerm, options = {}) {
    const { page = 1, limit = 20, forumId = null, userId = null } = options;
    const offset = (page - 1) * limit;

    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      // Simple search implementation for mock database
      const discussions = await pool.findAll('discussions');
      const filtered = discussions.filter(d => 
        d.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.content.toLowerCase().includes(searchTerm.toLowerCase())
      );
      return filtered.map(d => new Discussion(d));
    }

    let whereClause = 'd.is_moderated = false AND (d.title ILIKE $1 OR d.content ILIKE $1)';
    const params = [`%${searchTerm}%`, userId, limit, offset];
    
    if (forumId) {
      whereClause += ' AND d.forum_id = $5';
      params.push(forumId);
    }

    const query = `
      SELECT d.*, 
             u.name as author_name,
             f.name as forum_name,
             COUNT(DISTINCT di.id) FILTER (WHERE di.interaction_type = 'like') as like_count,
             CASE WHEN user_likes.user_id IS NOT NULL THEN true ELSE false END as user_liked
      FROM discussions d
      JOIN users u ON d.user_id = u.id
      JOIN forums f ON d.forum_id = f.id
      LEFT JOIN discussion_interactions di ON d.id = di.discussion_id
      LEFT JOIN discussion_interactions user_likes ON d.id = user_likes.discussion_id 
        AND user_likes.user_id = $2 AND user_likes.interaction_type = 'like'
      WHERE ${whereClause}
      GROUP BY d.id, u.name, f.name, user_likes.user_id
      ORDER BY d.last_activity_at DESC
      LIMIT $3 OFFSET $4
    `;
    
    const result = await pool.query(query, params);
    return result.rows.map(row => new Discussion(row));
  }

  static async create(discussionData) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const data = {
        ...discussionData,
        is_pinned: false,
        is_locked: false,
        is_moderated: false,
        view_count: 0,
        reply_count: 0,
        last_activity_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const discussion = await pool.insert('discussions', data);
      return new Discussion(discussion);
    }

    const { forum_id, user_id, title, content } = discussionData;
    const query = `
      INSERT INTO discussions (forum_id, user_id, title, content)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const result = await pool.query(query, [forum_id, user_id, title, content]);
    return new Discussion(result.rows[0]);
  }

  async update(updateData) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const data = {
        ...updateData,
        updated_at: new Date().toISOString()
      };
      const discussion = await pool.update('discussions', this.id, data);
      return discussion ? new Discussion(discussion) : null;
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
      UPDATE discussions 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return new Discussion(result.rows[0]);
  }

  async incrementViewCount() {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      this.view_count = (this.view_count || 0) + 1;
      await pool.update('discussions', this.id, { view_count: this.view_count });
      return;
    }

    const query = 'UPDATE discussions SET view_count = view_count + 1 WHERE id = $1';
    await pool.query(query, [this.id]);
    this.view_count += 1;
  }

  async delete() {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const result = await pool.update('discussions', this.id, { is_moderated: true });
      return !!result;
    }

    const query = 'UPDATE discussions SET is_moderated = true WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [this.id]);
    return result.rows.length > 0;
  }

  static async getPopular(options = {}) {
    const { limit = 10, timeframe = '7 days' } = options;
    
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const discussions = await pool.findAll('discussions');
      // Simple popularity sorting for mock database
      const sorted = discussions.sort((a, b) => {
        const aScore = (a.view_count || 0) + (a.reply_count || 0) * 2;
        const bScore = (b.view_count || 0) + (b.reply_count || 0) * 2;
        return bScore - aScore;
      });
      return sorted.slice(0, limit).map(d => new Discussion(d));
    }

    const query = `
      SELECT d.*, 
             u.name as author_name,
             f.name as forum_name,
             COUNT(DISTINCT di.id) FILTER (WHERE di.interaction_type = 'like') as like_count
      FROM discussions d
      JOIN users u ON d.user_id = u.id
      JOIN forums f ON d.forum_id = f.id
      LEFT JOIN discussion_interactions di ON d.id = di.discussion_id
      WHERE d.is_moderated = false 
        AND d.created_at > CURRENT_TIMESTAMP - INTERVAL '${timeframe}'
      GROUP BY d.id, u.name, f.name
      ORDER BY (d.view_count + d.reply_count * 2 + COUNT(DISTINCT di.id) * 3) DESC
      LIMIT $1
    `;
    
    const result = await pool.query(query, [limit]);
    return result.rows.map(row => new Discussion(row));
  }
}

module.exports = Discussion;