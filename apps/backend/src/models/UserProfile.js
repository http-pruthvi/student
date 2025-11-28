const { pgPool } = require('../config/database');

class UserProfile {
  constructor(profileData) {
    this.id = profileData.id;
    this.userId = profileData.user_id;
    this.subjects = profileData.subjects || [];
    this.interests = profileData.interests || [];
    this.careerAspirations = profileData.career_aspirations || [];
    this.academicPerformance = profileData.academic_performance || {};
    this.createdAt = profileData.created_at;
    this.updatedAt = profileData.updated_at;
  }

  // Create user_profiles table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS user_profiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        subjects JSONB DEFAULT '[]'::jsonb,
        interests JSONB DEFAULT '[]'::jsonb,
        career_aspirations JSONB DEFAULT '[]'::jsonb,
        academic_performance JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id)
      );
      
      CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_profiles_subjects ON user_profiles USING GIN(subjects);
      CREATE INDEX IF NOT EXISTS idx_user_profiles_interests ON user_profiles USING GIN(interests);
      CREATE INDEX IF NOT EXISTS idx_user_profiles_career_aspirations ON user_profiles USING GIN(career_aspirations);
    `;
    
    try {
      await pgPool.query(query);
      console.log('✅ User profiles table created/verified');
    } catch (error) {
      console.error('❌ Error creating user_profiles table:', error);
      throw error;
    }
  }

  // Create new user profile
  static async create(userId, profileData = {}) {
    const { subjects = [], interests = [], careerAspirations = [], academicPerformance = {} } = profileData;

    const query = `
      INSERT INTO user_profiles (user_id, subjects, interests, career_aspirations, academic_performance)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        userId,
        JSON.stringify(subjects),
        JSON.stringify(interests),
        JSON.stringify(careerAspirations),
        JSON.stringify(academicPerformance)
      ]);

      return new UserProfile(result.rows[0]);
    } catch (error) {
      if (error.code === '23505') { // Unique violation
        throw new Error('Profile already exists for this user');
      }
      throw error;
    }
  }

  // Find profile by user ID
  static async findByUserId(userId) {
    const query = 'SELECT * FROM user_profiles WHERE user_id = $1';
    
    try {
      const result = await pgPool.query(query, [userId]);
      return result.rows.length > 0 ? new UserProfile(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update profile
  async update(updateData) {
    const allowedFields = ['subjects', 'interests', 'career_aspirations', 'academic_performance'];
    const updates = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updateData)) {
      const dbField = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      if (allowedFields.includes(dbField)) {
        updates.push(`${dbField} = $${paramCount}`);
        values.push(JSON.stringify(value));
        paramCount++;
      }
    }

    if (updates.length === 0) {
      return this;
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(this.userId);

    const query = `
      UPDATE user_profiles 
      SET ${updates.join(', ')}
      WHERE user_id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return new UserProfile(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Delete profile
  async delete() {
    const query = 'DELETE FROM user_profiles WHERE user_id = $1';
    
    try {
      await pgPool.query(query, [this.userId]);
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      subjects: this.subjects,
      interests: this.interests,
      careerAspirations: this.careerAspirations,
      academicPerformance: this.academicPerformance,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = UserProfile;