const pool = require('../config/database').pgPool || require('../config/database');

class Post {
  constructor(data) {
    this.id = data.id;
    this.discussion_id = data.discussion_id;
    this.user_id = data.user_id;
    this.parent_post_id = data.parent_post_id;
    this.content = data.content;
    this.is_edited = data.is_edited;
    this.is_moderated = data.is_moderated;
    this.edited_at = data.edited_at;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    
    // Additional fields from joins
    this.author_name = data.author_name;
    this.like_count = data.like_count;
    this.user_liked = data.user_liked;
    this.reply_count = data.reply_count;
  }

  static async findByDiscussion(discussionId, options = {}) {
    const { page = 1, limit = 50, userId = null } = options;
    const offset = (page - 1) * limit;

    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const posts = await pool.findAll('posts', { discussion_id: discussionId });
      return posts.map(post => new Post(post));
    }

    const query = `
      WITH RECURSIVE post_tree AS (
        -- Base case: top-level posts (no parent)
        SELECT p.*, u.name as author_name, 0 as depth,
               COUNT(DISTINCT pi.id) FILTER (WHERE pi.interaction_type = 'like') as like_count,
               CASE WHEN user_likes.user_id IS NOT NULL THEN true ELSE false END as user_liked,
               COUNT(DISTINCT replies.id) as reply_count
        FROM posts p
        JOIN users u ON p.user_id = u.id
        LEFT JOIN post_interactions pi ON p.id = pi.post_id
        LEFT JOIN post_interactions user_likes ON p.id = user_likes.post_id 
          AND user_likes.user_id = $2 AND user_likes.interaction_type = 'like'
        LEFT JOIN posts replies ON p.id = replies.parent_post_id AND replies.is_moderated = false
        WHERE p.discussion_id = $1 AND p.parent_post_id IS NULL AND p.is_moderated = false
        GROUP BY p.id, u.name, user_likes.user_id
        
        UNION ALL
        
        -- Recursive case: child posts
        SELECT p.*, u.name as author_name, pt.depth + 1,
               COUNT(DISTINCT pi.id) FILTER (WHERE pi.interaction_type = 'like') as like_count,
               CASE WHEN user_likes.user_id IS NOT NULL THEN true ELSE false END as user_liked,
               COUNT(DISTINCT replies.id) as reply_count
        FROM posts p
        JOIN users u ON p.user_id = u.id
        JOIN post_tree pt ON p.parent_post_id = pt.id
        LEFT JOIN post_interactions pi ON p.id = pi.post_id
        LEFT JOIN post_interactions user_likes ON p.id = user_likes.post_id 
          AND user_likes.user_id = $2 AND user_likes.interaction_type = 'like'
        LEFT JOIN posts replies ON p.id = replies.parent_post_id AND replies.is_moderated = false
        WHERE p.is_moderated = false AND pt.depth < 5  -- Limit nesting depth
        GROUP BY p.id, u.name, user_likes.user_id, pt.depth
      )
      SELECT * FROM post_tree
      ORDER BY depth, created_at ASC
      LIMIT $3 OFFSET $4
    `;
    
    const result = await pool.query(query, [discussionId, userId, limit, offset]);
    return result.rows.map(row => new Post(row));
  }

  static async findById(id, userId = null) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const post = await pool.findById('posts', id);
      return post ? new Post(post) : null;
    }

    const query = `
      SELECT p.*, 
             u.name as author_name,
             COUNT(DISTINCT pi.id) FILTER (WHERE pi.interaction_type = 'like') as like_count,
             CASE WHEN user_likes.user_id IS NOT NULL THEN true ELSE false END as user_liked,
             COUNT(DISTINCT replies.id) as reply_count
      FROM posts p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN post_interactions pi ON p.id = pi.post_id
      LEFT JOIN post_interactions user_likes ON p.id = user_likes.post_id 
        AND user_likes.user_id = $2 AND user_likes.interaction_type = 'like'
      LEFT JOIN posts replies ON p.id = replies.parent_post_id AND replies.is_moderated = false
      WHERE p.id = $1 AND p.is_moderated = false
      GROUP BY p.id, u.name, user_likes.user_id
    `;
    
    const result = await pool.query(query, [id, userId]);
    return result.rows.length > 0 ? new Post(result.rows[0]) : null;
  }

  static async create(postData) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const data = {
        ...postData,
        is_edited: false,
        is_moderated: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const post = await pool.insert('posts', data);
      return new Post(post);
    }

    const { discussion_id, user_id, parent_post_id, content } = postData;
    const query = `
      INSERT INTO posts (discussion_id, user_id, parent_post_id, content)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const result = await pool.query(query, [discussion_id, user_id, parent_post_id, content]);
    return new Post(result.rows[0]);
  }

  async update(updateData) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const data = {
        ...updateData,
        updated_at: new Date().toISOString(),
        is_edited: true,
        edited_at: new Date().toISOString()
      };
      const post = await pool.update('posts', this.id, data);
      return post ? new Post(post) : null;
    }

    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined && key !== 'id') {
        fields.push(`${key} = $${paramCount}`);
        values.push(updateData[key]);
        paramCount++;
      }
    });

    if (fields.length === 0) return this;

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    fields.push(`is_edited = true`);
    fields.push(`edited_at = CURRENT_TIMESTAMP`);
    values.push(this.id);

    const query = `
      UPDATE posts 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return new Post(result.rows[0]);
  }

  async delete() {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const result = await pool.update('posts', this.id, { is_moderated: true });
      return !!result;
    }

    const query = 'UPDATE posts SET is_moderated = true WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [this.id]);
    return result.rows.length > 0;
  }

  static async findByUser(userId, options = {}) {
    const { page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const posts = await pool.findAll('posts', { user_id: userId });
      return posts.map(post => new Post(post));
    }

    const query = `
      SELECT p.*, 
             u.name as author_name,
             d.title as discussion_title,
             COUNT(DISTINCT pi.id) FILTER (WHERE pi.interaction_type = 'like') as like_count
      FROM posts p
      JOIN users u ON p.user_id = u.id
      JOIN discussions d ON p.discussion_id = d.id
      LEFT JOIN post_interactions pi ON p.id = pi.post_id
      WHERE p.user_id = $1 AND p.is_moderated = false
      GROUP BY p.id, u.name, d.title
      ORDER BY p.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [userId, limit, offset]);
    return result.rows.map(row => new Post(row));
  }

  async getReplies(userId = null) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const replies = await pool.findAll('posts', { parent_post_id: this.id });
      return replies.map(reply => new Post(reply));
    }

    const query = `
      SELECT p.*, 
             u.name as author_name,
             COUNT(DISTINCT pi.id) FILTER (WHERE pi.interaction_type = 'like') as like_count,
             CASE WHEN user_likes.user_id IS NOT NULL THEN true ELSE false END as user_liked
      FROM posts p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN post_interactions pi ON p.id = pi.post_id
      LEFT JOIN post_interactions user_likes ON p.id = user_likes.post_id 
        AND user_likes.user_id = $2 AND user_likes.interaction_type = 'like'
      WHERE p.parent_post_id = $1 AND p.is_moderated = false
      GROUP BY p.id, u.name, user_likes.user_id
      ORDER BY p.created_at ASC
    `;
    
    const result = await pool.query(query, [this.id, userId]);
    return result.rows.map(row => new Post(row));
  }
}

module.exports = Post;