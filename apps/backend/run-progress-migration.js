#!/usr/bin/env node

/**
 * Migration runner for the progress tracking schema
 */

require('dotenv').config();
const fs = require('fs').promises;
const path = require('path');
const { Pool } = require('pg');

async function runProgressMigration() {
  console.log('🔄 Running Progress Tracking Schema Migration...\n');

  const pool = new Pool({
    connectionString: process.env.POSTGRES_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  try {
    // Read the migration file
    const migrationPath = path.join(__dirname, 'migrations', '005_progress_tracking_schema.sql');
    const migrationSQL = await fs.readFile(migrationPath, 'utf8');

    console.log('📄 Loaded migration file:', migrationPath);

    // Execute the migration
    await pool.query(migrationSQL);
    console.log('✅ Migration executed successfully!');

    // Verify tables were created
    const tablesResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('progress', 'learning_analytics', 'achievements', 'milestones')
      ORDER BY table_name
    `);

    console.log('\n📊 Created tables:');
    tablesResult.rows.forEach(row => {
      console.log(`  ✅ ${row.table_name}`);
    });

    // Verify views were created
    const viewsResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.views 
      WHERE table_schema = 'public' 
      AND table_name IN ('user_progress_summary', 'user_learning_streaks')
      ORDER BY table_name
    `);

    console.log('\n👁️ Created views:');
    viewsResult.rows.forEach(row => {
      console.log(`  ✅ ${row.table_name}`);
    });

    // Check indexes
    const indexesResult = await pool.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE schemaname = 'public' 
      AND indexname LIKE 'idx_progress%' 
      OR indexname LIKE 'idx_learning_analytics%'
      OR indexname LIKE 'idx_achievements%'
      OR indexname LIKE 'idx_milestones%'
      ORDER BY indexname
    `);

    console.log('\n📇 Created indexes:');
    indexesResult.rows.forEach(row => {
      console.log(`  ✅ ${row.indexname}`);
    });

    console.log('\n🎉 Progress Tracking Schema migration completed successfully!');
    console.log('\n📋 Available features:');
    console.log('  📊 Progress tracking for courses and modules');
    console.log('  📈 Learning analytics and insights');
    console.log('  🏆 Achievement system with badges');
    console.log('  🎯 Milestone tracking and goals');
    console.log('  🔥 Learning streak calculation');
    console.log('  📋 Progress summaries and reports');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    
    // Check if it's a "relation already exists" error (which is okay)
    if (error.message.includes('already exists')) {
      console.log('ℹ️  Tables already exist, migration skipped.');
    } else {
      console.error(error.stack);
      process.exit(1);
    }
  } finally {
    await pool.end();
  }
}

// Run the migration
if (require.main === module) {
  runProgressMigration();
}

module.exports = runProgressMigration;