const Opportunity = require('../models/Opportunity');

class OpportunityController {
  /**
   * Get all opportunities with filters
   */
  async getAllOpportunities(req, res) {
    try {
      const {
        type,
        category,
        status,
        is_featured,
        search,
        upcoming_only,
        limit = 20,
        offset = 0
      } = req.query;

      const filters = {
        type,
        category,
        status,
        is_featured: is_featured ? is_featured === 'true' : undefined,
        search,
        upcoming_only: upcoming_only ? upcoming_only === 'true' : undefined,
        limit: parseInt(limit),
        offset: parseInt(offset)
      };

      const opportunities = await Opportunity.findAll(filters);

      res.json({
        success: true,
        data: opportunities.map(opp => opp.toJSON())
      });
    } catch (error) {
      console.error('Get Opportunities Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get opportunity by ID
   */
  async getOpportunityById(req, res) {
    try {
      const { id } = req.params;

      const opportunity = await Opportunity.findById(id);
      if (!opportunity) {
        return res.status(404).json({
          success: false,
          error: 'Opportunity not found'
        });
      }

      res.json({
        success: true,
        data: opportunity.toJSON()
      });
    } catch (error) {
      console.error('Get Opportunity Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Create a new opportunity (admin only)
   */
  async createOpportunity(req, res) {
    try {
      // In a real implementation, you would check for admin permissions here
      // For now, we'll allow creation for demonstration purposes
      
      const opportunityData = req.body;
      
      // Validate required fields
      if (!opportunityData.title || !opportunityData.type) {
        return res.status(400).json({
          success: false,
          error: 'Title and type are required'
        });
      }

      const opportunity = await Opportunity.create(opportunityData);

      res.status(201).json({
        success: true,
        data: opportunity.toJSON()
      });
    } catch (error) {
      console.error('Create Opportunity Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Update an opportunity (admin only)
   */
  async updateOpportunity(req, res) {
    try {
      const { id } = req.params;
      
      // In a real implementation, you would check for admin permissions here
      
      const opportunity = await Opportunity.findById(id);
      if (!opportunity) {
        return res.status(404).json({
          success: false,
          error: 'Opportunity not found'
        });
      }

      const updatedOpportunity = await Opportunity.update(id, req.body);

      res.json({
        success: true,
        data: updatedOpportunity.toJSON()
      });
    } catch (error) {
      console.error('Update Opportunity Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Delete an opportunity (admin only)
   */
  async deleteOpportunity(req, res) {
    try {
      const { id } = req.params;
      
      // In a real implementation, you would check for admin permissions here
      
      const opportunity = await Opportunity.findById(id);
      if (!opportunity) {
        return res.status(404).json({
          success: false,
          error: 'Opportunity not found'
        });
      }

      await Opportunity.delete(id);

      res.json({
        success: true,
        message: 'Opportunity deleted successfully'
      });
    } catch (error) {
      console.error('Delete Opportunity Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get featured opportunities
   */
  async getFeaturedOpportunities(req, res) {
    try {
      const { limit = 5 } = req.query;
      const opportunities = await Opportunity.getFeatured(parseInt(limit));

      res.json({
        success: true,
        data: opportunities.map(opp => opp.toJSON())
      });
    } catch (error) {
      console.error('Get Featured Opportunities Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get upcoming opportunities
   */
  async getUpcomingOpportunities(req, res) {
    try {
      const { limit = 10 } = req.query;
      const opportunities = await Opportunity.getUpcoming(parseInt(limit));

      res.json({
        success: true,
        data: opportunities.map(opp => opp.toJSON())
      });
    } catch (error) {
      console.error('Get Upcoming Opportunities Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
}

module.exports = OpportunityController;