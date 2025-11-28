const Course = require('../models/Course');
const Category = require('../models/Category');
const Tag = require('../models/Tag');
const { pgPool } = require('../config/database');

describe('Content Management Models', () => {
  let testUserId;
  let testCourseId;
  let testCategoryId;
  let testTagId;

  beforeAll(async () => {
    // Create a test user
    const userResult = await pgPool.query(
      'INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id',
      ['test@example.com', 'hashedpassword', 'Test User']
    );
    testUserId = userResult.rows[0].id;
  });

  afterAll(async () => {
    // Clean up test data
    await pgPool.query('DELETE FROM users WHERE email = $1', ['test@example.com']);
  });

  describe('Course Model', () => {
    const validCourseData = {
      title: 'Test Course',
      description: 'This is a test course for unit testing',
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

    test('should create a course successfully', async () => {
      const course = await Course.create({
        ...validCourseData,
        createdBy: testUserId
      });

      expect(course).toBeDefined();
      expect(course.id).toBeDefined();
      expect(course.title).toBe(validCourseData.title);
      expect(course.description).toBe(validCourseData.description);
      expect(course.category).toBe(validCourseData.category);
      expect(course.difficulty).toBe(validCourseData.difficulty);
      expect(course.duration).toBe(validCourseData.duration);
      expect(course.prerequisites).toEqual(validCourseData.prerequisites);
      expect(course.skills).toEqual(validCourseData.skills);
      expect(course.language).toBe(validCourseData.language);
      expect(course.price).toBe(validCourseData.price);
      expect(course.isPublished).toBe(false);
      expect(course.createdBy).toBe(testUserId);

      testCourseId = course.id;
    });

    test('should validate required fields', async () => {
      await expect(Course.create({
        // Missing required fields
        createdBy: testUserId
      })).rejects.toThrow('Validation error');
    });

    test('should validate difficulty enum', async () => {
      await expect(Course.create({
        ...validCourseData,
        difficulty: 'invalid',
        createdBy: testUserId
      })).rejects.toThrow('Validation error');
    });

    test('should find course by ID', async () => {
      const course = await Course.findById(testCourseId);
      
      expect(course).toBeDefined();
      expect(course.id).toBe(testCourseId);
      expect(course.title).toBe(validCourseData.title);
    });

    test('should return null for non-existent course', async () => {
      const course = await Course.findById('00000000-0000-0000-0000-000000000000');
      expect(course).toBeNull();
    });

    test('should find all courses with filters', async () => {
      const courses = await Course.findAll({
        category: 'Technology',
        difficulty: 'beginner'
      });

      expect(Array.isArray(courses)).toBe(true);
      expect(courses.length).toBeGreaterThan(0);
      
      const testCourse = courses.find(c => c.id === testCourseId);
      expect(testCourse).toBeDefined();
    });

    test('should search courses by title', async () => {
      const courses = await Course.findAll({
        search: 'Test Course'
      });

      expect(Array.isArray(courses)).toBe(true);
      expect(courses.length).toBeGreaterThan(0);
      
      const testCourse = courses.find(c => c.id === testCourseId);
      expect(testCourse).toBeDefined();
    });

    test('should update course', async () => {
      const updatedData = {
        title: 'Updated Test Course',
        price: 149.99
      };

      const updatedCourse = await Course.update(testCourseId, updatedData);
      
      expect(updatedCourse).toBeDefined();
      expect(updatedCourse.title).toBe(updatedData.title);
      expect(updatedCourse.price).toBe(updatedData.price);
      expect(updatedCourse.description).toBe(validCourseData.description); // Should remain unchanged
    });

    test('should create and manage modules', async () => {
      const moduleData = {
        courseId: testCourseId,
        title: 'Test Module',
        description: 'This is a test module',
        type: 'video',
        content: 'Module content here',
        duration: 30,
        order: 1
      };

      const module = await Course.createModule(moduleData);
      
      expect(module).toBeDefined();
      expect(module.id).toBeDefined();
      expect(module.courseId).toBe(testCourseId);
      expect(module.title).toBe(moduleData.title);
      expect(module.type).toBe(moduleData.type);
      expect(module.order).toBe(moduleData.order);

      // Test getting modules by course
      const modules = await Course.getModulesByCourseId(testCourseId);
      expect(Array.isArray(modules)).toBe(true);
      expect(modules.length).toBe(1);
      expect(modules[0].id).toBe(module.id);

      // Test updating module
      const updatedModule = await Course.updateModule(module.id, {
        title: 'Updated Test Module'
      });
      expect(updatedModule.title).toBe('Updated Test Module');

      // Test deleting module
      const deleted = await Course.deleteModule(module.id);
      expect(deleted).toBe(true);
    });
  });

  describe('Category Model', () => {
    const validCategoryData = {
      name: 'Test Category',
      description: 'This is a test category',
      iconUrl: 'https://example.com/icon.png',
      color: '#FF5733',
      sortOrder: 10
    };

    test('should create a category successfully', async () => {
      const category = await Category.create(validCategoryData);

      expect(category).toBeDefined();
      expect(category.id).toBeDefined();
      expect(category.name).toBe(validCategoryData.name);
      expect(category.description).toBe(validCategoryData.description);
      expect(category.iconUrl).toBe(validCategoryData.iconUrl);
      expect(category.color).toBe(validCategoryData.color);
      expect(category.sortOrder).toBe(validCategoryData.sortOrder);
      expect(category.isActive).toBe(true);
      expect(category.parentId).toBeNull();

      testCategoryId = category.id;
    });

    test('should validate required fields', async () => {
      await expect(Category.create({
        // Missing name
        description: 'Test description'
      })).rejects.toThrow('Validation error');
    });

    test('should validate color format', async () => {
      await expect(Category.create({
        ...validCategoryData,
        name: 'Test Category 2',
        color: 'invalid-color'
      })).rejects.toThrow('Validation error');
    });

    test('should find category by ID', async () => {
      const category = await Category.findById(testCategoryId);
      
      expect(category).toBeDefined();
      expect(category.id).toBe(testCategoryId);
      expect(category.name).toBe(validCategoryData.name);
    });

    test('should find all categories', async () => {
      const categories = await Category.findAll();
      
      expect(Array.isArray(categories)).toBe(true);
      expect(categories.length).toBeGreaterThan(0);
      
      const testCategory = categories.find(c => c.id === testCategoryId);
      expect(testCategory).toBeDefined();
    });

    test('should create child category', async () => {
      const childCategoryData = {
        name: 'Child Test Category',
        description: 'This is a child test category',
        parentId: testCategoryId
      };

      const childCategory = await Category.create(childCategoryData);
      
      expect(childCategory).toBeDefined();
      expect(childCategory.parentId).toBe(testCategoryId);

      // Clean up
      await Category.delete(childCategory.id);
    });

    test('should get category hierarchy', async () => {
      const hierarchy = await Category.getHierarchy();
      
      expect(Array.isArray(hierarchy)).toBe(true);
      expect(hierarchy.length).toBeGreaterThan(0);
      
      // Check that level is included
      hierarchy.forEach(category => {
        expect(category.level).toBeDefined();
        expect(typeof category.level).toBe('number');
      });
    });

    test('should update category', async () => {
      const updatedData = {
        name: 'Updated Test Category',
        color: '#33FF57'
      };

      const updatedCategory = await Category.update(testCategoryId, updatedData);
      
      expect(updatedCategory).toBeDefined();
      expect(updatedCategory.name).toBe(updatedData.name);
      expect(updatedCategory.color).toBe(updatedData.color);
    });
  });

  describe('Tag Model', () => {
    const validTagData = {
      name: 'test-tag',
      description: 'This is a test tag',
      color: '#FF5733'
    };

    test('should create a tag successfully', async () => {
      const tag = await Tag.create(validTagData);

      expect(tag).toBeDefined();
      expect(tag.id).toBeDefined();
      expect(tag.name).toBe(validTagData.name.toLowerCase());
      expect(tag.description).toBe(validTagData.description);
      expect(tag.color).toBe(validTagData.color);
      expect(tag.isActive).toBe(true);

      testTagId = tag.id;
    });

    test('should validate required fields', async () => {
      await expect(Tag.create({
        // Missing name
        description: 'Test description'
      })).rejects.toThrow('Validation error');
    });

    test('should prevent duplicate tag names', async () => {
      await expect(Tag.create({
        name: 'test-tag', // Same as above
        description: 'Another test tag'
      })).rejects.toThrow('Tag with this name already exists');
    });

    test('should find tag by ID', async () => {
      const tag = await Tag.findById(testTagId);
      
      expect(tag).toBeDefined();
      expect(tag.id).toBe(testTagId);
      expect(tag.name).toBe(validTagData.name.toLowerCase());
    });

    test('should find tag by name', async () => {
      const tag = await Tag.findByName('test-tag');
      
      expect(tag).toBeDefined();
      expect(tag.id).toBe(testTagId);
      expect(tag.name).toBe('test-tag');
    });

    test('should find all tags', async () => {
      const tags = await Tag.findAll();
      
      expect(Array.isArray(tags)).toBe(true);
      expect(tags.length).toBeGreaterThan(0);
      
      const testTag = tags.find(t => t.id === testTagId);
      expect(testTag).toBeDefined();
    });

    test('should search tags', async () => {
      const tags = await Tag.findAll({
        search: 'test'
      });
      
      expect(Array.isArray(tags)).toBe(true);
      expect(tags.length).toBeGreaterThan(0);
      
      const testTag = tags.find(t => t.id === testTagId);
      expect(testTag).toBeDefined();
    });

    test('should update tag', async () => {
      const updatedData = {
        description: 'Updated test tag description',
        color: '#33FF57'
      };

      const updatedTag = await Tag.update(testTagId, updatedData);
      
      expect(updatedTag).toBeDefined();
      expect(updatedTag.description).toBe(updatedData.description);
      expect(updatedTag.color).toBe(updatedData.color);
      expect(updatedTag.name).toBe('test-tag'); // Should remain unchanged
    });

    test('should manage tag-course associations', async () => {
      // Add tag to course
      const added = await Tag.addTagToCourse(testCourseId, testTagId);
      expect(added).toBe(true);

      // Get tags by course
      const courseTags = await Tag.getTagsByCourseId(testCourseId);
      expect(Array.isArray(courseTags)).toBe(true);
      expect(courseTags.length).toBeGreaterThan(0);
      
      const testTag = courseTags.find(t => t.id === testTagId);
      expect(testTag).toBeDefined();

      // Get courses by tag
      const tagCourses = await Tag.getCoursesByTagId(testTagId);
      expect(Array.isArray(tagCourses)).toBe(true);
      expect(tagCourses.length).toBeGreaterThan(0);
      
      const testCourse = tagCourses.find(c => c.id === testCourseId);
      expect(testCourse).toBeDefined();

      // Remove tag from course
      const removed = await Tag.removeTagFromCourse(testCourseId, testTagId);
      expect(removed).toBe(true);
    });
  });

  // Clean up test data
  afterAll(async () => {
    if (testCourseId) {
      await Course.delete(testCourseId);
    }
    if (testCategoryId) {
      await Category.delete(testCategoryId);
    }
    if (testTagId) {
      await Tag.delete(testTagId);
    }
  });
});