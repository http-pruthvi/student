const { pgPool } = require('../config/database');

class Scholarship {
  constructor(scholarshipData) {
    this.id = scholarshipData.id;
    this.name = scholarshipData.name;
    this.description = scholarshipData.description;
    this.amount = scholarshipData.amount;
    this.state = scholarshipData.state;
    this.category = scholarshipData.category;
    this.income_limit = scholarshipData.income_limit;
    this.branch = scholarshipData.branch;
    this.type = scholarshipData.type;
    this.eligibility = scholarshipData.eligibility;
    this.documents_required = scholarshipData.documents_required;
    this.application_link = scholarshipData.application_link;
    this.deadline = scholarshipData.deadline;
    this.posted_date = scholarshipData.posted_date;
    this.is_active = scholarshipData.is_active;
    this.tags = scholarshipData.tags;
    this.created_at = scholarshipData.created_at;
    this.updated_at = scholarshipData.updated_at;
  }

  // Create scholarships table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS scholarships (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          description TEXT NOT NULL,
          amount VARCHAR(100) NOT NULL,
          state VARCHAR(100) NOT NULL,
          category VARCHAR(100) NOT NULL,
          income_limit INTEGER,
          branch TEXT[] NOT NULL,
          type VARCHAR(50) NOT NULL,
          eligibility TEXT NOT NULL,
          documents_required TEXT[] NOT NULL,
          application_link TEXT NOT NULL,
          deadline TIMESTAMP NOT NULL,
          posted_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          is_active BOOLEAN DEFAULT true,
          tags TEXT[],
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better query performance
      CREATE INDEX IF NOT EXISTS idx_scholarships_state ON scholarships(state);
      CREATE INDEX IF NOT EXISTS idx_scholarships_category ON scholarships(category);
      CREATE INDEX IF NOT EXISTS idx_scholarships_branch ON scholarships USING GIN(branch);
      CREATE INDEX IF NOT EXISTS idx_scholarships_type ON scholarships(type);
      CREATE INDEX IF NOT EXISTS idx_scholarships_deadline ON scholarships(deadline);
      CREATE INDEX IF NOT EXISTS idx_scholarships_active ON scholarships(is_active);
    `;

    try {
      await pgPool.query(query);
      console.log('✅ Scholarships table created/verified');
    } catch (error) {
      console.error('❌ Error creating scholarships table:', error);
      throw error;
    }
  }

  // Create a new scholarship
  static async create(scholarshipData) {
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

      return new Scholarship(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Find all scholarships with filters
  static async find(filters = {}) {
    let query = 'SELECT * FROM scholarships WHERE is_active = true';
    const values = [];
    let paramCount = 1;

    if (filters.search) {
      query += ` AND (name ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      values.push(`%${filters.search}%`);
      paramCount++;
    }

    if (filters.state) {
      query += ` AND state = $${paramCount}`;
      values.push(filters.state);
      paramCount++;
    }

    if (filters.category) {
      query += ` AND category = $${paramCount}`;
      values.push(filters.category);
      paramCount++;
    }

    if (filters.branch) {
      query += ` AND $${paramCount} = ANY(branch)`;
      values.push(filters.branch);
      paramCount++;
    }

    if (filters.type) {
      query += ` AND type = $${paramCount}`;
      values.push(filters.type);
      paramCount++;
    }

    query += ' ORDER BY deadline ASC';

    if (filters.limit) {
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
      paramCount++;
    }

    try {
      const result = await pgPool.query(query, values);
      return result.rows.map(row => new Scholarship(row));
    } catch (error) {
      throw error;
    }
  }

  // Find scholarship by ID
  static async findById(id) {
    const query = 'SELECT * FROM scholarships WHERE id = $1 AND is_active = true';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new Scholarship(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update scholarship
  static async update(id, updateData) {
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
      return result.rows.length > 0 ? new Scholarship(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Delete scholarship (soft delete)
  static async delete(id) {
    const query = 'UPDATE scholarships SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Convert to JSON (exclude sensitive data)
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      amount: this.amount,
      state: this.state,
      category: this.category,
      income_limit: this.income_limit,
      branch: this.branch,
      type: this.type,
      eligibility: this.eligibility,
      documents_required: this.documents_required,
      application_link: this.application_link,
      deadline: this.deadline,
      posted_date: this.posted_date,
      is_active: this.is_active,
      tags: this.tags,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = Scholarship;