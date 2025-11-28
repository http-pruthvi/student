// Database configuration
const { Pool } = require('pg');
const { MongoClient } = require('mongodb');
const redis = require('redis');
const { mockDb } = require('../../init-database');

// Force use of mock database in development
const useMockDb = true; //process.env.NODE_ENV === 'development' && !process.env.USE_REAL_DB;

// PostgreSQL configuration
let pgPool;
if (useMockDb) {
  pgPool = mockDb;
  console.log('🔧 Using mock database for development');
} else {
  pgPool = new Pool({
    connectionString: process.env.POSTGRES_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });
}

// MongoDB configuration
let mongoClient;
let mongoDb;

const connectMongoDB = async () => {
  try {
    if (useMockDb) {
      console.log('✅ Using mock MongoDB for development');
      return;
    }
    
    if (!process.env.MONGODB_URL) {
      console.warn('⚠️  MongoDB URL not configured, skipping connection');
      return;
    }
    mongoClient = new MongoClient(process.env.MONGODB_URL);
    await mongoClient.connect();
    mongoDb = mongoClient.db();
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    } else {
      console.warn('⚠️  Continuing without MongoDB in development mode');
    }
  }
};

// Redis configuration
let redisClient;
if (useMockDb) {
  // Mock Redis client
  redisClient = {
    connect: () => Promise.resolve(),
    get: (key) => Promise.resolve(null),
    set: (key, value) => Promise.resolve('OK'),
    del: (key) => Promise.resolve(1),
    exists: (key) => Promise.resolve(0),
    expire: (key, seconds) => Promise.resolve(1),
    on: () => {},
    disconnect: () => Promise.resolve()
  };
  console.log('🔧 Using mock Redis for development');
} else {
  redisClient = redis.createClient({
    url: process.env.REDIS_URL
  });

  redisClient.on('error', (err) => {
    console.error('Redis Client Error:', err);
  });
}

const connectRedis = async () => {
  try {
    if (useMockDb) {
      console.log('✅ Using mock Redis for development');
      return;
    }
    
    if (!process.env.REDIS_URL) {
      console.warn('⚠️  Redis URL not configured, skipping connection');
      return;
    }
    await redisClient.connect();
    console.log('✅ Connected to Redis');
  } catch (error) {
    console.error('❌ Redis connection error:', error.message);
    if (process.env.NODE_ENV === 'production') {
      throw error;
    } else {
      console.warn('⚠️  Continuing without Redis in development mode');
    }
  }
};

module.exports = pgPool;

// Also export other connections
module.exports.pgPool = pgPool;
module.exports.mongoDb = () => useMockDb ? mockDb : mongoDb;
module.exports.redisClient = redisClient;
module.exports.connectMongoDB = connectMongoDB;
module.exports.connectRedis = connectRedis;
module.exports.useMockDb = useMockDb;