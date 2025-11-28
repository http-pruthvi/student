const express = require('express');
const AIController = require('../controllers/aiController');
const { authenticate } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');

const router = express.Router();
const aiController = new AIController();

// Rate limiting for AI endpoints
const aiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Limit each IP to 20 requests per windowMs
  message: {
    success: false,
    error: 'Too many AI requests, please try again later'
  }
});

// Apply rate limiting to all AI routes
router.use(aiRateLimit);

/**
 * @route POST /api/ai/query
 * @desc Process AI query
 * @access Private
 */
router.post('/query', authenticate, aiController.processQuery.bind(aiController));

/**
 * @route GET /api/ai/health
 * @desc Get AI service health status
 * @access Public
 */
router.get('/health', aiController.getHealth.bind(aiController));

/**
 * @route GET /api/ai/cache/stats
 * @desc Get cache statistics
 * @access Private (Admin)
 */
router.get('/cache/stats', authenticate, aiController.getCacheStats.bind(aiController));

/**
 * @route DELETE /api/ai/cache
 * @desc Clear cache
 * @access Private (Admin)
 */
router.delete('/cache', authenticate, aiController.clearCache.bind(aiController));

/**
 * @route POST /api/ai/rag/ingest
 * @desc Ingest NEP 2020 documents into RAG system
 * @access Private (Admin)
 */
router.post('/rag/ingest', authenticate, aiController.ingestNEPDocuments.bind(aiController));

/**
 * @route GET /api/ai/rag/stats
 * @desc Get RAG service statistics
 * @access Private (Admin)
 */
router.get('/rag/stats', authenticate, aiController.getRAGStats.bind(aiController));

/**
 * @route POST /api/ai/rag/reinitialize
 * @desc Reinitialize RAG service
 * @access Private (Admin)
 */
router.post('/rag/reinitialize', authenticate, aiController.reinitializeRAG.bind(aiController));

module.exports = router;