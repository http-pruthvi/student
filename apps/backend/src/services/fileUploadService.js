const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');

class FileUploadService {
  constructor() {
    this.uploadDir = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');
    this.maxFileSize = parseInt(process.env.MAX_FILE_SIZE) || 100 * 1024 * 1024; // 100MB default
    this.allowedMimeTypes = {
      video: [
        'video/mp4',
        'video/mpeg',
        'video/quicktime',
        'video/x-msvideo', // .avi
        'video/x-ms-wmv'   // .wmv
      ],
      document: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'
      ],
      image: [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp'
      ]
    };
    
    this.initializeDirectories();
  }

  async initializeDirectories() {
    try {
      const directories = ['videos', 'documents', 'images', 'temp'];
      
      for (const dir of directories) {
        const fullPath = path.join(this.uploadDir, dir);
        await fs.mkdir(fullPath, { recursive: true });
      }
      
      console.log('✅ Upload directories initialized');
    } catch (error) {
      console.error('❌ Failed to initialize upload directories:', error);
    }
  }

  validateFile(file, type) {
    const errors = [];

    // Check file size
    if (file.size > this.maxFileSize) {
      errors.push(`File size exceeds maximum limit of ${this.maxFileSize / (1024 * 1024)}MB`);
    }

    // Check MIME type
    const allowedTypes = this.allowedMimeTypes[type] || [];
    if (!allowedTypes.includes(file.mimetype)) {
      errors.push(`File type ${file.mimetype} is not allowed for ${type} uploads`);
    }

    // Check file extension
    const ext = path.extname(file.originalname).toLowerCase();
    const validExtensions = this.getValidExtensions(type);
    if (!validExtensions.includes(ext)) {
      errors.push(`File extension ${ext} is not allowed`);
    }

    return errors;
  }

  getValidExtensions(type) {
    const extensions = {
      video: ['.mp4', '.mpeg', '.mov', '.avi', '.wmv'],
      document: ['.pdf', '.doc', '.docx', '.txt'],
      image: ['.jpg', '.jpeg', '.png', '.gif', '.webp']
    };
    
    return extensions[type] || [];
  }

  generateFileName(originalName, userId) {
    const ext = path.extname(originalName);
    const timestamp = Date.now();
    const random = crypto.randomBytes(8).toString('hex');
    const userPrefix = userId ? userId.substring(0, 8) : 'anonymous';
    
    return `${userPrefix}_${timestamp}_${random}${ext}`;
  }

  async uploadFile(file, type, userId, metadata = {}) {
    try {
      // Validate file
      const validationErrors = this.validateFile(file, type);
      if (validationErrors.length > 0) {
        throw new Error(`Validation failed: ${validationErrors.join(', ')}`);
      }

      // Generate unique filename
      const fileName = this.generateFileName(file.originalname, userId);
      const relativePath = path.join(type + 's', fileName); // videos, documents, images
      const fullPath = path.join(this.uploadDir, relativePath);

      // Ensure directory exists
      await fs.mkdir(path.dirname(fullPath), { recursive: true });

      // Write file
      await fs.writeFile(fullPath, file.buffer);

      // Generate file metadata
      const fileMetadata = {
        originalName: file.originalname,
        fileName: fileName,
        path: relativePath,
        fullPath: fullPath,
        size: file.size,
        mimeType: file.mimetype,
        type: type,
        uploadedBy: userId,
        uploadedAt: new Date(),
        metadata: metadata
      };

      // Generate public URL (this would be different in production with CDN)
      fileMetadata.url = `/uploads/${relativePath}`;

      return fileMetadata;
    } catch (error) {
      console.error('File upload error:', error);
      throw error;
    }
  }

  async uploadMultipleFiles(files, type, userId, metadata = {}) {
    const results = [];
    const errors = [];

    for (let i = 0; i < files.length; i++) {
      try {
        const result = await this.uploadFile(files[i], type, userId, metadata);
        results.push(result);
      } catch (error) {
        errors.push({
          file: files[i].originalname,
          error: error.message
        });
      }
    }

    return { results, errors };
  }

  async deleteFile(filePath) {
    try {
      const fullPath = path.join(this.uploadDir, filePath);
      await fs.unlink(fullPath);
      return true;
    } catch (error) {
      console.error('File deletion error:', error);
      return false;
    }
  }

  async getFileInfo(filePath) {
    try {
      const fullPath = path.join(this.uploadDir, filePath);
      const stats = await fs.stat(fullPath);
      
      return {
        exists: true,
        size: stats.size,
        createdAt: stats.birthtime,
        modifiedAt: stats.mtime,
        path: filePath,
        fullPath: fullPath
      };
    } catch (error) {
      return { exists: false };
    }
  }

  async moveFile(sourcePath, destinationPath) {
    try {
      const sourceFullPath = path.join(this.uploadDir, sourcePath);
      const destFullPath = path.join(this.uploadDir, destinationPath);
      
      // Ensure destination directory exists
      await fs.mkdir(path.dirname(destFullPath), { recursive: true });
      
      // Move file
      await fs.rename(sourceFullPath, destFullPath);
      
      return destinationPath;
    } catch (error) {
      console.error('File move error:', error);
      throw error;
    }
  }

  async cleanupTempFiles(olderThanHours = 24) {
    try {
      const tempDir = path.join(this.uploadDir, 'temp');
      const files = await fs.readdir(tempDir);
      const cutoffTime = Date.now() - (olderThanHours * 60 * 60 * 1000);
      
      let deletedCount = 0;
      
      for (const file of files) {
        const filePath = path.join(tempDir, file);
        const stats = await fs.stat(filePath);
        
        if (stats.birthtime.getTime() < cutoffTime) {
          await fs.unlink(filePath);
          deletedCount++;
        }
      }
      
      console.log(`🧹 Cleaned up ${deletedCount} temporary files`);
      return deletedCount;
    } catch (error) {
      console.error('Temp file cleanup error:', error);
      return 0;
    }
  }

  // Video-specific methods
  async getVideoMetadata(filePath) {
    // In a real implementation, you would use ffprobe or similar
    // For now, return basic info
    const fileInfo = await this.getFileInfo(filePath);
    
    return {
      ...fileInfo,
      duration: null, // Would be extracted using ffprobe
      resolution: null, // Would be extracted using ffprobe
      bitrate: null, // Would be extracted using ffprobe
      codec: null // Would be extracted using ffprobe
    };
  }

  // Document-specific methods
  async getDocumentMetadata(filePath) {
    const fileInfo = await this.getFileInfo(filePath);
    
    return {
      ...fileInfo,
      pageCount: null, // Would be extracted for PDFs
      wordCount: null, // Would be extracted for text documents
      author: null, // Would be extracted from document metadata
      title: null // Would be extracted from document metadata
    };
  }

  // Utility methods
  formatFileSize(bytes) {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  getFileExtension(filename) {
    return path.extname(filename).toLowerCase();
  }

  isVideoFile(filename) {
    const videoExtensions = ['.mp4', '.mpeg', '.mov', '.avi', '.wmv'];
    return videoExtensions.includes(this.getFileExtension(filename));
  }

  isDocumentFile(filename) {
    const docExtensions = ['.pdf', '.doc', '.docx', '.txt'];
    return docExtensions.includes(this.getFileExtension(filename));
  }

  isImageFile(filename) {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    return imageExtensions.includes(this.getFileExtension(filename));
  }
}

module.exports = new FileUploadService();