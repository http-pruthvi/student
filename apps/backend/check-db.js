const { Pool } = require('pg');

// Create a new pool instance
const pool = new Pool({
  connectionString: 'postgresql://postgres:postgres@localhost:5432/career_advisor',
  ssl: false
});

// Function to check if tables exist
async function checkTables() {
  try {
    // Test connection
    const client = await pool.connect();
    console.log('✅ Connected to PostgreSQL database');
    
    // Check if tables exist
    const tables = [
      'forums', 'discussions', 'posts', 'post_interactions', 'discussion_interactions'
    ];
    
    for (const table of tables) {
      const result = await client.query(
        `SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        )`, 
        [table]
      );
      
      if (result.rows[0].exists) {
        console.log(`✅ Table "${table}" exists`);
      } else {
        console.log(`❌ Table "${table}" does not exist`);
      }
    }
    
    client.release();
    await pool.end();
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
  }
}

checkTables();