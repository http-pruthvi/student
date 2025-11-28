#!/usr/bin/env node

// Setup verification script
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Career Education Advisor setup...\n');

const checks = [];

// Check if required files exist
const requiredFiles = [
    '.env',
    'package.json',
    'docker-compose.yml',
    'apps/frontend/package.json',
    'apps/backend/package.json',
    'packages/shared/package.json',
    'scripts/init-postgres.sql',
    'scripts/init-mongo.js'
];

console.log('📁 Checking required files...');
requiredFiles.forEach(file => {
    if (fs.existsSync(file)) {
        console.log(`   ✅ ${file}`);
        checks.push({ name: file, status: 'pass' });
    } else {
        console.log(`   ❌ ${file} - MISSING`);
        checks.push({ name: file, status: 'fail' });
    }
});

// Check if directories exist
const requiredDirs = [
    'apps/frontend/src',
    'apps/backend/src',
    'packages/shared/src',
    'logs',
    'uploads'
];

console.log('\n📂 Checking required directories...');
requiredDirs.forEach(dir => {
    if (fs.existsSync(dir)) {
        console.log(`   ✅ ${dir}`);
        checks.push({ name: dir, status: 'pass' });
    } else {
        console.log(`   ❌ ${dir} - MISSING`);
        checks.push({ name: dir, status: 'fail' });
    }
});

// Check Node.js version
console.log('\n🟢 Checking Node.js version...');
try {
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
    if (majorVersion >= 18) {
        console.log(`   ✅ Node.js ${nodeVersion} (>= 18.0.0)`);
        checks.push({ name: 'Node.js version', status: 'pass' });
    } else {
        console.log(`   ❌ Node.js ${nodeVersion} (< 18.0.0)`);
        checks.push({ name: 'Node.js version', status: 'fail' });
    }
} catch (error) {
    console.log(`   ❌ Node.js version check failed`);
    checks.push({ name: 'Node.js version', status: 'fail' });
}

// Check npm version
console.log('\n📦 Checking npm version...');
try {
    const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim();
    const majorVersion = parseInt(npmVersion.split('.')[0]);
    if (majorVersion >= 9) {
        console.log(`   ✅ npm ${npmVersion} (>= 9.0.0)`);
        checks.push({ name: 'npm version', status: 'pass' });
    } else {
        console.log(`   ❌ npm ${npmVersion} (< 9.0.0)`);
        checks.push({ name: 'npm version', status: 'fail' });
    }
} catch (error) {
    console.log(`   ❌ npm version check failed`);
    checks.push({ name: 'npm version', status: 'fail' });
}

// Check Docker
console.log('\n🐳 Checking Docker...');
try {
    const dockerVersion = execSync('docker --version', { encoding: 'utf8' }).trim();
    console.log(`   ✅ ${dockerVersion}`);
    checks.push({ name: 'Docker', status: 'pass' });
} catch (error) {
    console.log(`   ❌ Docker not available`);
    checks.push({ name: 'Docker', status: 'fail' });
}

// Check Docker Compose
console.log('\n🐙 Checking Docker Compose...');
try {
    const composeVersion = execSync('docker-compose --version', { encoding: 'utf8' }).trim();
    console.log(`   ✅ ${composeVersion}`);
    checks.push({ name: 'Docker Compose', status: 'pass' });
} catch (error) {
    console.log(`   ❌ Docker Compose not available`);
    checks.push({ name: 'Docker Compose', status: 'fail' });
}

// Check dependencies
console.log('\n📚 Checking dependencies...');
try {
    execSync('npm ls --depth=0', { stdio: 'pipe' });
    console.log(`   ✅ Dependencies installed`);
    checks.push({ name: 'Dependencies', status: 'pass' });
} catch (error) {
    console.log(`   ❌ Dependencies missing or broken`);
    checks.push({ name: 'Dependencies', status: 'fail' });
}

// Check frontend build
console.log('\n🎨 Testing frontend build...');
try {
    execSync('npm run build --workspace=@cea/frontend', { stdio: 'pipe' });
    console.log(`   ✅ Frontend builds successfully`);
    checks.push({ name: 'Frontend build', status: 'pass' });
} catch (error) {
    console.log(`   ❌ Frontend build failed`);
    checks.push({ name: 'Frontend build', status: 'fail' });
}

// Check backend syntax
console.log('\n⚙️  Testing backend syntax...');
try {
    execSync('node -c apps/backend/src/index.js', { stdio: 'pipe' });
    console.log(`   ✅ Backend syntax is valid`);
    checks.push({ name: 'Backend syntax', status: 'pass' });
} catch (error) {
    console.log(`   ❌ Backend syntax errors`);
    checks.push({ name: 'Backend syntax', status: 'fail' });
}

// Check Docker Compose config
console.log('\n🔧 Testing Docker Compose configuration...');
try {
    execSync('docker-compose config', { stdio: 'pipe' });
    console.log(`   ✅ Docker Compose configuration is valid`);
    checks.push({ name: 'Docker Compose config', status: 'pass' });
} catch (error) {
    console.log(`   ❌ Docker Compose configuration invalid`);
    checks.push({ name: 'Docker Compose config', status: 'fail' });
}

// Summary
console.log('\n📊 Verification Summary');
console.log('========================');

const passed = checks.filter(c => c.status === 'pass').length;
const failed = checks.filter(c => c.status === 'fail').length;
const total = checks.length;

console.log(`✅ Passed: ${passed}/${total}`);
console.log(`❌ Failed: ${failed}/${total}`);

if (failed === 0) {
    console.log('\n🎉 All checks passed! Your development environment is ready.');
    console.log('\n🚀 Next steps:');
    console.log('   1. Start databases: npm run docker:up');
    console.log('   2. Start development: npm run dev');
    console.log('   3. Visit: http://localhost:3000');
} else {
    console.log('\n⚠️  Some checks failed. Please address the issues above.');
    console.log('\n🔧 Common fixes:');
    console.log('   - Run "npm install" to install dependencies');
    console.log('   - Install Docker Desktop for containerization');
    console.log('   - Update Node.js to version 18 or higher');
    console.log('   - Run "npm run setup" to create missing directories');
}

process.exit(failed > 0 ? 1 : 0);