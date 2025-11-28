const express = require('express');
const router = express.Router();
const progressController = require('../controllers/progressController');
const { authenticate } = require('../middleware/auth');

// Progress tracking routes
router.post('/update', authenticate, progressController.updateProgress.bind(progressController));
router.get('/course/:courseId', authenticate, progressController.getCourseProgress.bind(progressController));
router.get('/user/:userId', authenticate, progressController.getUserProgress.bind(progressController));
router.get('/analytics/:userId', authenticate, progressController.getUserAnalytics.bind(progressController));
router.get('/insights/:userId', authenticate, progressController.getUserInsights.bind(progressController));
router.get('/streak/:userId', authenticate, progressController.getLearningStreak.bind(progressController));

// Achievement routes
router.get('/achievements/:userId', authenticate, progressController.getUserAchievements.bind(progressController));
router.get('/achievements/summary/:userId', authenticate, progressController.getAchievementSummary.bind(progressController));

// Milestone routes
router.post('/milestones', authenticate, progressController.createMilestone.bind(progressController));
router.put('/milestones/:milestoneId', authenticate, progressController.updateMilestone.bind(progressController));
router.get('/milestones/:userId', authenticate, progressController.getUserMilestones.bind(progressController));

module.exports = router;