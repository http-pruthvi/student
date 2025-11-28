const express = require('express');
const router = express.Router();
const resourceController = require('../controllers/resourceController');
const { authenticate } = require('../middleware/auth');

// Public routes
router.get('/', resourceController.getResources);
router.get('/categories', resourceController.getResourceCategories);
router.get('/types', resourceController.getResourceTypes);
router.get('/:id', resourceController.getResourceById);

// Admin routes (require admin authentication)
router.post('/', authenticate, resourceController.createResource);
router.put('/:id', authenticate, resourceController.updateResource);
router.delete('/:id', authenticate, resourceController.deleteResource);

module.exports = router;