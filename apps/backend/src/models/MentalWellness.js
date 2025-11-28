const { pgPool } = require('../config/database');

class MentalWellness {
  constructor(wellnessData) {
    this.id = wellnessData.id;
    this.user_id = wellnessData.user_id;
    this.mood = wellnessData.mood; // 1-10 scale
    this.mood_description = wellnessData.mood_description; // happy, sad, anxious, etc.
    this.journal_entry = wellnessData.journal_entry;
    this.activities = wellnessData.activities; // meditation, exercise, reading, etc.
    this.stress_level = wellnessData.stress_level; // 1-10 scale
    this.sleep_hours = wellnessData.sleep_hours;
    this.water_intake = wellnessData.water_intake; // in liters
    this.exercise_minutes = wellnessData.exercise_minutes;
    this.created_at = wellnessData.created_at;
    this.updated_at = wellnessData.updated_at;
  }

  // Create mental_wellness table if not exists
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS mental_wellness (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          mood INTEGER CHECK (mood >= 1 AND mood <= 10),
          mood_description VARCHAR(50),
          journal_entry TEXT,
          activities TEXT[],
          stress_level INTEGER CHECK (stress_level >= 1 AND stress_level <= 10),
          sleep_hours DECIMAL(3,1),
          water_intake DECIMAL(4,2), -- in liters
          exercise_minutes INTEGER,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better query performance
      CREATE INDEX IF NOT EXISTS idx_mental_wellness_user_id ON mental_wellness(user_id);
      CREATE INDEX IF NOT EXISTS idx_mental_wellness_created_at ON mental_wellness(created_at);
      CREATE INDEX IF NOT EXISTS idx_mental_wellness_mood ON mental_wellness(mood);
      CREATE INDEX IF NOT EXISTS idx_mental_wellness_stress_level ON mental_wellness(stress_level);
    `;

    try {
      await pgPool.query(query);
      console.log('✅ Mental Wellness table created/verified');
    } catch (error) {
      console.error('❌ Error creating mental wellness table:', error);
      throw error;
    }
  }

  // Create a new mental wellness entry
  static async create(wellnessData) {
    const {
      user_id, mood, mood_description, journal_entry, activities, stress_level,
      sleep_hours, water_intake, exercise_minutes
    } = wellnessData;

    const query = `
      INSERT INTO mental_wellness (
        user_id, mood, mood_description, journal_entry, activities, stress_level,
        sleep_hours, water_intake, exercise_minutes
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, [
        user_id, mood, mood_description, journal_entry, activities, stress_level,
        sleep_hours, water_intake, exercise_minutes
      ]);
      return new MentalWellness(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }

  // Find all entries for a user with filters
  static async findByUserId(user_id, filters = {}) {
    let query = 'SELECT * FROM mental_wellness WHERE user_id = $1';
    const values = [user_id];
    let paramCount = 2;

    // Add date filters
    if (filters.start_date) {
      query += ` AND created_at >= $${paramCount}`;
      values.push(filters.start_date);
      paramCount++;
    }

    if (filters.end_date) {
      query += ` AND created_at <= $${paramCount}`;
      values.push(filters.end_date);
      paramCount++;
    }

    query += ' ORDER BY created_at DESC';

    // Add limit for pagination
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
      return result.rows.map(row => new MentalWellness(row));
    } catch (error) {
      throw error;
    }
  }

  // Find entry by ID
  static async findById(id) {
    const query = 'SELECT * FROM mental_wellness WHERE id = $1';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0 ? new MentalWellness(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Find entry by ID and user ID (for security)
  static async findByIdAndUserId(id, user_id) {
    const query = 'SELECT * FROM mental_wellness WHERE id = $1 AND user_id = $2';
    
    try {
      const result = await pgPool.query(query, [id, user_id]);
      return result.rows.length > 0 ? new MentalWellness(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Update entry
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
      UPDATE mental_wellness 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pgPool.query(query, values);
      return result.rows.length > 0 ? new MentalWellness(result.rows[0]) : null;
    } catch (error) {
      throw error;
    }
  }

  // Delete entry
  static async delete(id) {
    const query = 'DELETE FROM mental_wellness WHERE id = $1 RETURNING *';
    
    try {
      const result = await pgPool.query(query, [id]);
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Get mood statistics for a user
  static async getMoodStats(user_id, days = 30) {
    const query = `
      SELECT 
        AVG(mood) as avg_mood,
        AVG(stress_level) as avg_stress,
        AVG(sleep_hours) as avg_sleep,
        COUNT(*) as total_entries
      FROM mental_wellness 
      WHERE user_id = $1 
      AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
    `;
    
    try {
      const result = await pgPool.query(query, [user_id]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  // Get recent mood trends
  static async getMoodTrends(user_id, days = 7) {
    const query = `
      SELECT 
        DATE(created_at) as date,
        AVG(mood) as avg_mood,
        AVG(stress_level) as avg_stress
      FROM mental_wellness 
      WHERE user_id = $1 
      AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `;
    
    try {
      const result = await pgPool.query(query, [user_id]);
      return result.rows;
    } catch (error) {
      throw error;
    }
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      user_id: this.user_id,
      mood: this.mood,
      mood_description: this.mood_description,
      journal_entry: this.journal_entry,
      activities: this.activities,
      stress_level: this.stress_level,
      sleep_hours: this.sleep_hours,
      water_intake: this.water_intake,
      exercise_minutes: this.exercise_minutes,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = MentalWellness;