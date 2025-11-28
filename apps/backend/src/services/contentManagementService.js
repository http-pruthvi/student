const Course = require('../models/Course');
const Category = require('../models/Category');
const Tag = require('../models/Tag');
const fileUploadService = require('./fileUploadService');
const { pgPool } = require('../config/database');

class ContentManagementService {
  // Course management methods
  async createCourse(courseData, createdBy) {
    try {
      const course = await Course.create({
        ...courseData,
        createdBy
      });

      // Add tags if provided
      if (courseData.tags && courseData.tags.length > 0) {
        await this.updateCourseTags(course.id, courseData.tags);
      }

      return course;
    } catch (error) {
      throw new Error(`Failed to create course: ${error.message}`);
    }
  }

  async getCourse(id, includeModules = true) {
    try {
      const course = await Course.findById(id);
      if (!course) {
        return null;
      }

      // Add tags
      course.tags = await Tag.getTagsByCourseId(id);

      return course;
    } catch (error) {
      throw new Error(`Failed to get course: ${error.message}`);
    }
  }

  async getCourses(filters = {}) {
    try {
      const courses = await Course.findAll(filters);
      
      // Add tags for each course if requested
      if (filters.includeTags) {
        for (const course of courses) {
          course.tags = await Tag.getTagsByCourseId(course.id);
        }
      }

      return courses;
    } catch (error) {
      throw new Error(`Failed to get courses: ${error.message}`);
    }
  }

  async updateCourse(id, updateData) {
    try {
      const course = await Course.update(id, updateData);
      if (!course) {
        return null;
      }

      // Update tags if provided
      if (updateData.tags !== undefined) {
        await this.updateCourseTags(id, updateData.tags);
      }

      return course;
    } catch (error) {
      throw new Error(`Failed to update course: ${error.message}`);
    }
  }

  async deleteCourse(id) {
    try {
      return await Course.delete(id);
    } catch (error) {
      throw new Error(`Failed to delete course: ${error.message}`);
    }
  }

  async publishCourse(id) {
    try {
      const course = await Course.update(id, { isPublished: true });
      if (!course) {
        throw new Error('Course not found');
      }

      // Validate course has required content before publishing
      const modules = await Course.getModulesByCourseId(id);
      if (modules.length === 0) {
        throw new Error('Cannot publish course without modules');
      }

      return course;
    } catch (error) {
      throw new Error(`Failed to publish course: ${error.message}`);
    }
  }

  async unpublishCourse(id) {
    try {
      return await Course.update(id, { isPublished: false });
    } catch (error) {
      throw new Error(`Failed to unpublish course: ${error.message}`);
    }
  }

  // Module management methods
  async createModule(moduleData) {
    try {
      return await Course.createModule(moduleData);
    } catch (error) {
      throw new Error(`Failed to create module: ${error.message}`);
    }
  }

  async getModulesByCourse(courseId) {
    try {
      return await Course.getModulesByCourseId(courseId);
    } catch (error) {
      throw new Error(`Failed to get modules: ${error.message}`);
    }
  }

  async updateModule(id, updateData) {
    try {
      return await Course.updateModule(id, updateData);
    } catch (error) {
      throw new Error(`Failed to update module: ${error.message}`);
    }
  }

  async deleteModule(id) {
    try {
      return await Course.deleteModule(id);
    } catch (error) {
      throw new Error(`Failed to delete module: ${error.message}`);
    }
  }

  async reorderModules(courseId, moduleOrders) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      for (const { moduleId, order } of moduleOrders) {
        await client.query(
          'UPDATE course_modules SET order_index = $1, updated_at = NOW() WHERE id = $2 AND course_id = $3',
          [order, moduleId, courseId]
        );
      }

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw new Error(`Failed to reorder modules: ${error.message}`);
    } finally {
      client.release();
    }
  }

  // Category management methods
  async createCategory(categoryData) {
    try {
      return await Category.create(categoryData);
    } catch (error) {
      throw new Error(`Failed to create category: ${error.message}`);
    }
  }

  async getCategories(filters = {}) {
    try {
      return await Category.findAll(filters);
    } catch (error) {
      throw new Error(`Failed to get categories: ${error.message}`);
    }
  }

  async getCategoryHierarchy() {
    try {
      return await Category.getHierarchy();
    } catch (error) {
      throw new Error(`Failed to get category hierarchy: ${error.message}`);
    }
  }

  async updateCategory(id, updateData) {
    try {
      return await Category.update(id, updateData);
    } catch (error) {
      throw new Error(`Failed to update category: ${error.message}`);
    }
  }

  async deleteCategory(id) {
    try {
      return await Category.delete(id);
    } catch (error) {
      throw new Error(`Failed to delete category: ${error.message}`);
    }
  }

  // Tag management methods
  async createTag(tagData) {
    try {
      return await Tag.create(tagData);
    } catch (error) {
      throw new Error(`Failed to create tag: ${error.message}`);
    }
  }

  async getTags(filters = {}) {
    try {
      return await Tag.findAll(filters);
    } catch (error) {
      throw new Error(`Failed to get tags: ${error.message}`);
    }
  }

  async getPopularTags(limit = 20) {
    try {
      return await Tag.getPopularTags(limit);
    } catch (error) {
      throw new Error(`Failed to get popular tags: ${error.message}`);
    }
  }

  async updateTag(id, updateData) {
    try {
      return await Tag.update(id, updateData);
    } catch (error) {
      throw new Error(`Failed to update tag: ${error.message}`);
    }
  }

  async deleteTag(id) {
    try {
      return await Tag.delete(id);
    } catch (error) {
      throw new Error(`Failed to delete tag: ${error.message}`);
    }
  }

  async updateCourseTags(courseId, tagNames) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      // Remove existing tags
      await client.query('DELETE FROM course_tags WHERE course_id = $1', [courseId]);

      // Add new tags
      for (const tagName of tagNames) {
        // Find or create tag
        let tag = await Tag.findByName(tagName);
        if (!tag) {
          tag = await Tag.create({ name: tagName });
        }

        // Associate with course
        await Tag.addTagToCourse(courseId, tag.id);
      }

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // File management methods
  async uploadCourseFile(file, type, userId, courseId, moduleId = null) {
    try {
      const metadata = {
        courseId,
        moduleId,
        uploadContext: 'course_content'
      };

      const uploadResult = await fileUploadService.uploadFile(file, type, userId, metadata);

      // Store file reference in database
      const query = `
        INSERT INTO course_files (
          course_id, module_id, file_name, file_path, file_type, 
          file_size, mime_type, uploaded_by, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        RETURNING *
      `;

      const values = [
        courseId,
        moduleId,
        uploadResult.originalName,
        uploadResult.path,
        type,
        uploadResult.size,
        uploadResult.mimeType,
        userId
      ];

      const result = await pgPool.query(query, values);
      
      return {
        ...uploadResult,
        id: result.rows[0].id
      };
    } catch (error) {
      throw new Error(`Failed to upload course file: ${error.message}`);
    }
  }

  async getCourseFiles(courseId, moduleId = null) {
    try {
      let query = 'SELECT * FROM course_files WHERE course_id = $1';
      const values = [courseId];

      if (moduleId) {
        query += ' AND module_id = $2';
        values.push(moduleId);
      }

      query += ' ORDER BY created_at DESC';

      const result = await pgPool.query(query, values);
      return result.rows.map(row => ({
        id: row.id,
        courseId: row.course_id,
        moduleId: row.module_id,
        fileName: row.file_name,
        filePath: row.file_path,
        fileType: row.file_type,
        fileSize: row.file_size,
        mimeType: row.mime_type,
        url: `/uploads/${row.file_path}`,
        uploadedBy: row.uploaded_by,
        createdAt: row.created_at
      }));
    } catch (error) {
      throw new Error(`Failed to get course files: ${error.message}`);
    }
  }

  async deleteCourseFile(fileId) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      // Get file info
      const fileResult = await client.query('SELECT * FROM course_files WHERE id = $1', [fileId]);
      if (fileResult.rows.length === 0) {
        throw new Error('File not found');
      }

      const file = fileResult.rows[0];

      // Delete physical file
      await fileUploadService.deleteFile(file.file_path);

      // Delete database record
      await client.query('DELETE FROM course_files WHERE id = $1', [fileId]);

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw new Error(`Failed to delete course file: ${error.message}`);
    } finally {
      client.release();
    }
  }

  // Search and filtering methods
  async searchContent(query, filters = {}) {
    try {
      const searchFilters = {
        ...filters,
        search: query
      };

      const courses = await this.getCourses(searchFilters);
      
      // Also search in modules if needed
      let modules = [];
      if (filters.includeModules) {
        const moduleQuery = `
          SELECT m.*, c.title as course_title
          FROM course_modules m
          JOIN courses c ON m.course_id = c.id
          WHERE (m.title ILIKE $1 OR m.description ILIKE $1 OR m.content ILIKE $1)
          AND c.is_published = true
          ORDER BY m.created_at DESC
          LIMIT 50
        `;
        
        const moduleResult = await pgPool.query(moduleQuery, [`%${query}%`]);
        modules = moduleResult.rows;
      }

      return {
        courses,
        modules,
        totalResults: courses.length + modules.length
      };
    } catch (error) {
      throw new Error(`Failed to search content: ${error.message}`);
    }
  }

  async getContentStats() {
    try {
      const stats = await pgPool.query(`
        SELECT 
          (SELECT COUNT(*) FROM courses) as total_courses,
          (SELECT COUNT(*) FROM courses WHERE is_published = true) as published_courses,
          (SELECT COUNT(*) FROM course_modules) as total_modules,
          (SELECT COUNT(*) FROM categories WHERE is_active = true) as active_categories,
          (SELECT COUNT(*) FROM tags WHERE is_active = true) as active_tags,
          (SELECT COUNT(*) FROM course_files) as total_files,
          (SELECT SUM(file_size) FROM course_files) as total_file_size
      `);

      return {
        totalCourses: parseInt(stats.rows[0].total_courses),
        publishedCourses: parseInt(stats.rows[0].published_courses),
        totalModules: parseInt(stats.rows[0].total_modules),
        activeCategories: parseInt(stats.rows[0].active_categories),
        activeTags: parseInt(stats.rows[0].active_tags),
        totalFiles: parseInt(stats.rows[0].total_files),
        totalFileSize: parseInt(stats.rows[0].total_file_size || 0)
      };
    } catch (error) {
      throw new Error(`Failed to get content stats: ${error.message}`);
    }
  }
}

module.exports = new ContentManagementService();