const express = require('express');
const router = express.Router();
const scholarshipController = require('../controllers/scholarshipController');
const { authenticate } = require('../middleware/auth');

// Public routes
router.get('/', scholarshipController.getScholarships);
router.get('/:id', scholarshipController.getScholarshipById);

// Admin routes (require admin authentication)
router.post('/', authenticate, scholarshipController.createScholarship);
router.put('/:id', authenticate, scholarshipController.updateScholarship);
router.delete('/:id', authenticate, scholarshipController.deleteScholarship);

module.exports = router;