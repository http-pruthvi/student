const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');
const CareerRecommendationController = require('../controllers/careerRecommendationController');
const CareerRecommendation = require('../models/CareerRecommendation');
const UserProfile = require('../models/UserProfile');
const Skill = require('../models/Skill');
const Goal = require('../models/Goal');
const { authenticateToken } = require('../middleware/auth');

// Mock the models and middleware
jest.mock('../models/CareerRecommendation');
jest.mock('../models/UserProfile');
jest.mock('../models/Skill');
jest.mock('../models/Goal');
jest.mock('../middleware/auth');

describe('Career Recommendation Integration Tests', () => {
  let app;
  let mockUser;
  let mockToken;

  beforeAll(() => {
    // Create Express app for testing
    app = express();
    app.use(express.json());

    // Mock authentication middleware
    authenticateToken.mockImplementation((req, res, next) => {
      req.user = mockUser;
      next();
    });

    // Create controller instance and setup routes
    const controller = new CareerRecommendationController();
    
    app.post('/recommendations/generate', (req, res) => 
      controller.generateRecommendations(req, res)
    );
    app.get('/recommendations', (req, res) => 
      controller.getUserRecommendations(req, res)
    );
    app.get('/recommendations/:recommendationId', (req, res) => 
      controller.getRecommendationDetails(req, res)
    );
    app.post('/recommendations/:recommendationId/feedback', (req, res) => 
      controller.provideFeedback(req, res)
    );
    app.get('/recommendations/careers/all', (req, res) => 
      controller.getAllCareers(req, res)
    );
    app.get('/recommendations/careers/:careerId', (req, res) => 
      controller.getCareerDetails(req, res)
    );
    app.get('/recommendations/stats/user', (req, res) => 
      controller.getUserStats(req, res)
    );
  });

  beforeEach(() => {
    // Setup mock user
    mockUser = {
      id: 'test-user-123',
      email: 'test@example.com',
      name: 'Test User'
    };

    mockToken = jwt.sign(mockUser, 'test-secret');

    // Clear all mocks
    jest.clearAllMocks();
  });

  describe('POST /recommendations/generate', () => {
    it('should generate new recommendations when no recent ones exist', async () => {
      // Mock no recent recommendations
      CareerRecommendation.findLatestByUserId.mockResolvedValue([]);

      // Mock user profile and skills
      UserProfile.findByUserId.mockResolvedValue({
        interests: ['technology', 'programming'],
        subjects: ['computer-science'],
        careerAspirations: ['software-engineer'],
        academicPerformance: { level: 'bachelor', grade: 85 }
      });

      Skill.findByUserId.mockResolvedValue([
        { skillName: 'Programming', level: 4, verified: true },
        { skillName: 'JavaScript', level: 3, verified: false }
      ]);

      Goal.findByUserId.mockResolvedValue([]);

      // Mock batch creation
      const mockStoredRecommendations = [
        {
          id: 'rec-1',
          userId: mockUser.id,
          careerId: 'software-engineer',
          careerTitle: 'Software Engineer',
          matchScore: 0.85,
          toJSON: () => ({
            id: 'rec-1',
            userId: mockUser.id,
            careerId: 'software-engineer',
            careerTitle: 'Software Engineer',
            matchScore: 0.85
          })
        }
      ];

      CareerRecommendation.createBatch.mockResolvedValue(mockStoredRecommendations);
      CareerRecommendation.cleanupOldRecommendations.mockResolvedValue(5);

      const response = await request(app)
        .post('/recommendations/generate')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.recommendations).toBeDefined();
      expect(response.body.data.cached).toBe(false);
      expect(response.body.data.profileAnalysis).toBeDefined();
      expect(response.body.data.totalCareersAnalyzed).toBeGreaterThan(0);

      // Verify database calls
      expect(CareerRecommendation.findLatestByUserId).toHaveBeenCalledWith(mockUser.id, 24);
      expect(CareerRecommendation.createBatch).toHaveBeenCalled();
      expect(CareerRecommendation.cleanupOldRecommendations).toHaveBeenCalledWith(mockUser.id, 50);
    });

    it('should return cached recommendations when recent ones exist', async () => {
      const mockRecentRecommendations = [
        {
          id: 'rec-1',
          userId: mockUser.id,
          careerId: 'software-engineer',
          careerTitle: 'Software Engineer',
          matchScore: 0.85,
          createdAt: new Date(),
          toJSON: () => ({
            id: 'rec-1',
            userId: mockUser.id,
            careerId: 'software-engineer',
            careerTitle: 'Software Engineer',
            matchScore: 0.85
          })
        }
      ];

      CareerRecommendation.findLatestByUserId.mockResolvedValue(mockRecentRecommendations);

      const response = await request(app)
        .post('/recommendations/generate')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.recommendations).toBeDefined();
      expect(response.body.data.cached).toBe(true);

      // Should not call generation methods when cached
      expect(UserProfile.findByUserId).not.toHaveBeenCalled();
      expect(CareerRecommendation.createBatch).not.toHaveBeenCalled();
    });

    it('should handle user profile not found error', async () => {
      CareerRecommendation.findLatestByUserId.mockResolvedValue([]);
      UserProfile.findByUserId.mockResolvedValue(null);

      const response = await request(app)
        .post('/recommendations/generate')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to generate career recommendations');
    });
  });

  describe('GET /recommendations', () => {
    it('should return user recommendations', async () => {
      const mockRecommendations = [
        {
          id: 'rec-1',
          userId: mockUser.id,
          careerId: 'software-engineer',
          careerTitle: 'Software Engineer',
          matchScore: 0.85,
          toJSON: () => ({
            id: 'rec-1',
            userId: mockUser.id,
            careerId: 'software-engineer',
            careerTitle: 'Software Engineer',
            matchScore: 0.85
          })
        }
      ];

      CareerRecommendation.findByUserId.mockResolvedValue(mockRecommendations);

      const response = await request(app)
        .get('/recommendations')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.recommendations).toBeDefined();
      expect(response.body.data.count).toBe(1);

      expect(CareerRecommendation.findByUserId).toHaveBeenCalledWith(mockUser.id, 10);
    });

    it('should respect limit query parameter', async () => {
      CareerRecommendation.findByUserId.mockResolvedValue([]);

      await request(app)
        .get('/recommendations?limit=5')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(200);

      expect(CareerRecommendation.findByUserId).toHaveBeenCalledWith(mockUser.id, 5);
    });
  });

  describe('GET /recommendations/:recommendationId', () => {
    it('should return recommendation details for valid ID', async () => {
      const mockRecommendation = {
        id: 'rec-1',
        userId: mockUser.id,
        careerId: 'software-engineer',
        careerTitle: 'Software Engineer',
        matchScore: 0.85,
        toJSON: () => ({
          id: 'rec-1',
          userId: mockUser.id,
          careerId: 'software-engineer',
          careerTitle: 'Software Engineer',
          matchScore: 0.85
        })
      };

      CareerRecommendation.findById.mockResolvedValue(mockRecommendation);

      const response = await request(app)
        .get('/recommendations/rec-1')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.recommendation).toBeDefined();
      expect(response.body.data.careerDetails).toBeDefined();
    });

    it('should return 404 for non-existent recommendation', async () => {
      CareerRecommendation.findById.mockResolvedValue(null);

      const response = await request(app)
        .get('/recommendations/non-existent')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Recommendation not found');
    });

    it('should return 403 for recommendation belonging to different user', async () => {
      const mockRecommendation = {
        id: 'rec-1',
        userId: 'different-user-id',
        careerId: 'software-engineer',
        careerTitle: 'Software Engineer',
        matchScore: 0.85
      };

      CareerRecommendation.findById.mockResolvedValue(mockRecommendation);

      const response = await request(app)
        .get('/recommendations/rec-1')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Access denied');
    });
  });

  describe('POST /recommendations/:recommendationId/feedback', () => {
    it('should accept valid feedback', async () => {
      const mockRecommendation = {
        id: 'rec-1',
        userId: mockUser.id,
        careerId: 'software-engineer',
        updateFeedback: jest.fn().mockResolvedValue({
          id: 'rec-1',
          userId: mockUser.id,
          feedback: { rating: 5, helpful: true, comments: 'Great recommendation!' },
          toJSON: () => ({
            id: 'rec-1',
            userId: mockUser.id,
            feedback: { rating: 5, helpful: true, comments: 'Great recommendation!' }
          })
        })
      };

      CareerRecommendation.findById.mockResolvedValue(mockRecommendation);

      const feedbackData = {
        rating: 5,
        helpful: true,
        comments: 'Great recommendation!'
      };

      const response = await request(app)
        .post('/recommendations/rec-1/feedback')
        .set('Authorization', `Bearer ${mockToken}`)
        .send(feedbackData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Feedback recorded successfully');
      expect(mockRecommendation.updateFeedback).toHaveBeenCalled();
    });

    it('should validate feedback data', async () => {
      const invalidFeedback = {
        rating: 6, // Invalid: should be 1-5
        helpful: 'yes' // Invalid: should be boolean
      };

      const response = await request(app)
        .post('/recommendations/rec-1/feedback')
        .set('Authorization', `Bearer ${mockToken}`)
        .send(invalidFeedback)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid feedback data');
    });
  });

  describe('GET /recommendations/careers/all', () => {
    it('should return all available careers', async () => {
      const response = await request(app)
        .get('/recommendations/careers/all')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.careers).toBeDefined();
      expect(Array.isArray(response.body.data.careers)).toBe(true);
      expect(response.body.data.count).toBeGreaterThan(0);

      // Check career structure
      const firstCareer = response.body.data.careers[0];
      expect(firstCareer).toHaveProperty('careerId');
      expect(firstCareer).toHaveProperty('title');
      expect(firstCareer).toHaveProperty('category');
      expect(firstCareer).toHaveProperty('requiredSkills');
    });
  });

  describe('GET /recommendations/careers/:careerId', () => {
    it('should return career details for valid career ID', async () => {
      const response = await request(app)
        .get('/recommendations/careers/software-engineer')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.career).toBeDefined();
      expect(response.body.data.careerId).toBe('software-engineer');
      expect(response.body.data.career.title).toBe('Software Engineer');
    });

    it('should return 404 for invalid career ID', async () => {
      const response = await request(app)
        .get('/recommendations/careers/invalid-career')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Career not found');
    });
  });

  describe('GET /recommendations/stats/user', () => {
    it('should return user recommendation statistics', async () => {
      const mockStats = {
        total_recommendations: '10',
        average_match_score: '0.75',
        best_match_score: '0.95',
        unique_careers_recommended: '5',
        recommendations_with_feedback: '3'
      };

      CareerRecommendation.getUserStats.mockResolvedValue(mockStats);

      const response = await request(app)
        .get('/recommendations/stats/user')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.stats).toBeDefined();
      expect(response.body.data.stats.totalRecommendations).toBe(10);
      expect(response.body.data.stats.averageMatchScore).toBe(0.75);
      expect(response.body.data.stats.bestMatchScore).toBe(0.95);

      expect(CareerRecommendation.getUserStats).toHaveBeenCalledWith(mockUser.id);
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      CareerRecommendation.findByUserId.mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app)
        .get('/recommendations')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to fetch recommendations');
    });

    it('should handle service errors in recommendation generation', async () => {
      CareerRecommendation.findLatestByUserId.mockResolvedValue([]);
      UserProfile.findByUserId.mockRejectedValue(new Error('Profile service error'));

      const response = await request(app)
        .post('/recommendations/generate')
        .set('Authorization', `Bearer ${mockToken}`)
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to generate career recommendations');
    });
  });
});