const pool = require('../config/database').pgPool || require('../config/database');

class PostInteraction {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.post_id = data.post_id;
    this.interaction_type = data.interaction_type;
    this.created_at = data.created_at;
  }

  static async create(interactionData) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const data = {
        ...interactionData,
        created_at: new Date().toISOString()
      };
      const interaction = await pool.insert('post_interactions', data);
      return interaction ? new PostInteraction(interaction) : null;
    }

    const { user_id, post_id, interaction_type } = interactionData;
    const query = `
      INSERT INTO post_interactions (user_id, post_id, interaction_type)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id, post_id, interaction_type) DO NOTHING
      RETURNING *
    `;
    const result = await pool.query(query, [user_id, post_id, interaction_type]);
    return result.rows.length > 0 ? new PostInteraction(result.rows[0]) : null;
  }

  static async remove(userId, postId, interactionType) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      // For mock database, we'll just return true to simulate successful removal
      return true;
    }

    const query = `
      DELETE FROM post_interactions 
      WHERE user_id = $1 AND post_id = $2 AND interaction_type = $3
      RETURNING *
    `;
    const result = await pool.query(query, [userId, postId, interactionType]);
    return result.rows.length > 0;
  }

  static async getByPost(postId, interactionType = null) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const interactions = await pool.findAll('post_interactions', { post_id: postId });
      const filtered = interactionType 
        ? interactions.filter(i => i.interaction_type === interactionType)
        : interactions;
      return filtered.map(i => new PostInteraction(i));
    }

    let query = `
      SELECT pi.*, u.name as user_name
      FROM post_interactions pi
      JOIN users u ON pi.user_id = u.id
      WHERE pi.post_id = $1
    `;
    const params = [postId];

    if (interactionType) {
      query += ' AND pi.interaction_type = $2';
      params.push(interactionType);
    }

    query += ' ORDER BY pi.created_at DESC';
    
    const result = await pool.query(query, params);
    return result.rows.map(row => new PostInteraction(row));
  }

  static async getUserInteraction(userId, postId, interactionType) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const interactions = await pool.findAll('post_interactions', { 
        user_id: userId, 
        post_id: postId, 
        interaction_type: interactionType 
      });
      return interactions.length > 0 ? new PostInteraction(interactions[0]) : null;
    }

    const query = `
      SELECT * FROM post_interactions 
      WHERE user_id = $1 AND post_id = $2 AND interaction_type = $3
    `;
    const result = await pool.query(query, [userId, postId, interactionType]);
    return result.rows.length > 0 ? new PostInteraction(result.rows[0]) : null;
  }

  static async getInteractionCounts(postId) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const interactions = await pool.findAll('post_interactions', { post_id: postId });
      const counts = {};
      interactions.forEach(i => {
        counts[i.interaction_type] = (counts[i.interaction_type] || 0) + 1;
      });
      return counts;
    }

    const query = `
      SELECT interaction_type, COUNT(*) as count
      FROM post_interactions
      WHERE post_id = $1
      GROUP BY interaction_type
    `;
    const result = await pool.query(query, [postId]);
    
    const counts = {};
    result.rows.forEach(row => {
      counts[row.interaction_type] = parseInt(row.count);
    });
    
    return counts;
  }
}

class DiscussionInteraction {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.discussion_id = data.discussion_id;
    this.interaction_type = data.interaction_type;
    this.created_at = data.created_at;
  }

  static async create(interactionData) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const data = {
        ...interactionData,
        created_at: new Date().toISOString()
      };
      const interaction = await pool.insert('discussion_interactions', data);
      return interaction ? new DiscussionInteraction(interaction) : null;
    }

    const { user_id, discussion_id, interaction_type } = interactionData;
    const query = `
      INSERT INTO discussion_interactions (user_id, discussion_id, interaction_type)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id, discussion_id, interaction_type) DO NOTHING
      RETURNING *
    `;
    const result = await pool.query(query, [user_id, discussion_id, interaction_type]);
    return result.rows.length > 0 ? new DiscussionInteraction(result.rows[0]) : null;
  }

  static async remove(userId, discussionId, interactionType) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      // For mock database, we'll just return true to simulate successful removal
      return true;
    }

    const query = `
      DELETE FROM discussion_interactions 
      WHERE user_id = $1 AND discussion_id = $2 AND interaction_type = $3
      RETURNING *
    `;
    const result = await pool.query(query, [userId, discussionId, interactionType]);
    return result.rows.length > 0;
  }

  static async getByDiscussion(discussionId, interactionType = null) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const interactions = await pool.findAll('discussion_interactions', { discussion_id: discussionId });
      const filtered = interactionType 
        ? interactions.filter(i => i.interaction_type === interactionType)
        : interactions;
      return filtered.map(i => new DiscussionInteraction(i));
    }

    let query = `
      SELECT di.*, u.name as user_name
      FROM discussion_interactions di
      JOIN users u ON di.user_id = u.id
      WHERE di.discussion_id = $1
    `;
    const params = [discussionId];

    if (interactionType) {
      query += ' AND di.interaction_type = $2';
      params.push(interactionType);
    }

    query += ' ORDER BY di.created_at DESC';
    
    const result = await pool.query(query, params);
    return result.rows.map(row => new DiscussionInteraction(row));
  }

  static async getUserInteraction(userId, discussionId, interactionType) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const interactions = await pool.findAll('discussion_interactions', { 
        user_id: userId, 
        discussion_id: discussionId, 
        interaction_type: interactionType 
      });
      return interactions.length > 0 ? new DiscussionInteraction(interactions[0]) : null;
    }

    const query = `
      SELECT * FROM discussion_interactions 
      WHERE user_id = $1 AND discussion_id = $2 AND interaction_type = $3
    `;
    const result = await pool.query(query, [userId, discussionId, interactionType]);
    return result.rows.length > 0 ? new DiscussionInteraction(result.rows[0]) : null;
  }

  static async getInteractionCounts(discussionId) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const interactions = await pool.findAll('discussion_interactions', { discussion_id: discussionId });
      const counts = {};
      interactions.forEach(i => {
        counts[i.interaction_type] = (counts[i.interaction_type] || 0) + 1;
      });
      return counts;
    }

    const query = `
      SELECT interaction_type, COUNT(*) as count
      FROM discussion_interactions
      WHERE discussion_id = $1
      GROUP BY interaction_type
    `;
    const result = await pool.query(query, [discussionId]);
    
    const counts = {};
    result.rows.forEach(row => {
      counts[row.interaction_type] = parseInt(row.count);
    });
    
    return counts;
  }

  static async getFollowedDiscussions(userId, options = {}) {
    const { page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const interactions = await pool.findAll('discussion_interactions', { 
        user_id: userId, 
        interaction_type: 'follow' 
      });
      const discussionIds = interactions.map(i => i.discussion_id);
      const discussions = await Promise.all(
        discussionIds.map(id => pool.findById('discussions', id))
      );
      return discussions.filter(d => d !== null);
    }

    const query = `
      SELECT d.*, 
             u.name as author_name,
             f.name as forum_name,
             di.created_at as followed_at
      FROM discussion_interactions di
      JOIN discussions d ON di.discussion_id = d.id
      JOIN users u ON d.user_id = u.id
      JOIN forums f ON d.forum_id = f.id
      WHERE di.user_id = $1 AND di.interaction_type = 'follow'
        AND d.is_moderated = false
      ORDER BY d.last_activity_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [userId, limit, offset]);
    return result.rows;
  }
}

module.exports = { PostInteraction, DiscussionInteraction };