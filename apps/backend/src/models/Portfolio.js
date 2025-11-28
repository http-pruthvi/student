const pool = require('../config/database').pgPool || require('../config/database');

class Portfolio {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.title = data.title;
    this.description = data.description;
    this.projects = data.projects || [];
    this.skills = data.skills || [];
    this.certificates = data.certificates || [];
    this.github_username = data.github_username;
    this.linkedin_url = data.linkedin_url;
    this.website_url = data.website_url;
    this.is_public = data.is_public || false;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  static async findByUserId(userId) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const portfolios = await pool.findAll('portfolios', { user_id: userId });
      return portfolios.length > 0 ? new Portfolio(portfolios[0]) : null;
    }

    const query = `
      SELECT * FROM portfolios 
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 1
    `;
    const result = await pool.query(query, [userId]);
    return result.rows.length > 0 ? new Portfolio(result.rows[0]) : null;
  }

  static async findById(id) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const portfolio = await pool.findById('portfolios', id);
      return portfolio ? new Portfolio(portfolio) : null;
    }

    const query = 'SELECT * FROM portfolios WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows.length > 0 ? new Portfolio(result.rows[0]) : null;
  }

  static async create(portfolioData) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const data = {
        ...portfolioData,
        projects: portfolioData.projects || [],
        skills: portfolioData.skills || [],
        certificates: portfolioData.certificates || [],
        is_public: portfolioData.is_public || false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const portfolio = await pool.insert('portfolios', data);
      return new Portfolio(portfolio);
    }

    const { 
      user_id, 
      title, 
      description, 
      projects = [], 
      skills = [], 
      certificates = [], 
      github_username, 
      linkedin_url, 
      website_url, 
      is_public = false 
    } = portfolioData;

    const query = `
      INSERT INTO portfolios (
        user_id, title, description, projects, skills, certificates, 
        github_username, linkedin_url, website_url, is_public
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;
    
    const result = await pool.query(query, [
      user_id, title, description, JSON.stringify(projects), JSON.stringify(skills), 
      JSON.stringify(certificates), github_username, linkedin_url, website_url, is_public
    ]);
    
    return new Portfolio(result.rows[0]);
  }

  async update(updateData) {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const data = {
        ...updateData,
        updated_at: new Date().toISOString()
      };
      const portfolio = await pool.update('portfolios', this.id, data);
      return portfolio ? new Portfolio(portfolio) : null;
    }

    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        // Handle JSON fields
        if (['projects', 'skills', 'certificates'].includes(key)) {
          fields.push(`${key} = $${paramCount}`);
          values.push(JSON.stringify(updateData[key]));
        } else {
          fields.push(`${key} = $${paramCount}`);
          values.push(updateData[key]);
        }
        paramCount++;
      }
    });

    if (fields.length === 0) return this;

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(this.id);

    const query = `
      UPDATE portfolios 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return new Portfolio(result.rows[0]);
  }

  async delete() {
    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const result = await pool.delete('portfolios', this.id);
      return !!result;
    }

    const query = 'DELETE FROM portfolios WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [this.id]);
    return result.rows.length > 0;
  }

  static async getPublicPortfolios(options = {}) {
    const { page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    // Check if we're using mock database
    if (pool.constructor.name === 'MockDatabase') {
      const portfolios = await pool.findAll('portfolios', { is_public: true });
      return portfolios.map(portfolio => new Portfolio(portfolio));
    }

    const query = `
      SELECT * FROM portfolios 
      WHERE is_public = true
      ORDER BY created_at DESC
      LIMIT $1 OFFSET $2
    `;
    
    const result = await pool.query(query, [limit, offset]);
    return result.rows.map(row => new Portfolio(row));
  }
}

module.exports = Portfolio;