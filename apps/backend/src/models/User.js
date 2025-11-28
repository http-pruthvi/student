const { pgPool } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

class User {
  constructor(userData) {
    this.id = userData.id;
    this.email = userData.email;
    this.name = userData.name;
    this.age = userData.age;
    this.preferredLanguage = userData.preferred_language || 'en';
    this.academicLevel = userData.academic_level;
    this.passwordHash = userData.password_hash;
    this.isVerified = userData.is_verified || false;
    this.oauthProvider = userData.oauth_provider;
    this.oauthId = userData.oauth_id;
    this.createdAt = userData.created_at;
    this.updatedAt = userData.updated_at;
  }

  // Create user table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        age INTEGER,
        preferred_language VARCHAR(10) DEFAULT 'en',
        academic_level VARCHAR(100),
        password_hash VARCHAR(255),
        is_verified BOOLEAN DEFAULT false,
        oauth_provider VARCHAR(50),
        oauth_id VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(oauth_provider, oauth_id)
      );
      
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_oauth ON users(oauth_provider, oauth_id);
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ Users table created/verified');
    } catch (error) {
      console.error('❌ Error creating users table:', error);
      throw error;
    }
  }

  // Hash password
  static async hashPassword(password) {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  }

  // Verify password
  async verifyPassword(password) {
    if (!this.passwordHash) {
      return false;
    }
    return await bcrypt.compare(password, this.passwordHash);
  }

  // Generate JWT token
  generateToken() {
    const payload = {
      id: this.id,
      email: this.email,
      name: this.name,
      preferredLanguage: this.preferredLanguage
    };

    return jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '24h',
      issuer: 'career-education-advisor',
      audience: 'cea-users'
    });
  }

  // Generate refresh token
  generateRefreshToken() {
    const payload = {
      id: this.id,
      type: 'refresh'
    };

    return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
      issuer: 'career-education-advisor',
      audience: 'cea-users'
    });
  }

  // Create new user
  static async create(userData) {
    const { email, name, password, age, preferredLanguage, academicLevel } = userData;
    
    // Hash password if provided
    let passwordHash = null;
    if (password) {
      passwordHash = await User.hashPassword(password);
    }

    const query = `
      INSERT INTO users (email, name, password_hash, age, preferred_language, academic_level)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        email.toLowerCase(),
        name,
        passwordHash,
        age,
        preferredLanguage || 'en',
        academicLevel
      ]);

      return new User(result.rows[0]);
    } catch (error) {
      if (error.code === '23505') { // Unique violation
        throw new Error('User with this email already exists');
      }
      throw error;
    }
  }

  // Create user with OAuth
  static async createWithOAuth(oauthData) {
    const { email, name, provider, providerId, age, preferredLanguage } = oauthData;

    const query = `
      INSERT INTO users (email, name, oauth_provider, oauth_id, age, preferred_language, is_verified)
      VALUES ($1, $2, $3, $4, $5, $6, true)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        email.toLowerCase(),
        name,
        provider,
        providerId,
        age,
        preferredLanguage || 'en'
      ]);

      return new User(result.rows[0]);
    } catch (error) {
      if (error.code === '23505') { // Unique violation
        throw new Error('User with this email or OAuth account already exists');
      }
      throw error;
    }
  }

  // Find user by email
  static async findByEmail(email) {
    const query = 'SELECT * FROM users WHERE email = $1';
    
    try {
      const result = await pgPool.query(query, [email.toLowerCase()]);
      return result.rows.length > 0 ? new User(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Find user by ID
  static async findById(id) {
    const query = 'SELECT * FROM users WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new User(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Find user by OAuth
  static async findByOAuth(provider, providerId) {
    const query = 'SELECT * FROM users WHERE oauth_provider = $1 AND oauth_id = $2';
    
    try {
      const result = await pgPool.query(query, [provider, providerId]);
      return result.rows.length > 0 ? new User(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update user
  async update(updateData) {
    const allowedFields = ['name', 'age', 'preferred_language', 'academic_level', 'is_verified'];
    const updates = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updateData)) {
      const dbField = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      if (allowedFields.includes(dbField)) {
        updates.push(`${dbField} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (updates.length === 0) {
      return this;
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(this.id);

    const query = `
      UPDATE users 
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return new User(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Update password
  async updatePassword(newPassword) {
    const passwordHash = await User.hashPassword(newPassword);
    
    const query = `
      UPDATE users 
      SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [passwordHash, this.id]);
      return new User(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Delete user
  async delete() {
    const query = 'DELETE FROM users WHERE id = $1';
    
    try {
      await pgPool.query(query, [this.id]);
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Convert to JSON (exclude sensitive data)
  toJSON() {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      age: this.age,
      preferredLanguage: this.preferredLanguage,
      academicLevel: this.academicLevel,
      isVerified: this.isVerified,
      oauthProvider: this.oauthProvider,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = User;