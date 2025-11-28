// Main routes file
const express = require('express');
const profileRoutes = require('./profile');
const aiRoutes = require('./ai');
const careerRecommendationRoutes = require('./careerRecommendations');
const contentRoutes = require('./content');
const progressRoutes = require('./progress');
const analyticsRoutes = require('./analytics');
const gamificationRoutes = require('./gamification');
const communityRoutes = require('./community');
const externalIntegrationRoutes = require('./externalIntegration');
const scholarshipRoutes = require('./scholarships');
const resourceRoutes = require('./resources');
const chatRoutes = require('./chat');
const opportunityRoutes = require('./opportunities');
const developerToolRoutes = require('./developerTools');
const mentalWellnessRoutes = require('./mentalWellness');
const portfolioRoutes = require('./portfolio');
const mentorshipRoutes = require('./mentorship');

const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'Career Education Advisor API'
  });
});

// API version info
router.get('/version', (req, res) => {
  res.json({
    version: '1.0.0',
    name: 'Career Education Advisor API',
    description: 'AI-powered career guidance and learning platform'
  });
});

// Profile management routes
router.use('/profile', profileRoutes);

// AI service routes
router.use('/ai', aiRoutes);

// Career recommendation routes
router.use('/recommendations', careerRecommendationRoutes);

// Content management routes
router.use('/content', contentRoutes);

// Progress tracking routes
router.use('/progress', progressRoutes);

// Analytics routes
router.use('/analytics', analyticsRoutes);

// Gamification routes
router.use('/gamification', gamificationRoutes);

// Community routes
router.use('/community', communityRoutes);

// External integration routes
router.use('/external', externalIntegrationRoutes);

// Scholarship routes
router.use('/scholarships', scholarshipRoutes);

// Resource routes
router.use('/resources', resourceRoutes);

// Chat routes
router.use('/chat', chatRoutes);

// Opportunity routes
router.use('/opportunities', opportunityRoutes);

// Developer Tools routes
router.use('/developer-tools', developerToolRoutes);

// Mental Wellness routes
router.use('/mental-wellness', mentalWellnessRoutes);

// Portfolio routes
router.use('/portfolio', portfolioRoutes);

// Mentorship routes
router.use('/mentorship', mentorshipRoutes);

module.exports = router;