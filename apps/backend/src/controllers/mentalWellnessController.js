const MentalWellness = require('../models/MentalWellness');

class MentalWellnessController {
  /**
   * Create a new mental wellness entry
   */
  async createEntry(req, res) {
    try {
      const userId = req.user.id;
      
      const wellnessData = {
        user_id: userId,
        ...req.body
      };

      // Validate required fields
      if (wellnessData.mood === undefined || wellnessData.stress_level === undefined) {
        return res.status(400).json({
          success: false,
          error: 'Mood and stress level are required'
        });
      }

      // Validate mood and stress level range
      if (wellnessData.mood < 1 || wellnessData.mood > 10) {
        return res.status(400).json({
          success: false,
          error: 'Mood must be between 1 and 10'
        });
      }

      if (wellnessData.stress_level < 1 || wellnessData.stress_level > 10) {
        return res.status(400).json({
          success: false,
          error: 'Stress level must be between 1 and 10'
        });
      }

      const entry = await MentalWellness.create(wellnessData);

      res.status(201).json({
        success: true,
        data: entry.toJSON()
      });
    } catch (error) {
      console.error('Create Mental Wellness Entry Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get all mental wellness entries for the current user
   */
  async getUserEntries(req, res) {
    try {
      const userId = req.user.id;
      const {
        start_date,
        end_date,
        limit = 20,
        offset = 0
      } = req.query;

      const filters = {
        start_date,
        end_date,
        limit: parseInt(limit),
        offset: parseInt(offset)
      };

      const entries = await MentalWellness.findByUserId(userId, filters);

      res.json({
        success: true,
        data: entries.map(entry => entry.toJSON())
      });
    } catch (error) {
      console.error('Get User Mental Wellness Entries Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get mental wellness entry by ID
   */
  async getEntryById(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const entry = await MentalWellness.findByIdAndUserId(id, userId);
      if (!entry) {
        return res.status(404).json({
          success: false,
          error: 'Mental wellness entry not found or access denied'
        });
      }

      res.json({
        success: true,
        data: entry.toJSON()
      });
    } catch (error) {
      console.error('Get Mental Wellness Entry Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Update a mental wellness entry
   */
  async updateEntry(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      
      // Verify entry belongs to user
      const entry = await MentalWellness.findByIdAndUserId(id, userId);
      if (!entry) {
        return res.status(404).json({
          success: false,
          error: 'Mental wellness entry not found or access denied'
        });
      }

      const updatedEntry = await MentalWellness.update(id, req.body);

      res.json({
        success: true,
        data: updatedEntry.toJSON()
      });
    } catch (error) {
      console.error('Update Mental Wellness Entry Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Delete a mental wellness entry
   */
  async deleteEntry(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      
      // Verify entry belongs to user
      const entry = await MentalWellness.findByIdAndUserId(id, userId);
      if (!entry) {
        return res.status(404).json({
          success: false,
          error: 'Mental wellness entry not found or access denied'
        });
      }

      await MentalWellness.delete(id);

      res.json({
        success: true,
        message: 'Mental wellness entry deleted successfully'
      });
    } catch (error) {
      console.error('Delete Mental Wellness Entry Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get mood statistics
   */
  async getMoodStats(req, res) {
    try {
      const userId = req.user.id;
      const { days = 30 } = req.query;
      
      const stats = await MentalWellness.getMoodStats(userId, parseInt(days));

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Get Mood Stats Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get mood trends
   */
  async getMoodTrends(req, res) {
    try {
      const userId = req.user.id;
      const { days = 7 } = req.query;
      
      const trends = await MentalWellness.getMoodTrends(userId, parseInt(days));

      res.json({
        success: true,
        data: trends
      });
    } catch (error) {
      console.error('Get Mood Trends Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
}

module.exports = MentalWellnessController;