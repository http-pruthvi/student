#!/usr/bin/env node

/**
 * Simple migration runner for the content management schema
 */

require('dotenv').config();
const fs = require('fs').promises;
const path = require('path');
const { Pool } = require('pg');

async function runMigration() {
  console.log('🔄 Running Content Management Schema Migration...\n');

  const pool = new Pool({
    connectionString: process.env.POSTGRES_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  try {
    // Read the migration file
    const migrationPath = path.join(__dirname, 'migrations', '004_content_management_schema.sql');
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
      AND table_name IN ('courses', 'course_modules', 'categories', 'tags', 'course_tags', 'course_files')
      ORDER BY table_name
    `);

    console.log('\n📊 Created tables:');
    tablesResult.rows.forEach(row => {
      console.log(`  ✅ ${row.table_name}`);
    });

    // Check if default data was inserted
    const categoriesResult = await pool.query('SELECT COUNT(*) as count FROM categories');
    const tagsResult = await pool.query('SELECT COUNT(*) as count FROM tags');

    console.log('\n📈 Default data:');
    console.log(`  📁 Categories: ${categoriesResult.rows[0].count}`);
    console.log(`  🏷️  Tags: ${tagsResult.rows[0].count}`);

    console.log('\n🎉 Content Management Schema migration completed successfully!');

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
  runMigration();
}

module.exports = runMigration;