const contentManagementService = require('../services/contentManagementService');
const fileUploadService = require('../services/fileUploadService');
const { pgPool } = require('../config/database');

describe('Content Management Service', () => {
  let testUserId;
  let testCourseId;
  let testCategoryId;
  let testTagId;

  beforeAll(async () => {
    // Create a test user
    const userResult = await pgPool.query(
      'INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id',
      ['servicetest@example.com', 'hashedpassword', 'Service Test User']
    );
    testUserId = userResult.rows[0].id;
  });

  afterAll(async () => {
    // Clean up test data
    await pgPool.query('DELETE FROM users WHERE email = $1', ['servicetest@example.com']);
  });

  describe('Course Management', () => {
    const validCourseData = {
      title: 'Service Test Course',
      description: 'This is a test course for service testing',
      category: 'Technology',
      difficulty: 'beginner',
      duration: 120,
      prerequisites: ['Basic computer skills'],
      skills: ['JavaScript', 'Node.js'],
      language: 'en',
      tags: ['beginner-friendly', 'hands-on'],
      price: 99.99,
      thumbnailUrl: 'https://example.com/thumbnail.jpg'
    };

    test('should create a course with tags', async () => {
      const course = await contentManagementService.createCourse(validCourseData, testUserId);

      expect(course).toBeDefined();
      expect(course.id).toBeDefined();
      expect(course.title).toBe(validCourseData.title);
      expect(course.createdBy).toBe(testUserId);

      testCourseId = course.id;
    });

    test('should get course with tags', async () => {
      const course = await contentManagementService.getCourse(testCourseId);

      expect(course).toBeDefined();
      expect(course.id).toBe(testCourseId);
      expect(course.tags).toBeDefined();
      expect(Array.isArray(course.tags)).toBe(true);
    });

    test('should get courses with filters', async () => {
      const courses = await contentManagementService.getCourses({
        category: 'Technology',
        difficulty: 'beginner',
        includeTags: true
      });

      expect(Array.isArray(courses)).toBe(true);
      expect(courses.length).toBeGreaterThan(0);

      const testCourse = courses.find(c => c.id === testCourseId);
      expect(testCourse).toBeDefined();
      expect(testCourse.tags).toBeDefined();
    });

    test('should update course with tags', async () => {
      const updateData = {
        title: 'Updated Service Test Course',
        tags: ['updated-tag', 'service-test']
      };

      const updatedCourse = await contentManagementService.updateCourse(testCourseId, updateData);

      expect(updatedCourse).toBeDefined();
      expect(updatedCourse.title).toBe(updateData.title);
    });

    test('should publish course with validation', async () => {
      // First create a module (required for publishing)
      await contentManagementService.createModule({
        courseId: testCourseId,
        title: 'Test Module',
        description: 'Test module for publishing',
        type: 'video',
        content: 'Module content',
        duration: 30,
        order: 1
      });

      const publishedCourse = await contentManagementService.publishCourse(testCourseId);

      expect(publishedCourse).toBeDefined();
      expect(publishedCourse.isPublished).toBe(true);
    });

    test('should not publish course without modules', async () => {
      // Create a course without modules
      const emptyCourse = await contentManagementService.createCourse({
        ...validCourseData,
        title: 'Empty Course'
      }, testUserId);

      await expect(contentManagementService.publishCourse(emptyCourse.id))
        .rejects.toThrow('Cannot publish course without modules');

      // Clean up
      await contentManagementService.deleteCourse(emptyCourse.id);
    });

    test('should unpublish course', async () => {
      const unpublishedCourse = await contentManagementService.unpublishCourse(testCourseId);

      expect(unpublishedCourse).toBeDefined();
      expect(unpublishedCourse.isPublished).toBe(false);
    });
  });

  describe('Module Management', () => {
    const validModuleData = {
      title: 'Service Test Module',
      description: 'This is a test module for service testing',
      type: 'video',
      content: 'Module content here',
      contentUrl: 'https://example.com/video.mp4',
      duration: 45,
      order: 2
    };

    test('should create module', async () => {
      const module = await contentManagementService.createModule({
        ...validModuleData,
        courseId: testCourseId
      });

      expect(module).toBeDefined();
      expect(module.id).toBeDefined();
      expect(module.title).toBe(validModuleData.title);
      expect(module.courseId).toBe(testCourseId);
    });

    test('should get modules by course', async () => {
      const modules = await contentManagementService.getModulesByCourse(testCourseId);

      expect(Array.isArray(modules)).toBe(true);
      expect(modules.length).toBeGreaterThan(0);

      const testModule = modules.find(m => m.title === validModuleData.title);
      expect(testModule).toBeDefined();
    });

    test('should reorder modules', async () => {
      const modules = await contentManagementService.getModulesByCourse(testCourseId);
      
      const moduleOrders = modules.map((module, index) => ({
        moduleId: module.id,
        order: index + 1
      }));

      const result = await contentManagementService.reorderModules(testCourseId, moduleOrders);
      expect(result).toBe(true);
    });

    test('should update module', async () => {
      const modules = await contentManagementService.getModulesByCourse(testCourseId);
      const testModule = modules.find(m => m.title === validModuleData.title);

      const updatedModule = await contentManagementService.updateModule(testModule.id, {
        title: 'Updated Service Test Module'
      });

      expect(updatedModule).toBeDefined();
      expect(updatedModule.title).toBe('Updated Service Test Module');
    });

    test('should delete module', async () => {
      const modules = await contentManagementService.getModulesByCourse(testCourseId);
      const testModule = modules.find(m => m.title.includes('Updated Service Test Module'));

      const deleted = await contentManagementService.deleteModule(testModule.id);
      expect(deleted).toBe(true);
    });
  });

  describe('Category Management', () => {
    const validCategoryData = {
      name: 'Service Test Category',
      description: 'This is a test category for service testing',
      iconUrl: 'https://example.com/icon.png',
      color: '#FF5733',
      sortOrder: 100
    };

    test('should create category', async () => {
      const category = await contentManagementService.createCategory(validCategoryData);

      expect(category).toBeDefined();
      expect(category.id).toBeDefined();
      expect(category.name).toBe(validCategoryData.name);

      testCategoryId = category.id;
    });

    test('should get categories', async () => {
      const categories = await contentManagementService.getCategories();

      expect(Array.isArray(categories)).toBe(true);
      expect(categories.length).toBeGreaterThan(0);

      const testCategory = categories.find(c => c.id === testCategoryId);
      expect(testCategory).toBeDefined();
    });

    test('should get category hierarchy', async () => {
      const hierarchy = await contentManagementService.getCategoryHierarchy();

      expect(Array.isArray(hierarchy)).toBe(true);
      expect(hierarchy.length).toBeGreaterThan(0);

      // Check that level is included
      hierarchy.forEach(category => {
        expect(category.level).toBeDefined();
        expect(typeof category.level).toBe('number');
      });
    });

    test('should update category', async () => {
      const updatedCategory = await contentManagementService.updateCategory(testCategoryId, {
        name: 'Updated Service Test Category',
        color: '#33FF57'
      });

      expect(updatedCategory).toBeDefined();
      expect(updatedCategory.name).toBe('Updated Service Test Category');
      expect(updatedCategory.color).toBe('#33FF57');
    });
  });

  describe('Tag Management', () => {
    const validTagData = {
      name: 'service-test-tag',
      description: 'This is a test tag for service testing',
      color: '#FF5733'
    };

    test('should create tag', async () => {
      const tag = await contentManagementService.createTag(validTagData);

      expect(tag).toBeDefined();
      expect(tag.id).toBeDefined();
      expect(tag.name).toBe(validTagData.name.toLowerCase());

      testTagId = tag.id;
    });

    test('should get tags', async () => {
      const tags = await contentManagementService.getTags();

      expect(Array.isArray(tags)).toBe(true);
      expect(tags.length).toBeGreaterThan(0);

      const testTag = tags.find(t => t.id === testTagId);
      expect(testTag).toBeDefined();
    });

    test('should get popular tags', async () => {
      const popularTags = await contentManagementService.getPopularTags(10);

      expect(Array.isArray(popularTags)).toBe(true);
      // Popular tags should have usage count > 0
      popularTags.forEach(tag => {
        expect(tag.usageCount).toBeGreaterThan(0);
      });
    });

    test('should update tag', async () => {
      const updatedTag = await contentManagementService.updateTag(testTagId, {
        description: 'Updated service test tag description',
        color: '#33FF57'
      });

      expect(updatedTag).toBeDefined();
      expect(updatedTag.description).toBe('Updated service test tag description');
      expect(updatedTag.color).toBe('#33FF57');
    });

    test('should update course tags', async () => {
      const result = await contentManagementService.updateCourseTags(testCourseId, [
        'service-test-tag',
        'new-tag'
      ]);

      expect(result).toBe(true);

      // Verify tags were added
      const course = await contentManagementService.getCourse(testCourseId);
      expect(course.tags.length).toBeGreaterThan(0);
      
      const serviceTag = course.tags.find(t => t.name === 'service-test-tag');
      expect(serviceTag).toBeDefined();
    });
  });

  describe('Search and Statistics', () => {
    test('should search content', async () => {
      const results = await contentManagementService.searchContent('Service Test', {
        category: 'Technology',
        includeModules: true
      });

      expect(results).toBeDefined();
      expect(results.courses).toBeDefined();
      expect(results.modules).toBeDefined();
      expect(Array.isArray(results.courses)).toBe(true);
      expect(Array.isArray(results.modules)).toBe(true);
      expect(typeof results.totalResults).toBe('number');

      const testCourse = results.courses.find(c => c.id === testCourseId);
      expect(testCourse).toBeDefined();
    });

    test('should get content statistics', async () => {
      const stats = await contentManagementService.getContentStats();

      expect(stats).toBeDefined();
      expect(typeof stats.totalCourses).toBe('number');
      expect(typeof stats.publishedCourses).toBe('number');
      expect(typeof stats.totalModules).toBe('number');
      expect(typeof stats.activeCategories).toBe('number');
      expect(typeof stats.activeTags).toBe('number');
      expect(typeof stats.totalFiles).toBe('number');
      expect(typeof stats.totalFileSize).toBe('number');

      expect(stats.totalCourses).toBeGreaterThan(0);
      expect(stats.activeCategories).toBeGreaterThan(0);
      expect(stats.activeTags).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid course data', async () => {
      await expect(contentManagementService.createCourse({
        title: 'Test'
        // Missing required fields
      }, testUserId)).rejects.toThrow('Failed to create course');
    });

    test('should handle non-existent course', async () => {
      const course = await contentManagementService.getCourse('00000000-0000-0000-0000-000000000000');
      expect(course).toBeNull();
    });

    test('should handle invalid module data', async () => {
      await expect(contentManagementService.createModule({
        title: 'Test Module'
        // Missing required fields
      })).rejects.toThrow('Failed to create module');
    });

    test('should handle duplicate category names', async () => {
      await expect(contentManagementService.createCategory({
        name: 'Technology' // Already exists
      })).rejects.toThrow('Failed to create category');
    });

    test('should handle duplicate tag names', async () => {
      await expect(contentManagementService.createTag({
        name: 'service-test-tag' // Already exists
      })).rejects.toThrow('Failed to create tag');
    });
  });

  // Clean up test data
  afterAll(async () => {
    if (testCourseId) {
      await contentManagementService.deleteCourse(testCourseId);
    }
    if (testCategoryId) {
      await contentManagementService.deleteCategory(testCategoryId);
    }
    if (testTagId) {
      await contentManagementService.deleteTag(testTagId);
    }
  });
});