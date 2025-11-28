const AIService = require('../services/aiService');
const { validateQuery } = require('../utils/validation');

class AIController {
  constructor() {
    this.aiService = new AIService();
  }

  /**
   * Process AI query
   */
  async processQuery(req, res) {
    try {
      const { query, context } = req.body;

      // Validate input
      const validation = validateQuery({ query, context });
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: validation.errors
        });
      }

      // Add user profile to context if available
      const options = {
        ...context,
        userProfile: req.user ? {
          academicLevel: req.user.academicLevel,
          subjects: req.user.subjects,
          careerAspirations: req.user.careerAspirations,
          skills: req.user.skills,
          preferredLanguage: req.user.preferredLanguage
        } : null
      };

      // Process query
      const result = await this.aiService.processQuery(query, options);

      res.json({
        success: true,
        data: result
      });

    } catch (error) {
      console.error('AI Controller Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get AI service health status
   */
  async getHealth(req, res) {
    try {
      const health = await this.aiService.healthCheck();
      
      const statusCode = health.status === 'healthy' ? 200 : 503;
      res.status(statusCode).json({
        success: health.status === 'healthy',
        data: health
      });

    } catch (error) {
      console.error('AI Health Check Error:', error);
      res.status(503).json({
        success: false,
        error: 'Health check failed',
        details: error.message
      });
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats(req, res) {
    try {
      const stats = this.aiService.getCacheStats();
      
      res.json({
        success: true,
        data: stats
      });

    } catch (error) {
      console.error('Cache Stats Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Clear cache (admin only)
   */
  clearCache(req, res) {
    try {
      this.aiService.clearCache();
      
      res.json({
        success: true,
        message: 'Cache cleared successfully'
      });

    } catch (error) {
      console.error('Clear Cache Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Ingest NEP 2020 documents into RAG system
   */
  async ingestNEPDocuments(req, res) {
    try {
      const { contentPath } = req.body;
      
      const result = await this.aiService.ingestNEPDocuments(contentPath);
      
      res.json({
        success: true,
        data: result,
        message: 'NEP 2020 documents ingested successfully'
      });

    } catch (error) {
      console.error('NEP Ingestion Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get RAG service statistics
   */
  async getRAGStats(req, res) {
    try {
      const stats = await this.aiService.getRAGStats();
      
      res.json({
        success: true,
        data: stats
      });

    } catch (error) {
      console.error('RAG Stats Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Reinitialize RAG service
   */
  async reinitializeRAG(req, res) {
    try {
      const success = await this.aiService.reinitializeRAG();
      
      if (success) {
        res.json({
          success: true,
          message: 'RAG service reinitialized successfully'
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to reinitialize RAG service'
        });
      }

    } catch (error) {
      console.error('RAG Reinitialization Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
}

module.exports = AIController;