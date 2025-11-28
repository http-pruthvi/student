const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const communityController = require('../controllers/communityController');

const router = express.Router();

// Forum routes
router.get('/forums', communityController.getForums);
router.get('/forums/:forumId', communityController.getForum);
router.post('/forums', authenticate, communityController.createForum);

// Discussion routes
router.get('/forums/:forumId/discussions', communityController.getDiscussions);
router.get('/discussions/:discussionId', communityController.getDiscussion);
router.post('/discussions', authenticate, communityController.createDiscussion);
router.put('/discussions/:discussionId', authenticate, communityController.updateDiscussion);
router.delete('/discussions/:discussionId', authenticate, communityController.deleteDiscussion);
router.get('/discussions/search', communityController.searchDiscussions);
router.get('/discussions/popular', communityController.getPopularDiscussions);

// Post routes
router.get('/discussions/:discussionId/posts', communityController.getPosts);
router.post('/posts', authenticate, communityController.createPost);
router.put('/posts/:postId', authenticate, communityController.updatePost);
router.delete('/posts/:postId', authenticate, communityController.deletePost);

// Interaction routes
router.post('/posts/:postId/interact', authenticate, communityController.togglePostInteraction);
router.post('/discussions/:discussionId/interact', authenticate, communityController.toggleDiscussionInteraction);

// Mentorship routes
router.get('/mentors', communityController.getMentors);
router.get('/mentors/:userId', communityController.getMentorProfile);
router.post('/mentors/profile', authenticate, communityController.createMentorProfile);
router.put('/mentors/profile', authenticate, communityController.updateMentorProfile);
router.post('/mentorship/request', authenticate, communityController.requestMentorship);
router.post('/mentorship/requests/:requestId/respond', authenticate, communityController.respondToMentorshipRequest);
router.get('/mentorship/requests', authenticate, communityController.getMentorshipRequests);
router.get('/mentorship/my', authenticate, communityController.getUserMentorships);
router.post('/mentorship/:mentorshipId/complete', authenticate, communityController.completeMentorship);
router.post('/mentors/:mentorId/rate', authenticate, communityController.rateMentor);

// Notification routes
router.get('/notifications', authenticate, communityController.getNotifications);
router.get('/notifications/unread-count', authenticate, communityController.getUnreadNotificationCount);
router.post('/notifications/:notificationId/read', authenticate, communityController.markNotificationAsRead);
router.post('/notifications/read-all', authenticate, communityController.markAllNotificationsAsRead);

// Moderation routes
router.post('/report', authenticate, communityController.reportContent);

// Analytics routes
router.get('/stats', communityController.getCommunityStats);

module.exports = router;