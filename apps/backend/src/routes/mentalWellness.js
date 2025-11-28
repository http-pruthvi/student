const express = require('express');
const MentalWellnessController = require('../controllers/mentalWellnessController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const mentalWellnessController = new MentalWellnessController();

/**
 * @route POST /api/mental-wellness
 * @desc Create a new mental wellness entry
 * @access Private
 */
router.post('/', authenticate, mentalWellnessController.createEntry.bind(mentalWellnessController));

/**
 * @route GET /api/mental-wellness/stats
 * @desc Get mood statistics
 * @access Private
 */
router.get('/stats', authenticate, mentalWellnessController.getMoodStats.bind(mentalWellnessController));

/**
 * @route GET /api/mental-wellness/trends
 * @desc Get mood trends
 * @access Private
 */
router.get('/trends', authenticate, mentalWellnessController.getMoodTrends.bind(mentalWellnessController));

/**
 * @route GET /api/mental-wellness
 * @desc Get all mental wellness entries for the current user
 * @access Private
 */
router.get('/', authenticate, mentalWellnessController.getUserEntries.bind(mentalWellnessController));

/**
 * @route GET /api/mental-wellness/:id
 * @desc Get mental wellness entry by ID
 * @access Private
 */
router.get('/:id', authenticate, mentalWellnessController.getEntryById.bind(mentalWellnessController));

/**
 * @route PUT /api/mental-wellness/:id
 * @desc Update a mental wellness entry
 * @access Private
 */
router.put('/:id', authenticate, mentalWellnessController.updateEntry.bind(mentalWellnessController));

/**
 * @route DELETE /api/mental-wellness/:id
 * @desc Delete a mental wellness entry
 * @access Private
 */
router.delete('/:id', authenticate, mentalWellnessController.deleteEntry.bind(mentalWellnessController));

module.exports = router;