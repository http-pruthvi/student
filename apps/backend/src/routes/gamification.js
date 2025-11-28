const express = require('express');
const router = express.Router();
const gamificationController = require('../controllers/gamificationController');
const { authenticate } = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(authenticate);

// Dashboard and summary routes
router.get('/dashboard', gamificationController.getDashboard.bind(gamificationController));

// Badge routes
router.get('/badges', gamificationController.getUserBadges.bind(gamificationController));
router.get('/badges/all', gamificationController.getAllBadges.bind(gamificationController));

// Achievement routes
router.get('/achievements', gamificationController.getUserAchievements.bind(gamificationController));

// Points routes
router.get('/points', gamificationController.getUserPoints.bind(gamificationController));

// Leaderboard routes
router.get('/leaderboard', gamificationController.getLeaderboard.bind(gamificationController));
router.get('/leaderboard/position', gamificationController.getUserLeaderboardPosition.bind(gamificationController));

// Milestone routes
router.get('/milestones', gamificationController.getUserMilestones.bind(gamificationController));
router.post('/milestones', gamificationController.createMilestone.bind(gamificationController));
router.put('/milestones/:milestoneId/progress', gamificationController.updateMilestoneProgress.bind(gamificationController));

// Notification routes
router.get('/notifications', gamificationController.getUserNotifications.bind(gamificationController));
router.put('/notifications/:notificationId/read', gamificationController.markNotificationRead.bind(gamificationController));

// Event processing (for internal use)
router.post('/events', gamificationController.processEvent.bind(gamificationController));

module.exports = router;