const { pgPool } = require('../config/database');

class Opportunity {
  constructor(opportunityData) {
    this.id = opportunityData.id;
    this.title = opportunityData.title;
    this.description = opportunityData.description;
    this.type = opportunityData.type; // internship, hackathon, competition, scholarship, event
    this.category = opportunityData.category; // tech, business, design, etc.
    this.organization = opportunityData.organization;
    this.location = opportunityData.location;
    this.is_remote = opportunityData.is_remote;
    this.start_date = opportunityData.start_date;
    this.end_date = opportunityData.end_date;
    this.application_deadline = opportunityData.application_deadline;
    this.eligibility_criteria = opportunityData.eligibility_criteria;
    this.benefits = opportunityData.benefits;
    this.compensation = opportunityData.compensation;
    this.website = opportunityData.website;
    this.application_link = opportunityData.application_link;
    this.is_featured = opportunityData.is_featured;
    this.status = opportunityData.status; // active, expired, upcoming
    this.created_at = opportunityData.created_at;
    this.updated_at = opportunityData.updated_at;
  }

  // Create opportunities table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS opportunities (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          title VARCHAR(255) NOT NULL,
          description TEXT,
          type VARCHAR(50) NOT NULL CHECK (type IN ('internship', 'hackathon', 'competition', 'scholarship', 'event')),
          category VARCHAR(100),
          organization VARCHAR(255),
          location VARCHAR(255),
          is_remote BOOLEAN DEFAULT false,
          start_date DATE,
          end_date DATE,
          application_deadline DATE,
          eligibility_criteria TEXT,
          benefits TEXT,
          compensation VARCHAR(100),
          website TEXT,
          application_link TEXT,
          is_featured BOOLEAN DEFAULT false,
          status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'upcoming')),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better query performance
      CREATE INDEX IF NOT EXISTS idx_opportunities_type ON opportunities(type);
      CREATE INDEX IF NOT EXISTS idx_opportunities_category ON opportunities(category);
      CREATE INDEX IF NOT EXISTS idx_opportunities_status ON opportunities(status);
      CREATE INDEX IF NOT EXISTS idx_opportunities_featured ON opportunities(is_featured);
      CREATE INDEX IF NOT EXISTS idx_opportunities_deadline ON opportunities(application_deadline);
      CREATE INDEX IF NOT EXISTS idx_opportunities_dates ON opportunities(start_date, end_date);
    `;

    try {
      await pgPool.query(query);
      console.log('✅ Opportunities table created/verified');
    } catch (error) {
      console.error('❌ Error creating opportunities table:', error);
      throw error;
    }
  }

  // Create a new opportunity
  static async create(opportunityData) {
    const {
      title, description, type, category, organization, location, is_remote,
      start_date, end_date, application_deadline, eligibility_criteria,
      benefits, compensation, website, application_link, is_featured, status
    } = opportunityData;

    const query = `
      INSERT INTO opportunities (
        title, description, type, category, organization, location, is_remote,
        start_date, end_date, application_deadline, eligibility_criteria,
        benefits, compensation, website, application_link, is_featured, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        title, description, type, category, organization, location, is_remote,
        start_date, end_date, application_deadline, eligibility_criteria,
        benefits, compensation, website, application_link, is_featured, status
      ]);
      return new Opportunity(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Find all opportunities with filters
  static async findAll(filters = {}) {
    let query = 'SELECT * FROM opportunities WHERE 1=1';
    const values = [];
    let paramCount = 1;

    // Add filters
    if (filters.type) {
      query += ` AND type = $${paramCount}`;
      values.push(filters.type);
      paramCount++;
    }

    if (filters.category) {
      query += ` AND category = $${paramCount}`;
      values.push(filters.category);
      paramCount++;
    }

    if (filters.status) {
      query += ` AND status = $${paramCount}`;
      values.push(filters.status);
      paramCount++;
    }

    if (filters.is_featured) {
      query += ` AND is_featured = $${paramCount}`;
      values.push(filters.is_featured);
      paramCount++;
    }

    if (filters.search) {
      query += ` AND (title ILIKE $${paramCount} OR description ILIKE $${paramCount} OR organization ILIKE $${paramCount})`;
      values.push(`%${filters.search}%`);
      paramCount++;
    }

    // Add date filters
    if (filters.upcoming_only) {
      query += ` AND (start_date >= CURRENT_DATE OR application_deadline >= CURRENT_DATE)`;
    }

    query += ' ORDER BY created_at DESC';

    // Add limit and offset for pagination
    if (filters.limit) {
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
      paramCount++;
    }

    if (filters.offset) {
      query += ` OFFSET $${paramCount}`;
      values.push(filters.offset);
    }

    try {
      const result = await pgPool.query(query, values);
      return result.rows.map(row => new Opportunity(row));
    } catch (error) {
      throw error;
    }
  }

  // Find opportunity by ID
  static async findById(id) {
    const query = 'SELECT * FROM opportunities WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new Opportunity(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update opportunity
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
      UPDATE opportunities 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return result.rows.length > 0 ? new Opportunity(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Delete opportunity
  static async delete(id) {
    const query = 'DELETE FROM opportunities WHERE id = $1 RETURNING *';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Get featured opportunities
  static async getFeatured(limit = 5) {
    const query = 'SELECT * FROM opportunities WHERE is_featured = true AND status = $1 ORDER BY created_at DESC LIMIT $2';
    
    try {
      const result = await pgPool.query(query, ['active', limit]);
      return result.rows.map(row => new Opportunity(row));
    } catch (error) {
      throw error;
    }
  }

  // Get upcoming opportunities
  static async getUpcoming(limit = 10) {
    const query = `
      SELECT * FROM opportunities 
      WHERE (start_date >= CURRENT_DATE OR application_deadline >= CURRENT_DATE) 
      AND status = $1 
      ORDER BY application_deadline ASC 
      LIMIT $2
    `;
    
    try {
      const result = await pgPool.query(query, ['active', limit]);
      return result.rows.map(row => new Opportunity(row));
    } catch (error) {
      throw error;
    }
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      type: this.type,
      category: this.category,
      organization: this.organization,
      location: this.location,
      is_remote: this.is_remote,
      start_date: this.start_date,
      end_date: this.end_date,
      application_deadline: this.application_deadline,
      eligibility_criteria: this.eligibility_criteria,
      benefits: this.benefits,
      compensation: this.compensation,
      website: this.website,
      application_link: this.application_link,
      is_featured: this.is_featured,
      status: this.status,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = Opportunity;