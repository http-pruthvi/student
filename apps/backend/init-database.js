const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Simple database setup for development
const setupDatabase = async () => {
  console.log('🔄 Setting up database...');
  
  // Create a simple in-memory database simulation for development
  const mockDb = {
    users: new Map(),
    profiles: new Map(),
    courses: new Map(),
    progress: new Map(),
    achievements: new Map(),
    badges: new Map(),
    posts: new Map(),
    discussions: new Map(),
    forums: new Map(),
    mentorships: new Map(),
    analytics: new Map(),
    recommendations: new Map()
  };

  // Save mock database to file for persistence
  const dbPath = path.join(__dirname, 'mock-database.json');
  
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({
      users: {},
      profiles: {},
      courses: {},
      progress: {},
      achievements: {},
      badges: {},
      posts: {},
      discussions: {},
      forums: {},
      mentorships: {},
      analytics: {},
      recommendations: {},
      initialized: true,
      timestamp: new Date().toISOString()
    }, null, 2));
    
    console.log('✅ Mock database initialized');
  } else {
    console.log('✅ Mock database already exists');
  }
  
  return mockDb;
};

// Mock database operations
class MockDatabase {
  constructor() {
    this.dbPath = path.join(__dirname, 'mock-database.json');
    this.loadData();
  }
  
  loadData() {
    try {
      if (fs.existsSync(this.dbPath)) {
        this.data = JSON.parse(fs.readFileSync(this.dbPath, 'utf8'));
      } else {
        this.data = {
          users: {},
          profiles: {},
          courses: {},
          progress: {},
          achievements: {},
          badges: {},
          posts: {},
          discussions: {},
          forums: {},
          mentorships: {},
          analytics: {},
          recommendations: {}
        };
      }
    } catch (error) {
      console.error('Error loading mock database:', error);
      this.data = {};
    }
  }
  
  saveData() {
    try {
      fs.writeFileSync(this.dbPath, JSON.stringify(this.data, null, 2));
    } catch (error) {
      console.error('Error saving mock database:', error);
    }
  }
  
  async query(sql, params = []) {
    // Mock query implementation
    console.log('Mock Query:', sql, params);
    return { rows: [], rowCount: 0 };
  }
  
  async insert(table, data) {
    const id = Date.now().toString();
    this.data[table] = this.data[table] || {};
    this.data[table][id] = { id, ...data, createdAt: new Date().toISOString() };
    this.saveData();
    return { id, ...data };
  }
  
  async findById(table, id) {
    return this.data[table]?.[id] || null;
  }
  
  async findAll(table, filter = {}) {
    const items = Object.values(this.data[table] || {});
    return items.filter(item => {
      return Object.keys(filter).every(key => 
        filter[key] === undefined || item[key] === filter[key]
      );
    });
  }
  
  async update(table, id, data) {
    if (this.data[table]?.[id]) {
      this.data[table][id] = { 
        ...this.data[table][id], 
        ...data, 
        updatedAt: new Date().toISOString() 
      };
      this.saveData();
      return this.data[table][id];
    }
    return null;
  }
  
  async delete(table, id) {
    if (this.data[table]?.[id]) {
      delete this.data[table][id];
      this.saveData();
      return true;
    }
    return false;
  }
}

// Export mock database instance
const mockDb = new MockDatabase();

module.exports = {
  setupDatabase,
  mockDb,
  // Mock pool for compatibility
  query: mockDb.query.bind(mockDb),
  connect: () => Promise.resolve(),
  end: () => Promise.resolve()
};