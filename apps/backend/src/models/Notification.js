const pool = require('../config/database').pgPool || require('../config/database');

class Notification {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.type = data.type;
    this.title = data.title;
    this.message = data.message;
    this.data = data.data;
    this.is_read = data.is_read;
    this.created_at = data.created_at;
  }

  static async findByUser(userId, options = {}) {
    const { page = 1, limit = 50, unread_only = false } = options;
    const offset = (page - 1) * limit;

    let whereClause = 'user_id = $1';
    const params = [userId, limit, offset];
    
    if (unread_only) {
      whereClause += ' AND is_read = false';
    }

    const query = `
      SELECT * FROM notifications
      WHERE ${whereClause}
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, params);
    return result.rows.map(row => new Notification(row));
  }

  static async getUnreadCount(userId) {
    const query = 'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = false';
    const result = await pool.query(query, [userId]);
    return parseInt(result.rows[0].count);
  }

  static async create(notificationData) {
    const { user_id, type, title, message, data } = notificationData;
    const query = `
      INSERT INTO notifications (user_id, type, title, message, data)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const result = await pool.query(query, [user_id, type, title, message, JSON.stringify(data)]);
    return new Notification(result.rows[0]);
  }

  static async createBulk(notifications) {
    if (notifications.length === 0) return [];

    const values = [];
    const placeholders = [];
    
    notifications.forEach((notif, index) => {
      const baseIndex = index * 5;
      placeholders.push(`($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4}, $${baseIndex + 5})`);
      values.push(notif.user_id, notif.type, notif.title, notif.message, JSON.stringify(notif.data || {}));
    });

    const query = `
      INSERT INTO notifications (user_id, type, title, message, data)
      VALUES ${placeholders.join(', ')}
      RETURNING *
    `;
    
    const result = await pool.query(query, values);
    return result.rows.map(row => new Notification(row));
  }

  async markAsRead() {
    const query = 'UPDATE notifications SET is_read = true WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [this.id]);
    if (result.rows.length > 0) {
      this.is_read = true;
    }
    return this;
  }

  static async markAllAsRead(userId) {
    const query = 'UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false';
    const result = await pool.query(query, [userId]);
    return result.rowCount;
  }

  static async deleteOld(daysOld = 30) {
    const query = `
      DELETE FROM notifications 
      WHERE created_at < CURRENT_TIMESTAMP - INTERVAL '${daysOld} days'
      RETURNING COUNT(*)
    `;
    const result = await pool.query(query);
    return result.rowCount;
  }

  // Notification type helpers
  static async createPostReply(userId, postData) {
    return this.create({
      user_id: userId,
      type: 'post_reply',
      title: 'New Reply to Your Post',
      message: `Someone replied to your post in "${postData.discussion_title}"`,
      data: {
        post_id: postData.post_id,
        discussion_id: postData.discussion_id,
        reply_author: postData.reply_author
      }
    });
  }

  static async createDiscussionReply(userId, discussionData) {
    return this.create({
      user_id: userId,
      type: 'discussion_reply',
      title: 'New Reply in Discussion',
      message: `New reply in "${discussionData.discussion_title}"`,
      data: {
        discussion_id: discussionData.discussion_id,
        post_id: discussionData.post_id,
        reply_author: discussionData.reply_author
      }
    });
  }

  static async createMentorshipRequest(userId, requestData) {
    return this.create({
      user_id: userId,
      type: 'mentorship_request',
      title: 'New Mentorship Request',
      message: `${requestData.mentee_name} has requested mentorship in ${requestData.career_field}`,
      data: {
        request_id: requestData.request_id,
        mentee_id: requestData.mentee_id,
        career_field: requestData.career_field
      }
    });
  }

  static async createMentorshipAccepted(userId, mentorshipData) {
    return this.create({
      user_id: userId,
      type: 'mentorship_accepted',
      title: 'Mentorship Request Accepted',
      message: `${mentorshipData.mentor_name} has accepted your mentorship request`,
      data: {
        mentorship_id: mentorshipData.mentorship_id,
        mentor_id: mentorshipData.mentor_id,
        career_field: mentorshipData.career_field
      }
    });
  }

  static async createPostLike(userId, likeData) {
    return this.create({
      user_id: userId,
      type: 'post_like',
      title: 'Someone Liked Your Post',
      message: `${likeData.liker_name} liked your post`,
      data: {
        post_id: likeData.post_id,
        discussion_id: likeData.discussion_id,
        liker_id: likeData.liker_id
      }
    });
  }

  static async createMentorshipCompleted(userId, mentorshipData) {
    return this.create({
      user_id: userId,
      type: 'mentorship_completed',
      title: 'Mentorship Completed',
      message: `Your mentorship with ${mentorshipData.partner_name} has been completed`,
      data: {
        mentorship_id: mentorshipData.mentorship_id,
        partner_id: mentorshipData.partner_id,
        career_field: mentorshipData.career_field
      }
    });
  }
}

module.exports = Notification;