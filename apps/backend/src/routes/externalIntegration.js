const express = require('express');
const { query, body } = require('express-validator');
const auth = require('../middleware/auth');
const externalIntegrationController = require('../controllers/externalIntegrationController');

const router = express.Router();

// Course discovery routes
router.get('/courses/search',
  query('q').optional().isString().withMessage('Search query must be a string'),
  query('category').optional().isString(),
  query('level').optional().isString(),
  query('platform').optional().isIn(['swayam', 'coursera', 'khan_academy']).withMessage('Invalid platform'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  (req, res) => externalIntegrationController.searchCourses(req, res)
);

router.get('/courses/swayam',
  query('category').optional().isString(),
  query('level').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  (req, res) => externalIntegrationController.getSwayamCourses(req, res)
);

router.get('/courses/coursera',
  query('category').optional().isString(),
  query('level').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  (req, res) => externalIntegrationController.getCourseraCourses(req, res)
);

router.get('/courses/khan-academy',
  query('category').optional().isString(),
  query('level').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  (req, res) => externalIntegrationController.getKhanAcademyCourses(req, res)
);

// Scholarship routes
router.get('/scholarships',
  query('field').optional().isString(),
  query('level').optional().isString(),
  query('country').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  (req, res) => externalIntegrationController.getScholarships(req, res)
);

// Internship routes
router.get('/internships',
  query('field').optional().isString(),
  query('location').optional().isString(),
  query('type').optional().isIn(['paid', 'unpaid', 'remote']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  (req, res) => externalIntegrationController.getInternships(req, res)
);

// Recommendation routes (requires authentication)
router.get('/recommendations/courses',
  auth.authenticate,
  query('interests').optional().isString(),
  query('career_goals').optional().isString(),
  query('current_level').optional().isString(),
  (req, res) => externalIntegrationController.getRecommendedCourses(req, res)
);

// Analytics and tracking routes (requires authentication)
router.post('/track/course-click',
  auth.authenticate,
  body('course_id').notEmpty().withMessage('Course ID is required'),
  body('platform').notEmpty().withMessage('Platform is required'),
  (req, res) => externalIntegrationController.trackCourseClick(req, res)
);

// Admin routes (requires authentication)
router.post('/sync',
  auth.authenticate,
  (req, res) => externalIntegrationController.syncContent(req, res)
);

router.get('/health',
  (req, res) => externalIntegrationController.getServiceHealth(req, res)
);

router.get('/platforms',
  (req, res) => externalIntegrationController.getPlatformStats(req, res)
);

module.exports = router;