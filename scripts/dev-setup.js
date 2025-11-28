#!/usr/bin/env node

// Development setup script
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Career Education Advisor development environment...\n');

// Check if .env file exists
if (!fs.existsSync('.env')) {
  console.log('📝 Creating .env file from .env.example...');
  fs.copyFileSync('.env.example', '.env');
  console.log('✅ .env file created\n');
} else {
  console.log('✅ .env file already exists\n');
}

// Install dependencies
console.log('📦 Installing dependencies...');
try {
  execSync('npm install', { stdio: 'inherit' });
  console.log('✅ Dependencies installed\n');
} catch (error) {
  console.error('❌ Failed to install dependencies:', error.message);
  process.exit(1);
}

// Create necessary directories
const directories = [
  'logs',
  'uploads',
  'apps/backend/src/controllers',
  'apps/backend/src/services',
  'apps/backend/src/models',
  'apps/backend/src/utils',
  'apps/frontend/src/components',
  'apps/frontend/src/hooks',
  'apps/frontend/src/contexts',
  'apps/frontend/src/utils'
];

console.log('📁 Creating project directories...');
directories.forEach(dir => {
  const fullPath = path.join(process.cwd(), dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`   Created: ${dir}`);
  }
});
console.log('✅ Directories created\n');

// Check Docker
console.log('🐳 Checking Docker setup...');
try {
  execSync('docker --version', { stdio: 'pipe' });
  execSync('docker-compose --version', { stdio: 'pipe' });
  console.log('✅ Docker is available\n');
  
  console.log('🔧 Validating docker-compose configuration...');
  execSync('docker-compose config', { stdio: 'pipe' });
  console.log('✅ Docker Compose configuration is valid\n');
} catch (error) {
  console.log('⚠️  Docker not available or not configured properly');
  console.log('   Please install Docker and Docker Compose to run the full development environment\n');
}

console.log('🎉 Development environment setup complete!');
console.log('\n📋 Next steps:');
console.log('   1. Update .env file with your API keys and configuration');
console.log('   2. Run "npm run docker:up" to start all services');
console.log('   3. Run "npm run dev" to start development servers');
console.log('   4. Visit http://localhost:3000 for frontend and http://localhost:3001/api for backend');
console.log('\n🔗 Useful commands:');
console.log('   npm run dev          - Start development servers');
console.log('   npm run docker:up    - Start Docker services');
console.log('   npm run docker:down  - Stop Docker services');
console.log('   npm run test         - Run tests');
console.log('   npm run lint         - Run linting');