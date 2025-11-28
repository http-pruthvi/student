const request = require('supertest');
const app = require('../index');
const { pgPool } = require('../config/database');
const jwt = require('jsonwebtoken');

describe('Content Management API Integration Tests', () => {
  let authToken;
  let testUserId;
  let testCourseId;
  let testCategoryId;
  let testTagId;

  beforeAll(async () => {
    // Create a test user and get auth token
    const userResult = await pgPool.query(
      'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id',
      ['contenttest@example.com', 'hashedpassword', 'Content Test User', 'admin']
    );
    testUserId = userResult.rows[0].id;

    // Generate JWT token
    authToken = jwt.sign(
      { id: testUserId, email: 'contenttest@example.com', role: 'admin' },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    // Clean up test data
    await pgPool.query('DELETE FROM users WHERE email = $1', ['contenttest@example.com']);
  });

  describe('Course Management', () => {
    const validCourseData = {
      title: 'Integration Test Course',
      description: 'This is a test course for integration testing',
      category: 'Technology',
      difficulty: 'beginner',
      duration: 120,
      prerequisites: ['Basic computer skills'],
      skills: ['JavaScript', 'Node.js'],
      language: 'en',
      tags: ['beginner-friendly', 'hands-on'],
      price: 99.99,
      thumbnailUrl: 'https://example.com/thumbnail.jpg'
    };

    test('POST /api/content/courses - should create a course', async () => {
      const response = await request(app)
        .post('/api/content/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validCourseData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data.title).toBe(validCourseData.title);
      expect(response.body.data.description).toBe(validCourseData.description);
      expect(response.body.data.isPublished).toBe(false);

      testCourseId = response.body.data.id;
    });

    test('POST /api/content/courses - should validate required fields', async () => {
      const response = await request(app)
        .post('/api/content/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Test Course'
          // Missing required fields
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Validation error');
    });

    test('GET /api/content/courses/:id - should get a course by ID', async () => {
      const response = await request(app)
        .get(`/api/content/courses/${testCourseId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.id).toBe(testCourseId);
      expect(response.body.data.title).toBe(validCourseData.title);
    });

    test('GET /api/content/courses - should get all courses', async () => {
      const response = await request(app)
        .get('/api/content/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      
      const testCourse = response.body.data.find(c => c.id === testCourseId);
      expect(testCourse).toBeDefined();
    });

    test('GET /api/content/courses - should filter courses', async () => {
      const response = await request(app)
        .get('/api/content/courses')
        .query({
          category: 'Technology',
          difficulty: 'beginner',
          search: 'Integration'
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      
      const testCourse = response.body.data.find(c => c.id === testCourseId);
      expect(testCourse).toBeDefined();
    });

    test('PUT /api/content/courses/:id - should update a course', async () => {
      const updateData = {
        title: 'Updated Integration Test Course',
        price: 149.99
      };

      const response = await request(app)
        .put(`/api/content/courses/${testCourseId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe(updateData.title);
      expect(response.body.data.price).toBe(updateData.price);
    });

    test('POST /api/content/courses/:id/publish - should publish a course', async () => {
      // First create a module (required for publishing)
      await request(app)
        .post('/api/content/modules')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId: testCourseId,
          title: 'Test Module',
          description: 'Test module for publishing',
          type: 'video',
          content: 'Module content',
          duration: 30,
          order: 1
        })
        .expect(201);

      const response = await request(app)
        .post(`/api/content/courses/${testCourseId}/publish`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.isPublished).toBe(true);
    });

    test('POST /api/content/courses/:id/unpublish - should unpublish a course', async () => {
      const response = await request(app)
        .post(`/api/content/courses/${testCourseId}/unpublish`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.isPublished).toBe(false);
    });
  });

  describe('Module Management', () => {
    const validModuleData = {
      title: 'Integration Test Module',
      description: 'This is a test module for integration testing',
      type: 'video',
      content: 'Module content here',
      contentUrl: 'https://example.com/video.mp4',
      duration: 45,
      order: 2
    };

    test('POST /api/content/modules - should create a module', async () => {
      const response = await request(app)
        .post('/api/content/modules')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          ...validModuleData,
          courseId: testCourseId
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data.title).toBe(validModuleData.title);
      expect(response.body.data.courseId).toBe(testCourseId);
    });

    test('GET /api/content/courses/:courseId/modules - should get modules by course', async () => {
      const response = await request(app)
        .get(`/api/content/courses/${testCourseId}/modules`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      
      const testModule = response.body.data.find(m => m.title === validModuleData.title);
      expect(testModule).toBeDefined();
    });
  });

  describe('Category Management', () => {
    const validCategoryData = {
      name: 'Integration Test Category',
      description: 'This is a test category for integration testing',
      iconUrl: 'https://example.com/icon.png',
      color: '#FF5733',
      sortOrder: 100
    };

    test('POST /api/content/categories - should create a category', async () => {
      const response = await request(app)
        .post('/api/content/categories')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validCategoryData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data.name).toBe(validCategoryData.name);

      testCategoryId = response.body.data.id;
    });

    test('GET /api/content/categories - should get all categories', async () => {
      const response = await request(app)
        .get('/api/content/categories')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      
      const testCategory = response.body.data.find(c => c.id === testCategoryId);
      expect(testCategory).toBeDefined();
    });

    test('GET /api/content/categories/hierarchy - should get category hierarchy', async () => {
      const response = await request(app)
        .get('/api/content/categories/hierarchy')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    test('PUT /api/content/categories/:id - should update a category', async () => {
      const updateData = {
        name: 'Updated Integration Test Category',
        color: '#33FF57'
      };

      const response = await request(app)
        .put(`/api/content/categories/${testCategoryId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(updateData.name);
      expect(response.body.data.color).toBe(updateData.color);
    });
  });

  describe('Tag Management', () => {
    const validTagData = {
      name: 'integration-test-tag',
      description: 'This is a test tag for integration testing',
      color: '#FF5733'
    };

    test('POST /api/content/tags - should create a tag', async () => {
      const response = await request(app)
        .post('/api/content/tags')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validTagData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data.name).toBe(validTagData.name.toLowerCase());

      testTagId = response.body.data.id;
    });

    test('GET /api/content/tags - should get all tags', async () => {
      const response = await request(app)
        .get('/api/content/tags')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      
      const testTag = response.body.data.find(t => t.id === testTagId);
      expect(testTag).toBeDefined();
    });

    test('GET /api/content/tags/popular - should get popular tags', async () => {
      const response = await request(app)
        .get('/api/content/tags/popular')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('PUT /api/content/tags/:id - should update a tag', async () => {
      const updateData = {
        description: 'Updated test tag description',
        color: '#33FF57'
      };

      const response = await request(app)
        .put(`/api/content/tags/${testTagId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.description).toBe(updateData.description);
      expect(response.body.data.color).toBe(updateData.color);
    });
  });

  describe('Search and Utility Endpoints', () => {
    test('GET /api/content/search - should search content', async () => {
      const response = await request(app)
        .get('/api/content/search')
        .query({
          query: 'Integration Test',
          category: 'Technology'
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.courses).toBeDefined();
      expect(Array.isArray(response.body.data.courses)).toBe(true);
    });

    test('GET /api/content/search - should validate search query', async () => {
      const response = await request(app)
        .get('/api/content/search')
        .query({
          query: 'a' // Too short
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('at least 2 characters');
    });

    test('GET /api/content/stats - should get content statistics', async () => {
      const response = await request(app)
        .get('/api/content/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(typeof response.body.data.totalCourses).toBe('number');
      expect(typeof response.body.data.publishedCourses).toBe('number');
      expect(typeof response.body.data.totalModules).toBe('number');
      expect(typeof response.body.data.activeCategories).toBe('number');
      expect(typeof response.body.data.activeTags).toBe('number');
    });
  });

  describe('File Upload Configuration', () => {
    test('GET /api/content/files/upload-config - should get upload configuration', async () => {
      const response = await request(app)
        .get('/api/content/files/upload-config')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(typeof response.body.data.maxFileSize).toBe('number');
      expect(typeof response.body.data.maxFiles).toBe('number');
      expect(response.body.data.allowedTypes).toBeDefined();
      expect(response.body.data.allowedTypes.video).toBeDefined();
      expect(response.body.data.allowedTypes.document).toBeDefined();
      expect(response.body.data.allowedTypes.image).toBeDefined();
    });
  });

  describe('Authentication and Authorization', () => {
    test('should require authentication for all endpoints', async () => {
      const response = await request(app)
        .get('/api/content/courses')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('token');
    });

    test('should reject invalid tokens', async () => {
      const response = await request(app)
        .get('/api/content/courses')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  // Clean up test data
  afterAll(async () => {
    if (testCourseId) {
      await request(app)
        .delete(`/api/content/courses/${testCourseId}`)
        .set('Authorization', `Bearer ${authToken}`);
    }
    if (testCategoryId) {
      await request(app)
        .delete(`/api/content/categories/${testCategoryId}`)
        .set('Authorization', `Bearer ${authToken}`);
    }
    if (testTagId) {
      await request(app)
        .delete(`/api/content/tags/${testTagId}`)
        .set('Authorization', `Bearer ${authToken}`);
    }
  });
});