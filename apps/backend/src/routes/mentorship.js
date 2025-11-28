const express = require('express');
const MentorshipController = require('../controllers/mentorshipController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const mentorshipController = new MentorshipController();

// Public routes (or protected but accessible to all authenticated users)
router.get('/mentors', authenticate, mentorshipController.getMentors.bind(mentorshipController));
router.get('/mentors/:id', authenticate, mentorshipController.getMentorProfile.bind(mentorshipController));

// Mentor registration
router.post('/register', authenticate, mentorshipController.registerAsMentor.bind(mentorshipController));

// Requests
router.post('/requests', authenticate, mentorshipController.createRequest.bind(mentorshipController));
router.get('/requests/mentor', authenticate, mentorshipController.getMentorRequests.bind(mentorshipController));
router.get('/requests/mentee', authenticate, mentorshipController.getMenteeRequests.bind(mentorshipController));
router.put('/requests/:id', authenticate, mentorshipController.updateRequestStatus.bind(mentorshipController));

// Active mentorships
router.get('/active', authenticate, mentorshipController.getActiveMentorships.bind(mentorshipController));

module.exports = router;
