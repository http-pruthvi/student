const express = require('express');
const OpportunityController = require('../controllers/opportunityController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const opportunityController = new OpportunityController();

/**
 * @route GET /api/opportunities
 * @desc Get all opportunities with filters
 * @access Public
 */
router.get('/', opportunityController.getAllOpportunities.bind(opportunityController));

/**
 * @route GET /api/opportunities/featured
 * @desc Get featured opportunities
 * @access Public
 */
router.get('/featured', opportunityController.getFeaturedOpportunities.bind(opportunityController));

/**
 * @route GET /api/opportunities/upcoming
 * @desc Get upcoming opportunities
 * @access Public
 */
router.get('/upcoming', opportunityController.getUpcomingOpportunities.bind(opportunityController));

/**
 * @route GET /api/opportunities/:id
 * @desc Get opportunity by ID
 * @access Public
 */
router.get('/:id', opportunityController.getOpportunityById.bind(opportunityController));

/**
 * @route POST /api/opportunities
 * @desc Create a new opportunity
 * @access Private (Admin)
 */
router.post('/', authenticate, opportunityController.createOpportunity.bind(opportunityController));

/**
 * @route PUT /api/opportunities/:id
 * @desc Update an opportunity
 * @access Private (Admin)
 */
router.put('/:id', authenticate, opportunityController.updateOpportunity.bind(opportunityController));

/**
 * @route DELETE /api/opportunities/:id
 * @desc Delete an opportunity
 * @access Private (Admin)
 */
router.delete('/:id', authenticate, opportunityController.deleteOpportunity.bind(opportunityController));

module.exports = router;