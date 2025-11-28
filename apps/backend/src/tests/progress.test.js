const request = require('supertest');
const app = require('../index');
const { pgPool } = require('../config/database');
const Progress = require('../models/Progress');
const LearningAnalytics = require('../models/LearningAnalytics');
const Achievement = require('../models/Achievement');

describe('Progress Tracking System', () => {
  let authToken;
  let userId;
  let courseId;
  let moduleId;

  beforeAll(async () => {
    // Create test tables
    await Progress.createTable();
    await LearningAnalytics.createTable();
    await Achievement.createTable();
    await Achievement.createMilestoneTable();

    // Create test user and get auth token
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Progress Test User',
        email: 'progress.test@example.com',
        password: 'TestPassword123!',
        confirmPassword: 'TestPassword123!'
      });

    expect(registerResponse.status).toBe(201);
    authToken = registerResponse.body.data.token;
    userId = registerResponse.body.data.user.id;

    // Create test course and module
    const courseQuery = `
      INSERT INTO courses (id, title, description, category, difficulty, duration, skills)
      VALUES ($1, 'Test Course', 'Test Description', 'Technology', 'beginner', 3600, '["JavaScript", "React"]')
      RETURNING id
    `;
    const courseResult = await pgPool.query(courseQuery, [require('crypto').randomUUID()]);
    courseId = courseResult.rows[0].id;

    const moduleQuery = `
      INSERT INTO course_modules (id, course_id, title, type, content, duration, order_index, is_required)
      VALUES ($1, $2, 'Test Module', 'video', 'Test content', 1800, 1, true)
      RETURNING id
    `;
    const moduleResult = await pgPool.query(moduleQuery, [require('crypto').randomUUID(), courseId]);
    moduleId = moduleResult.rows[0].id;
  });

  afterAll(async () => {
    // Clean up test data
    await pgPool.query('DELETE FROM progress WHERE user_id = $1', [userId]);
    await pgPool.query('DELETE FROM learning_analytics WHERE user_id = $1', [userId]);
    await pgPool.query('DELETE FROM achievements WHERE user_id = $1', [userId]);
    await pgPool.query('DELETE FROM milestones WHERE user_id = $1', [userId]);
    await pgPool.query('DELETE FROM course_modules WHERE course_id = $1', [courseId]);
    await pgPool.query('DELETE FROM courses WHERE id = $1', [courseId]);
    await pgPool.query('DELETE FROM users WHERE id = $1', [userId]);
    await pgPool.end();
  });

  describe('Progress Updates', () => {
    test('should update module progress', async () => {
      const response = await request(app)
        .post('/api/progress/update')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          moduleId,
          progressType: 'module',
          progressValue: 75,
          timeSpent: 1200
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.progressValue).toBe(75);
      expect(response.body.data.timeSpent).toBe(1200);
    });

    test('should complete module and check for achievements', async () => {
      const response = await request(app)
        .post('/api/progress/update')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          moduleId,
          progressType: 'module',
          progressValue: 100,
          timeSpent: 600
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.progressValue).toBe(100);
      expect(response.body.data.completedAt).toBeTruthy();
    });

    test('should not allow invalid progress values', async () => {
      const response = await request(app)
        .post('/api/progress/update')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          moduleId,
          progressType: 'module',
          progressValue: 150, // Invalid: > 100
          timeSpent: 600
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Progress Retrieval', () => {
    test('should get course progress', async () => {
      const response = await request(app)
        .get(`/api/progress/course/${courseId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.progress).toBeInstanceOf(Array);
      expect(response.body.data.completionStats).toBeDefined();
    });

    test('should get user overall progress', async () => {
      const response = await request(app)
        .get(`/api/progress/user/${userId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.courses).toBeInstanceOf(Array);
      expect(response.body.data.streak).toBeDefined();
    });

    test('should get learning streak', async () => {
      const response = await request(app)
        .get(`/api/progress/streak/${userId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.current_streak).toBeDefined();
      expect(response.body.data.total_active_days).toBeDefined();
    });
  });

  describe('Analytics and Insights', () => {
    test('should get user analytics', async () => {
      const response = await request(app)
        .get(`/api/progress/analytics/${userId}?timeframe=weekly`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
    });

    test('should get user insights', async () => {
      const response = await request(app)
        .get(`/api/progress/insights/${userId}?timeframe=monthly`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.summary).toBeDefined();
      expect(response.body.data.performance).toBeDefined();
      expect(response.body.data.engagement).toBeDefined();
      expect(response.body.data.recommendations).toBeDefined();
    });
  });

  describe('Achievements', () => {
    test('should get user achievements', async () => {
      const response = await request(app)
        .get(`/api/progress/achievements/${userId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
    });

    test('should get achievement summary', async () => {
      const response = await request(app)
        .get(`/api/progress/achievements/summary/${userId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.total_achievements).toBeDefined();
      expect(response.body.data.total_points).toBeDefined();
    });
  });

  describe('Milestones', () => {
    let milestoneId;

    test('should create milestone', async () => {
      const response = await request(app)
        .post('/api/progress/milestones')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Complete 5 Modules',
          description: 'Complete 5 learning modules this month',
          targetValue: 5,
          unit: 'count',
          priority: 'medium',
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('Complete 5 Modules');
      milestoneId = response.body.data.id;
    });

    test('should update milestone progress', async () => {
      const response = await request(app)
        .put(`/api/progress/milestones/${milestoneId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          currentValue: 3
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.current_value).toBe(3);
    });

    test('should get user milestones', async () => {
      const response = await request(app)
        .get(`/api/progress/milestones/${userId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    test('should complete milestone', async () => {
      const response = await request(app)
        .put(`/api/progress/milestones/${milestoneId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          currentValue: 5
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.current_value).toBe(5);
      expect(response.body.data.completed_at).toBeTruthy();
    });
  });

  describe('Access Control', () => {
    test('should deny access to other user progress', async () => {
      // Create another user
      const otherUserResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Other User',
          email: 'other.user@example.com',
          password: 'TestPassword123!',
          confirmPassword: 'TestPassword123!'
        });

      const otherUserId = otherUserResponse.body.data.user.id;

      const response = await request(app)
        .get(`/api/progress/user/${otherUserId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);

      // Clean up
      await pgPool.query('DELETE FROM users WHERE id = $1', [otherUserId]);
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .get(`/api/progress/user/${userId}`);

      expect(response.status).toBe(401);
    });
  });

  describe('Model Methods', () => {
    test('should calculate course completion percentage', async () => {
      const completion = await Progress.getCourseCompletionPercentage(userId, courseId);
      
      expect(completion).toBeDefined();
      expect(completion.total_modules).toBeDefined();
      expect(completion.completed_modules).toBeDefined();
      expect(completion.completion_percentage).toBeDefined();
    });

    test('should get user overall progress', async () => {
      const progress = await Progress.getUserOverallProgress(userId);
      
      expect(progress).toBeInstanceOf(Array);
      if (progress.length > 0) {
        expect(progress[0].course_id).toBeDefined();
        expect(progress[0].completion_percentage).toBeDefined();
      }
    });

    test('should calculate learning analytics', async () => {
      const analytics = await LearningAnalytics.calculateLearningVelocity(userId, 'weekly');
      
      expect(analytics).toBeDefined();
      expect(analytics.data).toBeDefined();
    });

    test('should check for achievements', async () => {
      const achievement = await Achievement.checkCourseCompletion(userId, courseId);
      
      // May or may not create achievement depending on course completion status
      if (achievement) {
        expect(achievement.achievementType).toBe('course_completion');
        expect(achievement.userId).toBe(userId);
      }
    });
  });
});