const express = require('express');
const CareerRecommendationController = require('../controllers/careerRecommendationController');
const { authenticate } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');

const router = express.Router();
const controller = new CareerRecommendationController();

// Apply authentication middleware to all routes
router.use(authenticate);

// Generate career recommendations for authenticated user
router.post('/generate', 
  rateLimit({ max: 5, windowMs: 60 * 1000 }), // 5 requests per minute
  controller.generateRecommendations.bind(controller)
);

// Force regenerate recommendations (bypass cache)
router.post('/regenerate',
  rateLimit({ max: 2, windowMs: 5 * 60 * 1000 }), // 2 requests per 5 minutes
  controller.forceRegenerateRecommendations.bind(controller)
);

// Get user's career recommendations
router.get('/',
  rateLimit({ max: 20, windowMs: 60 * 1000 }), // 20 requests per minute
  controller.getUserRecommendations.bind(controller)
);

// Get specific recommendation details
router.get('/:recommendationId',
  rateLimit({ max: 30, windowMs: 60 * 1000 }), // 30 requests per minute
  controller.getRecommendationDetails.bind(controller)
);

// Provide feedback on a recommendation
router.post('/:recommendationId/feedback',
  rateLimit({ max: 10, windowMs: 60 * 1000 }), // 10 requests per minute
  controller.provideFeedback.bind(controller)
);

// Get user's recommendation statistics
router.get('/stats/user',
  rateLimit({ max: 10, windowMs: 60 * 1000 }), // 10 requests per minute
  controller.getUserStats.bind(controller)
);

// Career database endpoints

// Get all available careers
router.get('/careers/all',
  rateLimit({ max: 10, windowMs: 60 * 1000 }), // 10 requests per minute
  controller.getAllCareers.bind(controller)
);

// Get career details by ID
router.get('/careers/:careerId',
  rateLimit({ max: 30, windowMs: 60 * 1000 }), // 30 requests per minute
  controller.getCareerDetails.bind(controller)
);

// Get careers by category
router.get('/careers/category/:category',
  rateLimit({ max: 20, windowMs: 60 * 1000 }), // 20 requests per minute
  controller.getCareersByCategory.bind(controller)
);

// Admin/system endpoints (could be moved to separate admin routes)

// Get recommendation engine statistics
router.get('/stats/engine',
  rateLimit({ max: 5, windowMs: 60 * 1000 }), // 5 requests per minute
  controller.getEngineStats.bind(controller)
);

module.exports = router;