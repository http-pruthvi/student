const pool = require('../config/database').pgPool || require('../config/database');

class Mentorship {
  constructor(data) {
    this.id = data.id;
    this.mentor_id = data.mentor_id;
    this.mentee_id = data.mentee_id;
    this.status = data.status;
    this.career_field = data.career_field;
    this.description = data.description;
    this.started_at = data.started_at;
    this.ended_at = data.ended_at;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;

    // Additional fields from joins
    this.mentor_name = data.mentor_name;
    this.mentee_name = data.mentee_name;
    this.mentor_bio = data.mentor_bio;
    this.mentor_rating = data.mentor_rating;
  }

  static async findByMentor(mentorId, options = {}) {
    const { status = null, page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    let whereClause = 'm.mentor_id = $1';
    const params = [mentorId, limit, offset];

    if (status) {
      whereClause += ' AND m.status = $4';
      params.push(status);
    }

    const query = `
      SELECT m.*, 
             mentee.name as mentee_name
      FROM mentorships m
      JOIN users mentee ON m.mentee_id = mentee.id
      WHERE ${whereClause}
      ORDER BY m.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, params);
    return result.rows.map(row => new Mentorship(row));
  }

  static async findByMentee(menteeId, options = {}) {
    const { status = null, page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    let whereClause = 'm.mentee_id = $1';
    const params = [menteeId, limit, offset];

    if (status) {
      whereClause += ' AND m.status = $4';
      params.push(status);
    }

    const query = `
      SELECT m.*, 
             mentor.name as mentor_name,
             mp.bio as mentor_bio,
             mp.rating as mentor_rating
      FROM mentorships m
      JOIN users mentor ON m.mentor_id = mentor.id
      LEFT JOIN mentor_profiles mp ON mentor.id = mp.user_id
      WHERE ${whereClause}
      ORDER BY m.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, params);
    return result.rows.map(row => new Mentorship(row));
  }

  static async findById(id) {
    const query = `
      SELECT m.*, 
             mentor.name as mentor_name,
             mentee.name as mentee_name,
             mp.bio as mentor_bio,
             mp.rating as mentor_rating
      FROM mentorships m
      JOIN users mentor ON m.mentor_id = mentor.id
      JOIN users mentee ON m.mentee_id = mentee.id
      LEFT JOIN mentor_profiles mp ON mentor.id = mp.user_id
      WHERE m.id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows.length > 0 ? new Mentorship(result.rows[0]) : null;
  }

  static async create(mentorshipData) {
    const { mentor_id, mentee_id, career_field, description } = mentorshipData;
    const query = `
      INSERT INTO mentorships (mentor_id, mentee_id, career_field, description)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const result = await pool.query(query, [mentor_id, mentee_id, career_field, description]);
    return new Mentorship(result.rows[0]);
  }

  async updateStatus(status, additionalData = {}) {
    const fields = ['status = $2'];
    const values = [this.id, status];
    let paramCount = 3;

    if (status === 'active' && !this.started_at) {
      fields.push(`started_at = CURRENT_TIMESTAMP`);
    }

    if (status === 'completed' || status === 'cancelled') {
      fields.push(`ended_at = CURRENT_TIMESTAMP`);
    }

    Object.keys(additionalData).forEach(key => {
      if (additionalData[key] !== undefined) {
        fields.push(`${key} = $${paramCount}`);
        values.push(additionalData[key]);
        paramCount++;
      }
    });

    fields.push(`updated_at = CURRENT_TIMESTAMP`);

    const query = `
      UPDATE mentorships 
      SET ${fields.join(', ')}
      WHERE id = $1
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return new Mentorship(result.rows[0]);
  }

  async delete() {
    const query = 'DELETE FROM mentorships WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [this.id]);
    return result.rows.length > 0;
  }

  static async getActiveMentorships(userId) {
    const query = `
      SELECT m.*, 
             CASE 
               WHEN m.mentor_id = $1 THEN mentee.name 
               ELSE mentor.name 
             END as partner_name,
             CASE 
               WHEN m.mentor_id = $1 THEN 'mentor' 
               ELSE 'mentee' 
             END as user_role
      FROM mentorships m
      JOIN users mentor ON m.mentor_id = mentor.id
      JOIN users mentee ON m.mentee_id = mentee.id
      WHERE (m.mentor_id = $1 OR m.mentee_id = $1) 
        AND m.status = 'active'
      ORDER BY m.started_at DESC
    `;

    const result = await pool.query(query, [userId]);
    return result.rows.map(row => new Mentorship(row));
  }
}

class MentorProfile {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.bio = data.bio;
    this.expertise_areas = data.expertise_areas;
    this.experience_years = data.experience_years;
    this.max_mentees = data.max_mentees;
    this.current_mentees = data.current_mentees;
    this.is_available = data.is_available;
    this.rating = data.rating;
    this.total_ratings = data.total_ratings;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;

    // Additional fields from joins
    this.user_name = data.user_name;
    this.user_email = data.user_email;
  }

  static async findAll(options = {}) {
    const { career_field = null, page = 1, limit = 20, available_only = true } = options;
    const offset = (page - 1) * limit;

    let whereClause = available_only ? 'mp.is_available = true' : '1=1';
    const params = [limit, offset];
    let paramCount = 3;

    if (career_field) {
      whereClause += ` AND $${paramCount} = ANY(mp.expertise_areas)`;
      params.push(career_field);
      paramCount++;
    }

    const query = `
      SELECT mp.*, 
             u.name as user_name,
             u.email as user_email
      FROM mentor_profiles mp
      JOIN users u ON mp.user_id = u.id
      WHERE ${whereClause}
      ORDER BY mp.rating DESC, mp.total_ratings DESC
      LIMIT $1 OFFSET $2
    `;

    const result = await pool.query(query, params);
    return result.rows.map(row => new MentorProfile(row));
  }

  static async findByUserId(userId) {
    const query = `
      SELECT mp.*, 
             u.name as user_name,
             u.email as user_email
      FROM mentor_profiles mp
      JOIN users u ON mp.user_id = u.id
      WHERE mp.user_id = $1
    `;

    const result = await pool.query(query, [userId]);
    return result.rows.length > 0 ? new MentorProfile(result.rows[0]) : null;
  }

  static async create(profileData) {
    const { user_id, bio, expertise_areas, experience_years, max_mentees } = profileData;
    const query = `
      INSERT INTO mentor_profiles (user_id, bio, expertise_areas, experience_years, max_mentees)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const result = await pool.query(query, [user_id, bio, expertise_areas, experience_years, max_mentees]);
    return new MentorProfile(result.rows[0]);
  }

  async update(updateData) {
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
    values.push(this.user_id);

    const query = `
      UPDATE mentor_profiles 
      SET ${fields.join(', ')}
      WHERE user_id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return new MentorProfile(result.rows[0]);
  }

  async updateRating(newRating) {
    const query = `
      UPDATE mentor_profiles 
      SET rating = (rating * total_ratings + $2) / (total_ratings + 1),
          total_ratings = total_ratings + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [this.user_id, newRating]);
    return new MentorProfile(result.rows[0]);
  }
}

class MentorshipRequest {
  constructor(data) {
    this.id = data.id;
    this.mentee_id = data.mentee_id;
    this.mentor_id = data.mentor_id;
    this.career_field = data.career_field;
    this.message = data.message;
    this.status = data.status;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;

    // Additional fields from joins
    this.mentee_name = data.mentee_name;
    this.mentor_name = data.mentor_name;
  }

  static async findByMentor(mentorId, options = {}) {
    const { status = 'pending', page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    const query = `
      SELECT mr.*, 
             mentee.name as mentee_name
      FROM mentorship_requests mr
      JOIN users mentee ON mr.mentee_id = mentee.id
      WHERE mr.mentor_id = $1 AND mr.status = $2
      ORDER BY mr.created_at DESC
      LIMIT $3 OFFSET $4
    `;

    const result = await pool.query(query, [mentorId, status, limit, offset]);
    return result.rows.map(row => new MentorshipRequest(row));
  }

  static async findByMentee(menteeId, options = {}) {
    const { status, page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    let whereClause = 'mr.mentee_id = $1';
    const params = [menteeId, limit, offset];

    if (status) {
      whereClause += ' AND mr.status = $4';
      params.push(status);
    }

    const query = `
      SELECT mr.*, 
             mentor.name as mentor_name
      FROM mentorship_requests mr
      JOIN users mentor ON mr.mentor_id = mentor.id
      WHERE ${whereClause}
      ORDER BY mr.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, params);
    return result.rows.map(row => new MentorshipRequest(row));
  }

  static async findById(id) {
    const query = `
      SELECT mr.*, 
             mentee.name as mentee_name,
             mentor.name as mentor_name
      FROM mentorship_requests mr
      JOIN users mentee ON mr.mentee_id = mentee.id
      JOIN users mentor ON mr.mentor_id = mentor.id
      WHERE mr.id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows.length > 0 ? new MentorshipRequest(result.rows[0]) : null;
  }

  static async create(requestData) {
    const { mentee_id, mentor_id, career_field, message } = requestData;
    const query = `
      INSERT INTO mentorship_requests (mentee_id, mentor_id, career_field, message)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const result = await pool.query(query, [mentee_id, mentor_id, career_field, message]);
    return new MentorshipRequest(result.rows[0]);
  }

  async updateStatus(status) {
    const query = `
      UPDATE mentorship_requests 
      SET status = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `;
    const result = await pool.query(query, [this.id, status]);
    return new MentorshipRequest(result.rows[0]);
  }
}

module.exports = { Mentorship, MentorProfile, MentorshipRequest };