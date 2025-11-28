// Initialize MongoDB database for Career Education Advisor

// Switch to the career_advisor database
db = db.getSiblingDB('career_advisor');

// Create collections with validation schemas

// Courses collection
db.createCollection('courses', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['title', 'description', 'category', 'difficulty', 'modules'],
      properties: {
        title: { bsonType: 'string' },
        description: { bsonType: 'string' },
        category: { bsonType: 'string' },
        difficulty: { 
          bsonType: 'string',
          enum: ['beginner', 'intermediate', 'advanced']
        },
        duration: { bsonType: 'number' },
        modules: { bsonType: 'array' },
        prerequisites: { bsonType: 'array' },
        skills: { bsonType: 'array' },
        language: { bsonType: 'string' },
        createdBy: { bsonType: 'string' },
        ratings: { bsonType: 'array' },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' }
      }
    }
  }
});

// Learning resources collection
db.createCollection('learning_resources', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['title', 'type', 'content'],
      properties: {
        title: { bsonType: 'string' },
        type: { 
          bsonType: 'string',
          enum: ['video', 'pdf', 'article', 'interactive', 'quiz']
        },
        content: { bsonType: 'string' },
        category: { bsonType: 'string' },
        tags: { bsonType: 'array' },
        language: { bsonType: 'string' },
        metadata: { bsonType: 'object' },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' }
      }
    }
  }
});

// Analytics events collection
db.createCollection('analytics_events', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userId', 'eventType', 'timestamp'],
      properties: {
        userId: { bsonType: 'string' },
        eventType: { bsonType: 'string' },
        eventData: { bsonType: 'object' },
        sessionId: { bsonType: 'string' },
        timestamp: { bsonType: 'date' },
        metadata: { bsonType: 'object' }
      }
    }
  }
});

// Community posts collection
db.createCollection('community_posts', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userId', 'title', 'content', 'category'],
      properties: {
        userId: { bsonType: 'string' },
        title: { bsonType: 'string' },
        content: { bsonType: 'string' },
        category: { bsonType: 'string' },
        tags: { bsonType: 'array' },
        likes: { bsonType: 'array' },
        comments: { bsonType: 'array' },
        status: { 
          bsonType: 'string',
          enum: ['active', 'archived', 'deleted']
        },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' }
      }
    }
  }
});

// System logs collection
db.createCollection('system_logs', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['level', 'message', 'timestamp'],
      properties: {
        level: { 
          bsonType: 'string',
          enum: ['error', 'warn', 'info', 'debug']
        },
        message: { bsonType: 'string' },
        service: { bsonType: 'string' },
        userId: { bsonType: 'string' },
        metadata: { bsonType: 'object' },
        timestamp: { bsonType: 'date' }
      }
    }
  }
});

// Create indexes for better performance
db.courses.createIndex({ 'category': 1 });
db.courses.createIndex({ 'difficulty': 1 });
db.courses.createIndex({ 'language': 1 });
db.courses.createIndex({ 'skills': 1 });
db.courses.createIndex({ 'createdAt': -1 });

db.learning_resources.createIndex({ 'type': 1 });
db.learning_resources.createIndex({ 'category': 1 });
db.learning_resources.createIndex({ 'tags': 1 });
db.learning_resources.createIndex({ 'language': 1 });

db.analytics_events.createIndex({ 'userId': 1 });
db.analytics_events.createIndex({ 'eventType': 1 });
db.analytics_events.createIndex({ 'timestamp': -1 });
db.analytics_events.createIndex({ 'sessionId': 1 });

db.community_posts.createIndex({ 'userId': 1 });
db.community_posts.createIndex({ 'category': 1 });
db.community_posts.createIndex({ 'tags': 1 });
db.community_posts.createIndex({ 'createdAt': -1 });
db.community_posts.createIndex({ 'status': 1 });

db.system_logs.createIndex({ 'level': 1 });
db.system_logs.createIndex({ 'service': 1 });
db.system_logs.createIndex({ 'timestamp': -1 });
db.system_logs.createIndex({ 'userId': 1 });

// Insert sample data
db.courses.insertMany([
  {
    title: 'Introduction to Web Development',
    description: 'Learn the basics of HTML, CSS, and JavaScript',
    category: 'Technology',
    difficulty: 'beginner',
    duration: 40,
    modules: [
      {
        id: 'mod1',
        title: 'HTML Fundamentals',
        type: 'video',
        duration: 10,
        order: 1
      },
      {
        id: 'mod2',
        title: 'CSS Styling',
        type: 'video',
        duration: 15,
        order: 2
      },
      {
        id: 'mod3',
        title: 'JavaScript Basics',
        type: 'video',
        duration: 15,
        order: 3
      }
    ],
    prerequisites: [],
    skills: ['HTML', 'CSS', 'JavaScript'],
    language: 'en',
    createdBy: 'system',
    ratings: [],
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('MongoDB initialization completed successfully!');