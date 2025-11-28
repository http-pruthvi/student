const express = require('express');
const router = express.Router();
const contentController = require('../controllers/contentController');
const fileUploadController = require('../controllers/fileUploadController');
const { authenticate } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');

// Apply authentication to all routes
router.use(authenticate);

// Course routes
router.post('/courses', rateLimit.createContent, contentController.createCourse.bind(contentController));
router.get('/courses', rateLimit.standard, contentController.getCourses.bind(contentController));
router.get('/courses/:id', rateLimit.standard, contentController.getCourse.bind(contentController));
router.put('/courses/:id', rateLimit.updateContent, contentController.updateCourse.bind(contentController));
router.delete('/courses/:id', rateLimit.deleteContent, contentController.deleteCourse.bind(contentController));
router.post('/courses/:id/publish', rateLimit.updateContent, contentController.publishCourse.bind(contentController));
router.post('/courses/:id/unpublish', rateLimit.updateContent, contentController.unpublishCourse.bind(contentController));

// Module routes
router.post('/modules', rateLimit.createContent, contentController.createModule.bind(contentController));
router.get('/courses/:courseId/modules', rateLimit.standard, contentController.getModules.bind(contentController));
router.put('/modules/:id', rateLimit.updateContent, contentController.updateModule.bind(contentController));
router.delete('/modules/:id', rateLimit.deleteContent, contentController.deleteModule.bind(contentController));
router.post('/courses/:courseId/modules/reorder', rateLimit.updateContent, contentController.reorderModules.bind(contentController));

// Category routes
router.post('/categories', rateLimit.createContent, contentController.createCategory.bind(contentController));
router.get('/categories', rateLimit.standard, contentController.getCategories.bind(contentController));
router.get('/categories/hierarchy', rateLimit.standard, contentController.getCategoryHierarchy.bind(contentController));
router.put('/categories/:id', rateLimit.updateContent, contentController.updateCategory.bind(contentController));
router.delete('/categories/:id', rateLimit.deleteContent, contentController.deleteCategory.bind(contentController));

// Tag routes
router.post('/tags', rateLimit.createContent, contentController.createTag.bind(contentController));
router.get('/tags', rateLimit.standard, contentController.getTags.bind(contentController));
router.get('/tags/popular', rateLimit.standard, contentController.getPopularTags.bind(contentController));
router.put('/tags/:id', rateLimit.updateContent, contentController.updateTag.bind(contentController));
router.delete('/tags/:id', rateLimit.deleteContent, contentController.deleteTag.bind(contentController));

// File upload routes
router.post('/files/upload', rateLimit.fileUpload, fileUploadController.uploadCourseFile);
router.post('/files/upload-multiple', rateLimit.fileUpload, fileUploadController.uploadMultipleCourseFiles);
router.get('/courses/:courseId/files', rateLimit.standard, fileUploadController.getCourseFiles);
router.delete('/files/:fileId', rateLimit.deleteContent, fileUploadController.deleteCourseFile);
router.get('/files/:filePath/info', rateLimit.standard, fileUploadController.getFileInfo);
router.get('/files/:filePath/video-metadata', rateLimit.standard, fileUploadController.getVideoMetadata);
router.get('/files/:filePath/document-metadata', rateLimit.standard, fileUploadController.getDocumentMetadata);
router.post('/files/cleanup-temp', rateLimit.adminOnly, fileUploadController.cleanupTempFiles);
router.get('/files/upload-config', rateLimit.standard, fileUploadController.getUploadConfig);

// Search and utility routes
router.get('/search', rateLimit.search, contentController.searchContent.bind(contentController));
router.get('/stats', rateLimit.standard, contentController.getContentStats.bind(contentController));

module.exports = router;