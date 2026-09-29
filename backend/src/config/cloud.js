const fs = require('fs');
const path = require('path');

// Ensure local uploads directory exists
const UPLOADS_DIR = path.join(__dirname, '../../uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/**
 * Storage service abstraction.
 * Decouples controllers from the physical storage provider (Local Disk / AWS S3 / Cloudinary).
 */
class CloudStorageService {
  /**
   * Stores a file and returns its access URL and unique storage key.
   * @param {Object} file - Express Multer file object
   * @returns {Promise<{ fileUrl: string, fileKey: string }>}
   */
  async upload(file) {
    // If external cloud credentials (e.g. S3 / Cloudinary) are configured, upload to cloud
    if (process.env.STORAGE_PROVIDER === 'cloudinary' && process.env.CLOUDINARY_URL) {
      // Plug in Cloudinary SDK when credentials are provided
      return this.uploadToCloudinary(file);
    }

    // Default: High-reliability local persistent file storage
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const sanitizedOriginalName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filename = `${uniqueSuffix}-${sanitizedOriginalName}`;
    const destinationPath = path.join(UPLOADS_DIR, filename);

    // If file came from memory storage (buffer)
    if (file.buffer) {
      await fs.promises.writeFile(destinationPath, file.buffer);
    } else if (file.path) {
      // If file came from disk storage temporary path, move it to uploads
      await fs.promises.copyFile(file.path, destinationPath);
      await fs.promises.unlink(file.path).catch(() => {});
    }

    const host = process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
    const fileUrl = `${host}/uploads/${filename}`;

    return {
      fileUrl,
      fileKey: filename,
    };
  }

  /**
   * Deletes a file from storage by its unique key.
   * @param {string} fileKey - Filename or cloud object key
   * @returns {Promise<boolean>}
   */
  async delete(fileKey) {
    try {
      const filePath = path.join(UPLOADS_DIR, fileKey);
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
      return true;
    } catch (error) {
      console.error(`[Storage Warning] Error deleting file ${fileKey}:`, error.message);
      return false;
    }
  }

  /**
   * Placeholder for Cloudinary integration when credentials are provided
   */
  async uploadToCloudinary(file) {
    throw new Error('Cloudinary provider selected but not yet configured with API credentials');
  }
}

const storageService = new CloudStorageService();

module.exports = storageService;
