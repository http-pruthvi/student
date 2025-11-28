const contentManagementService = require('../services/contentManagementService');
const fileUploadService = require('../services/fileUploadService');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    // Videos
    'video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo', 'video/x-ms-wmv',
    // Documents
    'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain',
    // Images
    'image/jpeg', 'image/png', 'image/gif', 'image/webp'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not allowed`), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 100 * 1024 * 1024, // 100MB default
    files: 10 // Maximum 10 files per request
  }
});

class FileUploadController {
  constructor() {
    // Bind multer middleware
    this.uploadSingle = upload.single('file');
    this.uploadMultiple = upload.array('files', 10);
  }

  async uploadCourseFile(req, res) {
    try {
      // Use multer middleware
      this.uploadSingle(req, res, async (err) => {
        if (err) {
          if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
              return res.status(400).json({
                success: false,
                error: 'File size exceeds maximum limit'
              });
            }
            if (err.code === 'LIMIT_UNEXPECTED_FILE') {
              return res.status(400).json({
                success: false,
                error: 'Unexpected file field'
              });
            }
          }
          return res.status(400).json({
            success: false,
            error: err.message
          });
        }

        if (!req.file) {
          return res.status(400).json({
            success: false,
            error: 'No file provided'
          });
        }

        const { courseId, moduleId } = req.body;
        
        if (!courseId) {
          return res.status(400).json({
            success: false,
            error: 'Course ID is required'
          });
        }

        try {
          // Determine file type
          let fileType = 'document';
          if (req.file.mimetype.startsWith('video/')) {
            fileType = 'video';
          } else if (req.file.mimetype.startsWith('image/')) {
            fileType = 'image';
          }

          const uploadResult = await contentManagementService.uploadCourseFile(
            req.file,
            fileType,
            req.user.id,
            courseId,
            moduleId || null
          );

          res.status(201).json({
            success: true,
            data: uploadResult,
            message: 'File uploaded successfully'
          });
        } catch (uploadError) {
          console.error('File upload error:', uploadError);
          res.status(500).json({
            success: false,
            error: uploadError.message
          });
        }
      });
    } catch (error) {
      console.error('Upload course file error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  async uploadMultipleCourseFiles(req, res) {
    try {
      this.uploadMultiple(req, res, async (err) => {
        if (err) {
          if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
              return res.status(400).json({
                success: false,
                error: 'One or more files exceed maximum size limit'
              });
            }
            if (err.code === 'LIMIT_FILE_COUNT') {
              return res.status(400).json({
                success: false,
                error: 'Too many files. Maximum 10 files allowed'
              });
            }
          }
          return res.status(400).json({
            success: false,
            error: err.message
          });
        }

        if (!req.files || req.files.length === 0) {
          return res.status(400).json({
            success: false,
            error: 'No files provided'
          });
        }

        const { courseId, moduleId } = req.body;
        
        if (!courseId) {
          return res.status(400).json({
            success: false,
            error: 'Course ID is required'
          });
        }

        try {
          const results = [];
          const errors = [];

          for (const file of req.files) {
            try {
              // Determine file type
              let fileType = 'document';
              if (file.mimetype.startsWith('video/')) {
                fileType = 'video';
              } else if (file.mimetype.startsWith('image/')) {
                fileType = 'image';
              }

              const uploadResult = await contentManagementService.uploadCourseFile(
                file,
                fileType,
                req.user.id,
                courseId,
                moduleId || null
              );

              results.push(uploadResult);
            } catch (fileError) {
              errors.push({
                fileName: file.originalname,
                error: fileError.message
              });
            }
          }

          res.status(201).json({
            success: true,
            data: {
              uploaded: results,
              errors: errors
            },
            message: `${results.length} files uploaded successfully${errors.length > 0 ? `, ${errors.length} failed` : ''}`
          });
        } catch (uploadError) {
          console.error('Multiple file upload error:', uploadError);
          res.status(500).json({
            success: false,
            error: uploadError.message
          });
        }
      });
    } catch (error) {
      console.error('Upload multiple course files error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  async getCourseFiles(req, res) {
    try {
      const { courseId } = req.params;
      const { moduleId } = req.query;

      const files = await contentManagementService.getCourseFiles(courseId, moduleId);

      res.json({
        success: true,
        data: files
      });
    } catch (error) {
      console.error('Get course files error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  async deleteCourseFile(req, res) {
    try {
      const { fileId } = req.params;

      const deleted = await contentManagementService.deleteCourseFile(fileId);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: 'File not found'
        });
      }

      res.json({
        success: true,
        message: 'File deleted successfully'
      });
    } catch (error) {
      console.error('Delete course file error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  async getFileInfo(req, res) {
    try {
      const { filePath } = req.params;

      const fileInfo = await fileUploadService.getFileInfo(filePath);

      if (!fileInfo.exists) {
        return res.status(404).json({
          success: false,
          error: 'File not found'
        });
      }

      res.json({
        success: true,
        data: fileInfo
      });
    } catch (error) {
      console.error('Get file info error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  async getVideoMetadata(req, res) {
    try {
      const { filePath } = req.params;

      if (!fileUploadService.isVideoFile(filePath)) {
        return res.status(400).json({
          success: false,
          error: 'File is not a video'
        });
      }

      const metadata = await fileUploadService.getVideoMetadata(filePath);

      if (!metadata.exists) {
        return res.status(404).json({
          success: false,
          error: 'Video file not found'
        });
      }

      res.json({
        success: true,
        data: metadata
      });
    } catch (error) {
      console.error('Get video metadata error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  async getDocumentMetadata(req, res) {
    try {
      const { filePath } = req.params;

      if (!fileUploadService.isDocumentFile(filePath)) {
        return res.status(400).json({
          success: false,
          error: 'File is not a document'
        });
      }

      const metadata = await fileUploadService.getDocumentMetadata(filePath);

      if (!metadata.exists) {
        return res.status(404).json({
          success: false,
          error: 'Document file not found'
        });
      }

      res.json({
        success: true,
        data: metadata
      });
    } catch (error) {
      console.error('Get document metadata error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  async cleanupTempFiles(req, res) {
    try {
      // Only allow admins to cleanup temp files
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          error: 'Admin access required'
        });
      }

      const olderThanHours = req.query.hours ? parseInt(req.query.hours) : 24;
      const deletedCount = await fileUploadService.cleanupTempFiles(olderThanHours);

      res.json({
        success: true,
        data: {
          deletedCount: deletedCount
        },
        message: `Cleaned up ${deletedCount} temporary files`
      });
    } catch (error) {
      console.error('Cleanup temp files error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  // Utility endpoint to get upload limits and allowed types
  async getUploadConfig(req, res) {
    try {
      const config = {
        maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 100 * 1024 * 1024,
        maxFiles: 10,
        allowedTypes: {
          video: ['mp4', 'mpeg', 'mov', 'avi', 'wmv'],
          document: ['pdf', 'doc', 'docx', 'txt'],
          image: ['jpg', 'jpeg', 'png', 'gif', 'webp']
        },
        maxFileSizeFormatted: fileUploadService.formatFileSize(parseInt(process.env.MAX_FILE_SIZE) || 100 * 1024 * 1024)
      };

      res.json({
        success: true,
        data: config
      });
    } catch (error) {
      console.error('Get upload config error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
}

module.exports = new FileUploadController();