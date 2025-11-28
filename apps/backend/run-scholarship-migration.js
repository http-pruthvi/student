const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Direct database connection for migration
const pgPool = new Pool({
  connectionString: process.env.POSTGRES_URL || 'postgresql://postgres:postgres@localhost:5432/career_advisor',
  ssl: false
});

async function runScholarshipMigration() {
  console.log('🎓 Running scholarship SQL migration...');

  try {
    // Read the SQL migration file
    const migrationPath = path.join(__dirname, 'migrations', '008_scholarships_schema.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Execute the migration
    await pgPool.query(migrationSQL);
    console.log('✅ Scholarship migration completed successfully');

    // Verify tables were created
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'scholarships'
      ORDER BY table_name;
    `;

    const result = await pgPool.query(tablesQuery);
    if (result.rows.length > 0) {
      console.log('✅ Created table:', result.rows[0].table_name);
    } else {
      console.log('⚠️  Scholarship table may not have been created');
    }

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
  } finally {
    await pgPool.end();
  }
}

runScholarshipMigration();