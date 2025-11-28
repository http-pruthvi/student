const contentManagementService = require('../services/contentManagementService');
const { validateRequest } = require('../utils/validation');
const Joi = require('joi');

// Validation schemas
const courseSchema = Joi.object({
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().min(10).max(2000).required(),
  category: Joi.string().min(2).max(100).required(),
  difficulty: Joi.string().valid('beginner', 'intermediate', 'advanced').required(),
  duration: Joi.number().integer().min(1).max(10000).required(),
  prerequisites: Joi.array().items(Joi.string()).default([]),
  skills: Joi.array().items(Joi.string()).default([]),
  language: Joi.string().min(2).max(10).default('en'),
  tags: Joi.array().items(Joi.string()).default([]),
  price: Joi.number().min(0).default(0),
  thumbnailUrl: Joi.string().uri().allow('').default('')
});

const moduleSchema = Joi.object({
  courseId: Joi.string().uuid().required(),
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().max(1000).default(''),
  type: Joi.string().valid('video', 'text', 'quiz', 'interactive', 'pdf').required(),
  content: Joi.string().allow('').default(''),
  contentUrl: Joi.string().uri().allow('').default(''),
  duration: Joi.number().integer().min(0).default(0),
  order: Joi.number().integer().min(1).required()
});

const categorySchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().max(500).default(''),
  parentId: Joi.string().uuid().allow(null).default(null),
  iconUrl: Joi.string().uri().allow('').default(''),
  color: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).default('#6B7280'),
  sortOrder: Joi.number().integer().min(0).default(0)
});

const tagSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  description: Joi.string().max(200).default(''),
  color: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).default('#6B7280')
});

class ContentController {
  // =========================
  // Course Endpoints
  // =========================
  async createCourse(req, res) {
    try {
      const validationError = validateRequest(req.body, courseSchema);
      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const course = await contentManagementService.createCourse(req.body, req.user.id);
      res.status(201).json({ success: true, data: course });
    } catch (error) {
      console.error('Create course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getCourse(req, res) {
    try {
      const { id } = req.params;
      const includeModules = req.query.includeModules !== 'false';

      const course = await contentManagementService.getCourse(id, includeModules);
      if (!course) {
        return res.status(404).json({ success: false, error: 'Course not found' });
      }

      res.json({ success: true, data: course });
    } catch (error) {
      console.error('Get course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getCourses(req, res) {
    try {
      const filters = {
        category: req.query.category,
        difficulty: req.query.difficulty,
        language: req.query.language,
        search: req.query.search,
        tags: req.query.tags ? req.query.tags.split(',') : undefined,
        isPublished: req.query.published !== undefined ? req.query.published === 'true' : undefined,
        sortBy: req.query.sortBy,
        sortOrder: req.query.sortOrder,
        limit: req.query.limit ? parseInt(req.query.limit) : undefined,
        offset: req.query.offset ? parseInt(req.query.offset) : undefined,
        includeTags: req.query.includeTags === 'true'
      };

      const courses = await contentManagementService.getCourses(filters);

      res.json({
        success: true,
        data: courses,
        pagination: {
          limit: filters.limit,
          offset: filters.offset,
          total: courses.length
        }
      });
    } catch (error) {
      console.error('Get courses error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async updateCourse(req, res) {
    try {
      const { id } = req.params;
      const validationError = validateRequest(
        req.body,
        courseSchema.fork(Object.keys(courseSchema.describe().keys), (schema) => schema.optional())
      );

      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const course = await contentManagementService.updateCourse(id, req.body);
      if (!course) {
        return res.status(404).json({ success: false, error: 'Course not found' });
      }

      res.json({ success: true, data: course });
    } catch (error) {
      console.error('Update course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async deleteCourse(req, res) {
    try {
      const { id } = req.params;
      const deleted = await contentManagementService.deleteCourse(id);

      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Course not found' });
      }

      res.json({ success: true, message: 'Course deleted successfully' });
    } catch (error) {
      console.error('Delete course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async publishCourse(req, res) {
    try {
      const { id } = req.params;
      const course = await contentManagementService.publishCourse(id);

      res.json({
        success: true,
        data: course,
        message: 'Course published successfully'
      });
    } catch (error) {
      console.error('Publish course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async unpublishCourse(req, res) {
    try {
      const { id } = req.params;
      const course = await contentManagementService.unpublishCourse(id);

      res.json({
        success: true,
        data: course,
        message: 'Course unpublished successfully'
      });
    } catch (error) {
      console.error('Unpublish course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // =========================
  // Module Endpoints
  // =========================
  async createModule(req, res) {
    try {
      const validationError = validateRequest(req.body, moduleSchema);
      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const module = await contentManagementService.createModule(req.body);
      res.status(201).json({ success: true, data: module });
    } catch (error) {
      console.error('Create module error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getModules(req, res) {
    try {
      const { courseId } = req.params;
      const modules = await contentManagementService.getModulesByCourse(courseId);

      res.json({ success: true, data: modules });
    } catch (error) {
      console.error('Get modules error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async updateModule(req, res) {
    try {
      const { id } = req.params;
      const validationError = validateRequest(
        req.body,
        moduleSchema.fork(Object.keys(moduleSchema.describe().keys), (schema) => schema.optional())
      );

      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const module = await contentManagementService.updateModule(id, req.body);
      if (!module) {
        return res.status(404).json({ success: false, error: 'Module not found' });
      }

      res.json({ success: true, data: module });
    } catch (error) {
      console.error('Update module error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async deleteModule(req, res) {
    try {
      const { id } = req.params;
      const deleted = await contentManagementService.deleteModule(id);

      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Module not found' });
      }

      res.json({ success: true, message: 'Module deleted successfully' });
    } catch (error) {
      console.error('Delete module error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Search and stats methods
  async searchContent(req, res) {
    try {
      const { q: query } = req.query;
      const filters = {
        category: req.query.category,
        difficulty: req.query.difficulty
      };

      if (!query) {
        return res.status(400).json({ success: false, error: 'Search query is required' });
      }

      const results = await contentManagementService.searchContent(query, filters);
      res.json({ success: true, data: results });
    } catch (error) {
      console.error('Search content error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getContentStats(req, res) {
    try {
      const stats = await contentManagementService.getContentStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Get content stats error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Category methods
  async createCategory(req, res) {
    try {
      const validationError = validateRequest(req.body, categorySchema);
      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const category = await contentManagementService.createCategory(req.body);
      res.status(201).json({ success: true, data: category });
    } catch (error) {
      console.error('Create category error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getCategories(req, res) {
    try {
      const filters = {
        parentId: req.query.parentId,
        includeChildren: req.query.includeChildren === 'true'
      };

      const categories = await contentManagementService.getCategories(filters);
      res.json({ success: true, data: categories });
    } catch (error) {
      console.error('Get categories error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getCategoryHierarchy(req, res) {
    try {
      const hierarchy = await contentManagementService.getCategoryHierarchy();
      res.json({ success: true, data: hierarchy });
    } catch (error) {
      console.error('Get category hierarchy error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const validationError = validateRequest(
        req.body,
        categorySchema.fork(Object.keys(categorySchema.describe().keys), (schema) => schema.optional())
      );

      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const category = await contentManagementService.updateCategory(id, req.body);
      if (!category) {
        return res.status(404).json({ success: false, error: 'Category not found' });
      }

      res.json({ success: true, data: category });
    } catch (error) {
      console.error('Update category error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async deleteCategory(req, res) {
    try {
      const { id } = req.params;
      const deleted = await contentManagementService.deleteCategory(id);

      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Category not found' });
      }

      res.json({ success: true, message: 'Category deleted successfully' });
    } catch (error) {
      console.error('Delete category error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Tag methods
  async createTag(req, res) {
    try {
      const validationError = validateRequest(req.body, tagSchema);
      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const tag = await contentManagementService.createTag(req.body);
      res.status(201).json({ success: true, data: tag });
    } catch (error) {
      console.error('Create tag error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getTags(req, res) {
    try {
      const filters = {
        search: req.query.search
      };

      const tags = await contentManagementService.getTags(filters);
      res.json({ success: true, data: tags });
    } catch (error) {
      console.error('Get tags error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getPopularTags(req, res) {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit) : 20;
      const tags = await contentManagementService.getPopularTags(limit);
      res.json({ success: true, data: tags });
    } catch (error) {
      console.error('Get popular tags error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async updateTag(req, res) {
    try {
      const { id } = req.params;
      const validationError = validateRequest(
        req.body,
        tagSchema.fork(Object.keys(tagSchema.describe().keys), (schema) => schema.optional())
      );

      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const tag = await contentManagementService.updateTag(id, req.body);
      if (!tag) {
        return res.status(404).json({ success: false, error: 'Tag not found' });
      }

      res.json({ success: true, data: tag });
    } catch (error) {
      console.error('Update tag error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async deleteTag(req, res) {
    try {
      const { id } = req.params;
      const deleted = await contentManagementService.deleteTag(id);

      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Tag not found' });
      }

      res.json({ success: true, message: 'Tag deleted successfully' });
    } catch (error) {
      console.error('Delete tag error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Course methods
  async getCourse(req, res) {
    try {
      const { id } = req.params;
      const includeModules = req.query.includeModules !== 'false';

      const course = await contentManagementService.getCourse(id, includeModules);
      if (!course) {
        return res.status(404).json({ success: false, error: 'Course not found' });
      }

      res.json({ success: true, data: course });
    } catch (error) {
      console.error('Get course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getCourses(req, res) {
    try {
      const filters = {
        category: req.query.category,
        difficulty: req.query.difficulty,
        language: req.query.language,
        search: req.query.search,
        tags: req.query.tags ? req.query.tags.split(',') : undefined,
        isPublished: req.query.published !== undefined ? req.query.published === 'true' : undefined,
        sortBy: req.query.sortBy,
        sortOrder: req.query.sortOrder,
        limit: req.query.limit ? parseInt(req.query.limit) : undefined,
        offset: req.query.offset ? parseInt(req.query.offset) : undefined,
        includeTags: req.query.includeTags === 'true'
      };

      const courses = await contentManagementService.getCourses(filters);

      res.json({
        success: true,
        data: courses,
        pagination: {
          limit: filters.limit,
          offset: filters.offset,
          total: courses.length
        }
      });
    } catch (error) {
      console.error('Get courses error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async createCourse(req, res) {
    try {
      const validationError = validateRequest(req.body, courseSchema);
      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const course = await contentManagementService.createCourse(req.body, req.user.id);
      res.status(201).json({ success: true, data: course });
    } catch (error) {
      console.error('Create course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async updateCourse(req, res) {
    try {
      const { id } = req.params;
      const validationError = validateRequest(
        req.body,
        courseSchema.fork(Object.keys(courseSchema.describe().keys), (schema) => schema.optional())
      );

      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const course = await contentManagementService.updateCourse(id, req.body);
      if (!course) {
        return res.status(404).json({ success: false, error: 'Course not found' });
      }

      res.json({ success: true, data: course });
    } catch (error) {
      console.error('Update course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async deleteCourse(req, res) {
    try {
      const { id } = req.params;
      const deleted = await contentManagementService.deleteCourse(id);

      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Course not found' });
      }

      res.json({ success: true, message: 'Course deleted successfully' });
    } catch (error) {
      console.error('Delete course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async publishCourse(req, res) {
    try {
      const { id } = req.params;
      const course = await contentManagementService.publishCourse(id);

      res.json({
        success: true,
        data: course,
        message: 'Course published successfully'
      });
    } catch (error) {
      console.error('Publish course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async unpublishCourse(req, res) {
    try {
      const { id } = req.params;
      const course = await contentManagementService.unpublishCourse(id);

      res.json({
        success: true,
        data: course,
        message: 'Course unpublished successfully'
      });
    } catch (error) {
      console.error('Unpublish course error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async createModule(req, res) {
    try {
      const validationError = validateRequest(req.body, moduleSchema);
      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const module = await contentManagementService.createModule(req.body);
      res.status(201).json({ success: true, data: module });
    } catch (error) {
      console.error('Create module error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async updateModule(req, res) {
    try {
      const { id } = req.params;
      const validationError = validateRequest(
        req.body,
        moduleSchema.fork(Object.keys(moduleSchema.describe().keys), (schema) => schema.optional())
      );

      if (validationError) {
        return res.status(400).json({ success: false, error: validationError });
      }

      const module = await contentManagementService.updateModule(id, req.body);
      if (!module) {
        return res.status(404).json({ success: false, error: 'Module not found' });
      }

      res.json({ success: true, data: module });
    } catch (error) {
      console.error('Update module error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async reorderModules(req, res) {
    try {
      const { courseId } = req.params;
      const { moduleOrders } = req.body;

      // Validate input
      if (!Array.isArray(moduleOrders)) {
        return res.status(400).json({ success: false, error: 'moduleOrders must be an array' });
      }

      const result = await contentManagementService.reorderModules(courseId, moduleOrders);
      
      res.json({ success: true, message: 'Modules reordered successfully', data: result });
    } catch (error) {
      console.error('Reorder modules error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new ContentController();
