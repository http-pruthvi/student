const { pgPool } = require('../config/database');

class ScholarshipService {
  // Get all scholarships with filtering and search
  static async getScholarships(filters = {}) {
    const {
      search,
      state,
      category,
      branch,
      type,
      page = 1,
      limit = 10
    } = filters;

    let query = `
      SELECT *, 
             (SELECT COUNT(*) FROM scholarships WHERE is_active = true`;
    let countQuery = 'SELECT COUNT(*) FROM scholarships WHERE is_active = true';
    let queryParams = [];
    let paramCount = 1;

    // Add search condition
    if (search) {
      query += ` AND (name ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      countQuery += ` AND (name ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
      paramCount++;
    }

    // Add state filter
    if (state) {
      query += ` AND state = $${paramCount}`;
      countQuery += ` AND state = $${paramCount}`;
      queryParams.push(state);
      paramCount++;
    }

    // Add category filter
    if (category) {
      query += ` AND category = $${paramCount}`;
      countQuery += ` AND category = $${paramCount}`;
      queryParams.push(category);
      paramCount++;
    }

    // Add branch filter
    if (branch) {
      query += ` AND $${paramCount} = ANY(branch)`;
      countQuery += ` AND $${paramCount} = ANY(branch)`;
      queryParams.push(branch);
      paramCount++;
    }

    // Add type filter
    if (type) {
      query += ` AND type = $${paramCount}`;
      countQuery += ` AND type = $${paramCount}`;
      queryParams.push(type);
      paramCount++;
    }

    query += `) as total_count FROM scholarships WHERE is_active = true`;
    countQuery += `)`;

    // Add search condition again for main query
    paramCount = 1;
    if (search) {
      query += ` AND (name ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      paramCount++;
    }

    // Add state filter again
    if (state) {
      query += ` AND state = $${paramCount}`;
      paramCount++;
    }

    // Add category filter again
    if (category) {
      query += ` AND category = $${paramCount}`;
      paramCount++;
    }

    // Add branch filter again
    if (branch) {
      query += ` AND $${paramCount} = ANY(branch)`;
      paramCount++;
    }

    // Add type filter again
    if (type) {
      query += ` AND type = $${paramCount}`;
      paramCount++;
    }

    // Add ordering and pagination
    query += ` ORDER BY deadline ASC`;
    query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    queryParams.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    try {
      const result = await pgPool.query(query, queryParams);
      const countResult = await pgPool.query(countQuery, queryParams.slice(0, paramCount - 2));
      
      const total = parseInt(countResult.rows[0].count);
      
      return {
        scholarships: result.rows.map(row => ({
          ...row,
          branch: row.branch || [],
          documents_required: row.documents_required || [],
          tags: row.tags || []
        })),
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalScholarships: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      };
    } catch (error) {
      throw new Error(`Error fetching scholarships: ${error.message}`);
    }
  }

  // Get scholarship by ID
  static async getScholarshipById(id) {
    const query = 'SELECT * FROM scholarships WHERE id = $1 AND is_active = true';
    
    try {
      const result = await pgPool.query(query, [id]);
      if (result.rows.length === 0) {
        return null;
      }
      
      const scholarship = result.rows[0];
      return {
        ...scholarship,
        branch: scholarship.branch || [],
        documents_required: scholarship.documents_required || [],
        tags: scholarship.tags || []
      };
    } catch (error) {
      throw new Error(`Error fetching scholarship: ${error.message}`);
    }
  }

  // Create a new scholarship
  static async createScholarship(scholarshipData) {
    const {
      name,
      description,
      amount,
      state,
      category,
      income_limit,
      branch,
      type,
      eligibility,
      documents_required,
      application_link,
      deadline,
      tags
    } = scholarshipData;

    const query = `
      INSERT INTO scholarships (
        name, description, amount, state, category, income_limit, branch, 
        type, eligibility, documents_required, application_link, deadline, tags
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        name,
        description,
        amount,
        state,
        category,
        income_limit,
        branch || [],
        type,
        eligibility,
        documents_required || [],
        application_link,
        deadline,
        tags || []
      ]);

      const scholarship = result.rows[0];
      return {
        ...scholarship,
        branch: scholarship.branch || [],
        documents_required: scholarship.documents_required || [],
        tags: scholarship.tags || []
      };
    } catch (error) {
      throw new Error(`Error creating scholarship: ${error.message}`);
    }
  }

  // Update a scholarship
  static async updateScholarship(id, updateData) {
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
      UPDATE scholarships 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      if (result.rows.length === 0) {
        return null;
      }

      const scholarship = result.rows[0];
      return {
        ...scholarship,
        branch: scholarship.branch || [],
        documents_required: scholarship.documents_required || [],
        tags: scholarship.tags || []
      };
    } catch (error) {
      throw new Error(`Error updating scholarship: ${error.message}`);
    }
  }

  // Delete a scholarship
  static async deleteScholarship(id) {
    const query = 'DELETE FROM scholarships WHERE id = $1 RETURNING *';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0;
    } catch (error) {
      throw new Error(`Error deleting scholarship: ${error.message}`);
    }
  }

  // Bookmark a scholarship for a user
  static async bookmarkScholarship(userId, scholarshipId) {
    // First check if scholarship exists and is active
    const scholarshipExists = await this.getScholarshipById(scholarshipId);
    if (!scholarshipExists) {
      throw new Error('Scholarship not found');
    }

    // Get current bookmarks
    const userQuery = 'SELECT bookmarked_scholarships FROM users WHERE id = $1';
    const userResult = await pgPool.query(userQuery, [userId]);
    
    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    let bookmarks = userResult.rows[0].bookmarked_scholarships || [];
    
    // Check if already bookmarked
    const isBookmarked = bookmarks.includes(scholarshipId);
    
    if (isBookmarked) {
      // Remove bookmark
      bookmarks = bookmarks.filter(id => id !== scholarshipId);
    } else {
      // Add bookmark
      bookmarks.push(scholarshipId);
    }

    // Update user bookmarks
    const updateQuery = 'UPDATE users SET bookmarked_scholarships = $1 WHERE id = $2 RETURNING bookmarked_scholarships';
    const updateResult = await pgPool.query(updateQuery, [bookmarks, userId]);
    
    return {
      bookmarked: !isBookmarked,
      bookmarks: updateResult.rows[0].bookmarked_scholarships
    };
  }

  // Get user's bookmarked scholarships
  static async getBookmarkedScholarships(userId) {
    const query = `
      SELECT s.* 
      FROM scholarships s
      JOIN users u ON u.bookmarked_scholarships @> ARRAY[s.id]::uuid[]
      WHERE u.id = $1 AND s.is_active = true
      ORDER BY s.deadline ASC
    `;
    
    try {
      const result = await pgPool.query(query, [userId]);
      return result.rows.map(row => ({
        ...row,
        branch: row.branch || [],
        documents_required: row.documents_required || [],
        tags: row.tags || []
      }));
    } catch (error) {
      throw new Error(`Error fetching bookmarks: ${error.message}`);
    }
  }

  // Set reminder for a scholarship
  static async setScholarshipReminder(userId, scholarshipId, reminderDate) {
    // First check if scholarship exists and is active
    const scholarshipExists = await this.getScholarshipById(scholarshipId);
    if (!scholarshipExists) {
      throw new Error('Scholarship not found');
    }

    // Get current reminders
    const userQuery = 'SELECT scholarship_reminders FROM users WHERE id = $1';
    const userResult = await pgPool.query(userQuery, [userId]);
    
    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    let reminders = userResult.rows[0].scholarship_reminders || [];
    
    // Check if reminder already exists
    const existingReminderIndex = reminders.findIndex(r => r.scholarshipId === scholarshipId);
    
    if (existingReminderIndex > -1) {
      // Update existing reminder
      reminders[existingReminderIndex].reminderDate = reminderDate;
    } else {
      // Add new reminder
      reminders.push({
        scholarshipId,
        reminderDate
      });
    }

    // Update user reminders
    const updateQuery = 'UPDATE users SET scholarship_reminders = $1 WHERE id = $2 RETURNING scholarship_reminders';
    const updateResult = await pgPool.query(updateQuery, [JSON.stringify(reminders), userId]);
    
    return updateResult.rows[0].scholarship_reminders;
  }
}

module.exports = ScholarshipService;