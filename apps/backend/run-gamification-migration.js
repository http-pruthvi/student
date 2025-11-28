const { pgPool } = require('./src/config/database');
const fs = require('fs');
const path = require('path');

async function runGamificationMigration() {
  try {
    console.log('🎮 Running gamification migration...');
    
    // Read the migration file
    const migrationPath = path.join(__dirname, 'migrations', '006_gamification_schema.sql');
    const migration = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await pgPool.query(migration);
    console.log('✅ Gamification migration completed successfully');
    
    // Verify tables were created
    const tableCheck = await pgPool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('badge_definitions', 'user_badges', 'user_points', 'leaderboard_entries', 'achievement_conditions', 'achievement_notifications')
      ORDER BY table_name
    `);
    
    console.log('📊 Created tables:', tableCheck.rows.map(row => row.table_name));
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    if (error.message.includes('already exists')) {
      console.log('ℹ️  Tables may already exist. This is normal if migration was run before.');
    }
  } finally {
    await pgPool.end();
  }
}

runGamificationMigration();