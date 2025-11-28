const express = require('express');
const DeveloperToolController = require('../controllers/developerToolController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const developerToolController = new DeveloperToolController();

/**
 * @route GET /api/developer-tools/featured
 * @desc Get featured developer tools
 * @access Public
 */
router.get('/featured', developerToolController.getFeaturedTools.bind(developerToolController));

/**
 * @route GET /api/developer-tools/category/:category
 * @desc Get developer tools by category
 * @access Public
 */
router.get('/category/:category', developerToolController.getToolsByCategory.bind(developerToolController));

/**
 * @route GET /api/developer-tools
 * @desc Get all developer tools with filters
 * @access Public
 */
router.get('/', developerToolController.getAllTools.bind(developerToolController));

/**
 * @route GET /api/developer-tools/:id
 * @desc Get developer tool by ID
 * @access Public
 */
router.get('/:id', developerToolController.getToolById.bind(developerToolController));

/**
 * @route POST /api/developer-tools
 * @desc Create a new developer tool
 * @access Private (Admin)
 */
router.post('/', authenticate, developerToolController.createTool.bind(developerToolController));

/**
 * @route PUT /api/developer-tools/:id
 * @desc Update a developer tool
 * @access Private (Admin)
 */
router.put('/:id', authenticate, developerToolController.updateTool.bind(developerToolController));

/**
 * @route DELETE /api/developer-tools/:id
 * @desc Delete a developer tool
 * @access Private (Admin)
 */
router.delete('/:id', authenticate, developerToolController.deleteTool.bind(developerToolController));

module.exports = router;