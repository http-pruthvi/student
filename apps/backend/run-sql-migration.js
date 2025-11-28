const { pgPool } = require('./src/config/database');
const fs = require('fs');
const path = require('path');

async function runGamificationMigration() {
  console.log('🎮 Running gamification SQL migration...');

  try {
    // Read the SQL migration file
    const migrationPath = path.join(__dirname, 'migrations', '006_gamification_schema.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Execute the migration
    await pgPool.query(migrationSQL);
    console.log('✅ Gamification migration completed successfully');

    // Verify tables were created
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('badge_definitions', 'user_badges', 'user_points', 'leaderboard_entries', 'achievement_notifications')
      ORDER BY table_name;
    `;

    const result = await pgPool.query(tablesQuery);
    console.log('✅ Created tables:', result.rows.map(row => row.table_name));

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
  } finally {
    await pgPool.end();
  }
}

runGamificationMigration();