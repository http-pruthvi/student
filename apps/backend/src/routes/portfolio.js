const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const portfolioController = require('../controllers/portfolioController');

const router = express.Router();

// Portfolio routes
router.get('/', authenticate, portfolioController.getPortfolio);
router.post('/', authenticate, portfolioController.createPortfolio);
router.put('/:id', authenticate, portfolioController.updatePortfolio);
router.delete('/:id', authenticate, portfolioController.deletePortfolio);

// Public portfolio routes
router.get('/public/:id', portfolioController.getPublicPortfolio);
router.get('/public', portfolioController.getPublicPortfolios);

module.exports = router;