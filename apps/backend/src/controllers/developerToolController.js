const DeveloperTool = require('../models/DeveloperTool');

class DeveloperToolController {
  /**
   * Get all developer tools with filters
   */
  async getAllTools(req, res) {
    try {
      const {
        category,
        is_featured,
        search,
        tag,
        limit = 20,
        offset = 0
      } = req.query;

      const filters = {
        category,
        is_featured: is_featured ? is_featured === 'true' : undefined,
        search,
        tag,
        limit: parseInt(limit),
        offset: parseInt(offset)
      };

      const tools = await DeveloperTool.findAll(filters);

      res.json({
        success: true,
        data: tools.map(tool => tool.toJSON())
      });
    } catch (error) {
      console.error('Get Developer Tools Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get tool by ID
   */
  async getToolById(req, res) {
    try {
      const { id } = req.params;

      const tool = await DeveloperTool.findById(id);
      if (!tool) {
        return res.status(404).json({
          success: false,
          error: 'Developer tool not found'
        });
      }

      res.json({
        success: true,
        data: tool.toJSON()
      });
    } catch (error) {
      console.error('Get Developer Tool Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Create a new developer tool (admin only)
   */
  async createTool(req, res) {
    try {
      // In a real implementation, you would check for admin permissions here
      // For now, we'll allow creation for demonstration purposes
      
      const toolData = req.body;
      
      // Validate required fields
      if (!toolData.title || !toolData.category) {
        return res.status(400).json({
          success: false,
          error: 'Title and category are required'
        });
      }

      const tool = await DeveloperTool.create(toolData);

      res.status(201).json({
        success: true,
        data: tool.toJSON()
      });
    } catch (error) {
      console.error('Create Developer Tool Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Update a developer tool (admin only)
   */
  async updateTool(req, res) {
    try {
      const { id } = req.params;
      
      // In a real implementation, you would check for admin permissions here
      
      const tool = await DeveloperTool.findById(id);
      if (!tool) {
        return res.status(404).json({
          success: false,
          error: 'Developer tool not found'
        });
      }

      const updatedTool = await DeveloperTool.update(id, req.body);

      res.json({
        success: true,
        data: updatedTool.toJSON()
      });
    } catch (error) {
      console.error('Update Developer Tool Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Delete a developer tool (admin only)
   */
  async deleteTool(req, res) {
    try {
      const { id } = req.params;
      
      // In a real implementation, you would check for admin permissions here
      
      const tool = await DeveloperTool.findById(id);
      if (!tool) {
        return res.status(404).json({
          success: false,
          error: 'Developer tool not found'
        });
      }

      await DeveloperTool.delete(id);

      res.json({
        success: true,
        message: 'Developer tool deleted successfully'
      });
    } catch (error) {
      console.error('Delete Developer Tool Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get featured tools
   */
  async getFeaturedTools(req, res) {
    try {
      const { limit = 6 } = req.query;
      const tools = await DeveloperTool.getFeatured(parseInt(limit));

      res.json({
        success: true,
        data: tools.map(tool => tool.toJSON())
      });
    } catch (error) {
      console.error('Get Featured Tools Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get tools by category
   */
  async getToolsByCategory(req, res) {
    try {
      const { category } = req.params;
      const { limit = 10 } = req.query;
      
      const tools = await DeveloperTool.getByCategory(category, parseInt(limit));

      res.json({
        success: true,
        data: tools.map(tool => tool.toJSON())
      });
    } catch (error) {
      console.error('Get Tools by Category Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
}

module.exports = DeveloperToolController;