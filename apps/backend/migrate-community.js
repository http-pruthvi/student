const { Pool } = require('pg');

// Create a new pool instance
const pool = new Pool({
  connectionString: 'postgresql://postgres:postgres@localhost:5432/career_advisor',
  ssl: false
});

// Migration script for community tables
async function migrate() {
  try {
    const client = await pool.connect();
    console.log('✅ Connected to PostgreSQL database');
    
    // Create forums table
    await client.query(`
      CREATE TABLE IF NOT EXISTS forums (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(100) NOT NULL,
        career_field VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Forums table created/verified');
    
    // Create discussions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS discussions (
        id SERIAL PRIMARY KEY,
        forum_id INTEGER NOT NULL REFERENCES forums(id) ON DELETE CASCADE,
        user_id UUID NOT NULL,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        is_pinned BOOLEAN DEFAULT false,
        is_locked BOOLEAN DEFAULT false,
        is_moderated BOOLEAN DEFAULT false,
        view_count INTEGER DEFAULT 0,
        reply_count INTEGER DEFAULT 0,
        last_activity_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Discussions table created/verified');
    
    // Create posts table
    await client.query(`
      CREATE TABLE IF NOT EXISTS posts (
        id SERIAL PRIMARY KEY,
        discussion_id INTEGER NOT NULL REFERENCES discussions(id) ON DELETE CASCADE,
        user_id UUID NOT NULL,
        parent_post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        is_edited BOOLEAN DEFAULT false,
        is_moderated BOOLEAN DEFAULT false,
        edited_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Posts table created/verified');
    
    // Create post_interactions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_interactions (
        id SERIAL PRIMARY KEY,
        user_id UUID NOT NULL,
        post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
        interaction_type VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, post_id, interaction_type)
      )
    `);
    console.log('✅ Post interactions table created/verified');
    
    // Create discussion_interactions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS discussion_interactions (
        id SERIAL PRIMARY KEY,
        user_id UUID NOT NULL,
        discussion_id INTEGER NOT NULL REFERENCES discussions(id) ON DELETE CASCADE,
        interaction_type VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, discussion_id, interaction_type)
      )
    `);
    console.log('✅ Discussion interactions table created/verified');
    
    // Create indexes for better performance
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_discussions_forum_id ON discussions(forum_id);
      CREATE INDEX IF NOT EXISTS idx_discussions_user_id ON discussions(user_id);
      CREATE INDEX IF NOT EXISTS idx_posts_discussion_id ON posts(discussion_id);
      CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
      CREATE INDEX IF NOT EXISTS idx_posts_parent_id ON posts(parent_post_id);
      CREATE INDEX IF NOT EXISTS idx_post_interactions_post_id ON post_interactions(post_id);
      CREATE INDEX IF NOT EXISTS idx_post_interactions_user_id ON post_interactions(user_id);
      CREATE INDEX IF NOT EXISTS idx_discussion_interactions_discussion_id ON discussion_interactions(discussion_id);
      CREATE INDEX IF NOT EXISTS idx_discussion_interactions_user_id ON discussion_interactions(user_id);
    `);
    console.log('✅ Indexes created/verified');
    
    client.release();
    await pool.end();
    console.log('🎉 Migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration error:', error.message);
    if (error.code === '28P01') {
      console.error('🔐 Authentication failed. Please check your PostgreSQL credentials.');
      console.error('   Make sure PostgreSQL is running and the password is correct.');
    }
  }
}

migrate();