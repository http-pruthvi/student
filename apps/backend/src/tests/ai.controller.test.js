const request = require('supertest');
const express = require('express');
const AIController = require('../controllers/aiController');

// Mock the AIService
jest.mock('../services/aiService');
const AIService = require('../services/aiService');

// Mock validation
jest.mock('../utils/validation', () => ({
    validateQuery: jest.fn()
}));
const { validateQuery } = require('../utils/validation');

describe('AIController', () => {
    let app;
    let aiController;
    let mockAIService;

    beforeEach(() => {
        // Clear all mocks
        jest.clearAllMocks();

        // Create mock AI service instance
        mockAIService = {
            processQuery: jest.fn(),
            healthCheck: jest.fn(),
            getCacheStats: jest.fn(),
            clearCache: jest.fn()
        };

        AIService.mockImplementation(() => mockAIService);

        // Create controller and app
        aiController = new AIController();
        app = express();
        app.use(express.json());

        // Mock user middleware
        app.use((req, res, next) => {
            req.user = {
                id: 'user123',
                academicLevel: 'Class 12',
                subjects: ['Physics', 'Mathematics'],
                careerAspirations: ['Engineering'],
                skills: [{ name: 'Programming' }],
                preferredLanguage: 'English'
            };
            next();
        });

        // Set up routes
        app.post('/query', (req, res) => aiController.processQuery(req, res));
        app.get('/health', (req, res) => aiController.getHealth(req, res));
        app.get('/cache/stats', (req, res) => aiController.getCacheStats(req, res));
        app.delete('/cache', (req, res) => aiController.clearCache(req, res));
    });

    describe('POST /query', () => {
        test('should process query successfully', async () => {
            const mockResponse = {
                query: 'What career should I choose?',
                response: 'Based on your profile, I recommend engineering...',
                model: 'gpt-3.5-turbo',
                cached: false,
                timestamp: '2024-01-01T00:00:00.000Z'
            };

            validateQuery.mockReturnValue({ isValid: true });
            mockAIService.processQuery.mockResolvedValue(mockResponse);

            const response = await request(app)
                .post('/query')
                .send({
                    query: 'What career should I choose?',
                    context: { category: 'career' }
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toEqual(mockResponse);
            expect(mockAIService.processQuery).toHaveBeenCalledWith(
                'What career should I choose?',
                expect.objectContaining({
                    category: 'career',
                    userProfile: expect.objectContaining({
                        academicLevel: 'Class 12',
                        subjects: ['Physics', 'Mathematics']
                    })
                })
            );
        });

        test('should return validation error', async () => {
            validateQuery.mockReturnValue({
                isValid: false,
                errors: [{ field: 'query', message: 'Query is required' }]
            });

            const response = await request(app)
                .post('/query')
                .send({});

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('Validation failed');
            expect(response.body.details).toEqual([
                { field: 'query', message: 'Query is required' }
            ]);
        });

        test('should handle AI service error', async () => {
            validateQuery.mockReturnValue({ isValid: true });
            mockAIService.processQuery.mockRejectedValue(new Error('AI service error'));

            const response = await request(app)
                .post('/query')
                .send({
                    query: 'What career should I choose?'
                });

            expect(response.status).toBe(500);
            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('AI service error');
        });

        test('should work without user context', async () => {
            // Create app without user middleware
            const appNoUser = express();
            appNoUser.use(express.json());
            appNoUser.post('/query', (req, res) => aiController.processQuery(req, res));

            const mockResponse = {
                query: 'General query',
                response: 'General response',
                model: 'gpt-3.5-turbo',
                cached: false,
                timestamp: '2024-01-01T00:00:00.000Z'
            };

            validateQuery.mockReturnValue({ isValid: true });
            mockAIService.processQuery.mockResolvedValue(mockResponse);

            const response = await request(appNoUser)
                .post('/query')
                .send({
                    query: 'General query'
                });

            expect(response.status).toBe(200);
            expect(mockAIService.processQuery).toHaveBeenCalledWith(
                'General query',
                expect.objectContaining({
                    userProfile: null
                })
            );
        });
    });

    describe('GET /health', () => {
        test('should return healthy status', async () => {
            const mockHealth = {
                status: 'healthy',
                model: 'gpt-3.5-turbo',
                timestamp: '2024-01-01T00:00:00.000Z',
                cache: { keys: 5, hits: 10, misses: 2, hitRate: 0.83 }
            };

            mockAIService.healthCheck.mockResolvedValue(mockHealth);

            const response = await request(app)
                .get('/health');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toEqual(mockHealth);
        });

        test('should return unhealthy status', async () => {
            const mockHealth = {
                status: 'unhealthy',
                error: 'API connection failed',
                timestamp: '2024-01-01T00:00:00.000Z'
            };

            mockAIService.healthCheck.mockResolvedValue(mockHealth);

            const response = await request(app)
                .get('/health');

            expect(response.status).toBe(503);
            expect(response.body.success).toBe(false);
            expect(response.body.data).toEqual(mockHealth);
        });

        test('should handle health check error', async () => {
            mockAIService.healthCheck.mockRejectedValue(new Error('Health check failed'));

            const response = await request(app)
                .get('/health');

            expect(response.status).toBe(503);
            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('Health check failed');
        });
    });

    describe('GET /cache/stats', () => {
        test('should return cache statistics', async () => {
            const mockStats = {
                keys: 10,
                hits: 50,
                misses: 5,
                hitRate: 0.91
            };

            mockAIService.getCacheStats.mockReturnValue(mockStats);

            const response = await request(app)
                .get('/cache/stats');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toEqual(mockStats);
        });

        test('should handle cache stats error', async () => {
            mockAIService.getCacheStats.mockImplementation(() => {
                throw new Error('Cache stats error');
            });

            const response = await request(app)
                .get('/cache/stats');

            expect(response.status).toBe(500);
            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('Cache stats error');
        });
    });

    describe('DELETE /cache', () => {
        test('should clear cache successfully', async () => {
            mockAIService.clearCache.mockImplementation(() => { });

            const response = await request(app)
                .delete('/cache');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Cache cleared successfully');
            expect(mockAIService.clearCache).toHaveBeenCalled();
        });

        test('should handle clear cache error', async () => {
            mockAIService.clearCache.mockImplementation(() => {
                throw new Error('Clear cache error');
            });

            const response = await request(app)
                .delete('/cache');

            expect(response.status).toBe(500);
            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('Clear cache error');
        });
    });
});