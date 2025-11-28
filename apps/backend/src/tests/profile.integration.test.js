const request = require('supertest');
const express = require('express');
const { pgPool } = require('../config/database');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const Skill = require('../models/Skill');
const Goal = require('../models/Goal');
const profileRoutes = require('../routes/profile');
const auth = require('../middleware/auth');

// Create test app
const app = express();
app.use(express.json());
app.use('/profile', profileRoutes);

describe('Profile Management Integration Tests', () => {
  let testUser;
  let authToken;

  beforeAll(async () => {
    // Initialize database tables
    await User.createTable();
    await UserProfile.createTable();
    await Skill.createTable();
    await Goal.createTable();
  });

  beforeEach(async () => {
    // Clean up database
    await pgPool.query('DELETE FROM goals');
    await pgPool.query('DELETE FROM skills');
    await pgPool.query('DELETE FROM user_profiles');
    await pgPool.query('DELETE FROM users');

    // Create test user
    testUser = await User.create({
      email: 'test@example.com',
      name: 'Test User',
      password: 'TestPassword123!',
      age: 20,
      preferredLanguage: 'en',
      academicLevel: 'undergraduate'
    });

    // Generate auth token
    authToken = testUser.generateToken();
  });

  afterAll(async () => {
    // Clean up database
    await pgPool.query('DELETE FROM goals');
    await pgPool.query('DELETE FROM skills');
    await pgPool.query('DELETE FROM user_profiles');
    await pgPool.query('DELETE FROM users');
    await pgPool.end();
  });

  describe('GET /profile', () => {
    it('should get complete user profile', async () => {
      const response = await request(app)
        .get('/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('profile');
      expect(response.body.data).toHaveProperty('skills');
      expect(response.body.data).toHaveProperty('goals');
      expect(response.body.data.user.email).toBe('test@example.com');
    });

    it('should require authentication', async () => {
      await request(app)
        .get('/profile')
        .expect(401);
    });
  });

  describe('PUT /profile/basic', () => {
    it('should update basic user information', async () => {
      const updateData = {
        name: 'Updated Name',
        age: 21,
        preferredLanguage: 'hi',
        academicLevel: 'graduate'
      };

      const response = await request(app)
        .put('/profile/basic')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Updated Name');
      expect(response.body.data.age).toBe(21);
      expect(response.body.data.preferredLanguage).toBe('hi');
    });

    it('should validate input data', async () => {
      const invalidData = {
        age: 150, // Invalid age
        preferredLanguage: 'invalid' // Invalid language
      };

      const response = await request(app)
        .put('/profile/basic')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Validation error');
    });
  });

  describe('PUT /profile', () => {
    it('should create user profile', async () => {
      const profileData = {
        subjects: ['Mathematics', 'Computer Science'],
        interests: ['Programming', 'Data Science'],
        careerAspirations: ['Software Engineer', 'Data Scientist'],
        academicPerformance: {
          gpa: 8.5,
          grade: 'A',
          achievements: ['Dean\'s List'],
          certifications: ['AWS Certified']
        }
      };

      const response = await request(app)
        .put('/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send(profileData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.subjects).toEqual(['Mathematics', 'Computer Science']);
      expect(response.body.data.interests).toEqual(['Programming', 'Data Science']);
    });

    it('should update existing profile', async () => {
      // Create initial profile
      await UserProfile.create(testUser.id, {
        subjects: ['Physics'],
        interests: ['Research']
      });

      const updateData = {
        subjects: ['Mathematics', 'Computer Science'],
        interests: ['Programming', 'AI']
      };

      const response = await request(app)
        .put('/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.subjects).toEqual(['Mathematics', 'Computer Science']);
      expect(response.body.data.interests).toEqual(['Programming', 'AI']);
    });

    it('should validate profile data', async () => {
      const invalidData = {
        subjects: Array(25).fill('Subject'), // Too many subjects
        academicPerformance: {
          gpa: 15 // Invalid GPA
        }
      };

      const response = await request(app)
        .put('/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /profile/completion', () => {
    it('should calculate profile completion percentage', async () => {
      const response = await request(app)
        .get('/profile/completion')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.completion).toBeGreaterThan(0);
      expect(response.body.data.completion).toBeLessThanOrEqual(100);
    });
  });

  describe('Skills Management', () => {
    describe('POST /profile/skills', () => {
      it('should add a new skill', async () => {
        const skillData = {
          skillName: 'JavaScript',
          level: 4,
          verified: false
        };

        const response = await request(app)
          .post('/profile/skills')
          .set('Authorization', `Bearer ${authToken}`)
          .send(skillData)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.data.skillName).toBe('JavaScript');
        expect(response.body.data.level).toBe(4);
      });

      it('should update existing skill', async () => {
        // Create initial skill
        await Skill.create({
          userId: testUser.id,
          skillName: 'Python',
          level: 3
        });

        const updateData = {
          skillName: 'Python',
          level: 5,
          verified: true
        };

        const response = await request(app)
          .post('/profile/skills')
          .set('Authorization', `Bearer ${authToken}`)
          .send(updateData)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.data.level).toBe(5);
        expect(response.body.data.verified).toBe(true);
      });

      it('should validate skill data', async () => {
        const invalidData = {
          skillName: '', // Empty skill name
          level: 6 // Invalid level
        };

        const response = await request(app)
          .post('/profile/skills')
          .set('Authorization', `Bearer ${authToken}`)
          .send(invalidData)
          .expect(400);

        expect(response.body.success).toBe(false);
      });
    });

    describe('GET /profile/skills', () => {
      it('should get user skills', async () => {
        // Create test skills
        await Skill.create({
          userId: testUser.id,
          skillName: 'JavaScript',
          level: 4
        });
        await Skill.create({
          userId: testUser.id,
          skillName: 'Python',
          level: 5
        });

        const response = await request(app)
          .get('/profile/skills')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveLength(2);
        expect(response.body.data[0].skillName).toBe('JavaScript');
      });
    });

    describe('DELETE /profile/skills/:skillId', () => {
      it('should delete a skill', async () => {
        const skill = await Skill.create({
          userId: testUser.id,
          skillName: 'Java',
          level: 3
        });

        const response = await request(app)
          .delete(`/profile/skills/${skill.id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe('Skill deleted successfully');
      });

      it('should not delete skill of another user', async () => {
        // Create another user and skill
        const otherUser = await User.create({
          email: 'other@example.com',
          name: 'Other User',
          password: 'Password123!'
        });

        const skill = await Skill.create({
          userId: otherUser.id,
          skillName: 'Java',
          level: 3
        });

        const response = await request(app)
          .delete(`/profile/skills/${skill.id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(500);

        expect(response.body.success).toBe(false);
      });
    });
  });

  describe('Goals Management', () => {
    describe('POST /profile/goals', () => {
      it('should add a new goal', async () => {
        const goalData = {
          title: 'Learn React',
          description: 'Master React.js framework',
          targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
          progress: 0,
          milestones: [
            { title: 'Complete tutorial', completed: false }
          ]
        };

        const response = await request(app)
          .post('/profile/goals')
          .set('Authorization', `Bearer ${authToken}`)
          .send(goalData)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.data.title).toBe('Learn React');
        expect(response.body.data.progress).toBe(0);
      });

      it('should validate goal data', async () => {
        const invalidData = {
          title: '', // Empty title
          targetDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() // Past date
        };

        const response = await request(app)
          .post('/profile/goals')
          .set('Authorization', `Bearer ${authToken}`)
          .send(invalidData)
          .expect(400);

        expect(response.body.success).toBe(false);
      });
    });

    describe('GET /profile/goals', () => {
      it('should get user goals', async () => {
        // Create test goals
        await Goal.create({
          userId: testUser.id,
          title: 'Goal 1',
          status: 'active'
        });
        await Goal.create({
          userId: testUser.id,
          title: 'Goal 2',
          status: 'completed'
        });

        const response = await request(app)
          .get('/profile/goals')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveLength(2);
      });

      it('should filter goals by status', async () => {
        // Create test goals
        await Goal.create({
          userId: testUser.id,
          title: 'Active Goal',
          status: 'active'
        });
        await Goal.create({
          userId: testUser.id,
          title: 'Completed Goal',
          status: 'completed'
        });

        const response = await request(app)
          .get('/profile/goals?status=active')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveLength(1);
        expect(response.body.data[0].status).toBe('active');
      });
    });

    describe('PUT /profile/goals/:goalId', () => {
      it('should update a goal', async () => {
        const goal = await Goal.create({
          userId: testUser.id,
          title: 'Original Goal',
          progress: 0
        });

        const updateData = {
          title: 'Updated Goal',
          progress: 50,
          status: 'active'
        };

        const response = await request(app)
          .put(`/profile/goals/${goal.id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .send(updateData)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.title).toBe('Updated Goal');
        expect(response.body.data.progress).toBe(50);
      });
    });

    describe('DELETE /profile/goals/:goalId', () => {
      it('should delete a goal', async () => {
        const goal = await Goal.create({
          userId: testUser.id,
          title: 'Goal to Delete'
        });

        const response = await request(app)
          .delete(`/profile/goals/${goal.id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe('Goal deleted successfully');
      });
    });
  });

  describe('DELETE /profile', () => {
    it('should delete entire user profile', async () => {
      // Create profile data
      await UserProfile.create(testUser.id, { subjects: ['Math'] });
      await Skill.create({ userId: testUser.id, skillName: 'Python', level: 3 });
      await Goal.create({ userId: testUser.id, title: 'Test Goal' });

      const response = await request(app)
        .delete('/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Profile deleted successfully');

      // Verify profile is deleted
      const profile = await UserProfile.findByUserId(testUser.id);
      expect(profile).toBeNull();
    });
  });
});