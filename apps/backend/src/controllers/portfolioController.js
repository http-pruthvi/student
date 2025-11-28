const Portfolio = require('../models/Portfolio');
const { authenticate } = require('../middleware/auth');

class PortfolioController {
  // Get user's portfolio
  static async getPortfolio(req, res) {
    try {
      const userId = req.user.id;
      const portfolio = await Portfolio.findByUserId(userId);
      
      if (!portfolio) {
        return res.status(404).json({ 
          success: false, 
          message: 'Portfolio not found' 
        });
      }
      
      res.json({ success: true, data: portfolio });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to fetch portfolio', 
        error: error.message 
      });
    }
  }

  // Create portfolio
  static async createPortfolio(req, res) {
    try {
      const userId = req.user.id;
      const portfolioData = { ...req.body, user_id: userId };
      
      // Check if user already has a portfolio
      const existingPortfolio = await Portfolio.findByUserId(userId);
      if (existingPortfolio) {
        return res.status(400).json({ 
          success: false, 
          message: 'Portfolio already exists. Use update instead.' 
        });
      }
      
      const portfolio = await Portfolio.create(portfolioData);
      res.status(201).json({ success: true, data: portfolio });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to create portfolio', 
        error: error.message 
      });
    }
  }

  // Update portfolio
  static async updatePortfolio(req, res) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      const updateData = req.body;
      
      // Verify portfolio belongs to user
      const portfolio = await Portfolio.findById(id);
      if (!portfolio) {
        return res.status(404).json({ 
          success: false, 
          message: 'Portfolio not found' 
        });
      }
      
      if (portfolio.user_id !== userId) {
        return res.status(403).json({ 
          success: false, 
          message: 'Not authorized to update this portfolio' 
        });
      }
      
      const updatedPortfolio = await portfolio.update(updateData);
      res.json({ success: true, data: updatedPortfolio });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to update portfolio', 
        error: error.message 
      });
    }
  }

  // Delete portfolio
  static async deletePortfolio(req, res) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      
      // Verify portfolio belongs to user
      const portfolio = await Portfolio.findById(id);
      if (!portfolio) {
        return res.status(404).json({ 
          success: false, 
          message: 'Portfolio not found' 
        });
      }
      
      if (portfolio.user_id !== userId) {
        return res.status(403).json({ 
          success: false, 
          message: 'Not authorized to delete this portfolio' 
        });
      }
      
      const result = await portfolio.delete();
      if (result) {
        res.json({ success: true, message: 'Portfolio deleted successfully' });
      } else {
        res.status(500).json({ 
          success: false, 
          message: 'Failed to delete portfolio' 
        });
      }
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to delete portfolio', 
        error: error.message 
      });
    }
  }

  // Get public portfolio by ID
  static async getPublicPortfolio(req, res) {
    try {
      const { id } = req.params;
      const portfolio = await Portfolio.findById(id);
      
      if (!portfolio) {
        return res.status(404).json({ 
          success: false, 
          message: 'Portfolio not found' 
        });
      }
      
      // Check if portfolio is public
      if (!portfolio.is_public) {
        return res.status(403).json({ 
          success: false, 
          message: 'Portfolio is not public' 
        });
      }
      
      res.json({ success: true, data: portfolio });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to fetch portfolio', 
        error: error.message 
      });
    }
  }

  // Get all public portfolios
  static async getPublicPortfolios(req, res) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const portfolios = await Portfolio.getPublicPortfolios({ page, limit });
      res.json({ success: true, data: portfolios });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to fetch public portfolios', 
        error: error.message 
      });
    }
  }
}

// Export all static methods
module.exports = {
  getPortfolio: PortfolioController.getPortfolio,
  createPortfolio: PortfolioController.createPortfolio,
  updatePortfolio: PortfolioController.updatePortfolio,
  deletePortfolio: PortfolioController.deletePortfolio,
  getPublicPortfolio: PortfolioController.getPublicPortfolio,
  getPublicPortfolios: PortfolioController.getPublicPortfolios
};