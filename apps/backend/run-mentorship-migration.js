const fs = require('fs');
const path = require('path');
const { pgPool } = require('./src/config/database');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

async function runMigration() {
    try {
        console.log('🚀 Starting Mentorship migration...');

        // Read the SQL file
        const sqlPath = path.join(__dirname, 'migrations', '011_mentorship_schema.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        // Execute the SQL
        await pgPool.query(sql);

        console.log('✅ Mentorship migration completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('❌ Mentorship migration failed:', error);
        process.exit(1);
    }
}

runMigration();
