const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticate } = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(authenticate);

// User analytics routes
router.get('/user/:userId', analyticsController.getUserAnalytics.bind(analyticsController));
router.get('/comparative/:userId', analyticsController.getComparativeAnalytics.bind(analyticsController));

// Admin analytics routes
router.get('/admin', analyticsController.getAdminAnalytics.bind(analyticsController));

// Export routes
router.post('/export', analyticsController.exportReport.bind(analyticsController));
router.post('/admin/export', analyticsController.exportAdminReport.bind(analyticsController));

module.exports = router;