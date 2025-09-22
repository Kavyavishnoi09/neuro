const cloudinary = require('cloudinary').v2;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

class CloudinaryService {
  // Upload file to Cloudinary
  async uploadFile(file, options = {}) {
    try {
      const uploadOptions = {
        resource_type: 'auto',
        folder: 'neuroo',
        ...options
      };

      const result = await cloudinary.uploader.upload(file, uploadOptions);
      
      return {
        public_id: result.public_id,
        url: result.secure_url,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        duration: result.duration // for videos
      };
    } catch (error) {
      console.error('Cloudinary upload error:', error);
      throw new Error(`File upload failed: ${error.message}`);
    }
  }

  // Upload video with thumbnail generation
  async uploadVideo(file, options = {}) {
    try {
      const uploadOptions = {
        resource_type: 'video',
        folder: 'neuroo/videos',
        eager: [
          { width: 300, height: 200, crop: 'fill', quality: 'auto' },
          { width: 600, height: 400, crop: 'fill', quality: 'auto' }
        ],
        eager_async: true,
        ...options
      };

      const result = await cloudinary.uploader.upload(file, uploadOptions);
      
      return {
        public_id: result.public_id,
        url: result.secure_url,
        thumbnail: result.eager[0].secure_url,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        duration: result.duration
      };
    } catch (error) {
      console.error('Cloudinary video upload error:', error);
      throw new Error(`Video upload failed: ${error.message}`);
    }
  }

  // Upload image
  async uploadImage(file, options = {}) {
    try {
      const uploadOptions = {
        resource_type: 'image',
        folder: 'neuroo/images',
        transformation: [
          { quality: 'auto' },
          { fetch_format: 'auto' }
        ],
        ...options
      };

      const result = await cloudinary.uploader.upload(file, uploadOptions);
      
      return {
        public_id: result.public_id,
        url: result.secure_url,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes
      };
    } catch (error) {
      console.error('Cloudinary image upload error:', error);
      throw new Error(`Image upload failed: ${error.message}`);
    }
  }

  // Generate thumbnail from video
  async generateThumbnail(videoPublicId, options = {}) {
    try {
      const thumbnailOptions = {
        resource_type: 'video',
        format: 'jpg',
        ...options
      };

      const result = await cloudinary.url(videoPublicId, thumbnailOptions);
      return result;
    } catch (error) {
      console.error('Thumbnail generation error:', error);
      throw new Error(`Thumbnail generation failed: ${error.message}`);
    }
  }

  // Delete file from Cloudinary
  async deleteFile(publicId, resourceType = 'auto') {
    try {
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType
      });
      
      return {
        result: result.result,
        deleted: result.result === 'ok'
      };
    } catch (error) {
      console.error('Cloudinary delete error:', error);
      throw new Error(`File deletion failed: ${error.message}`);
    }
  }

  // Get file info
  async getFileInfo(publicId, resourceType = 'auto') {
    try {
      const result = await cloudinary.api.resource(publicId, {
        resource_type: resourceType
      });
      
      return {
        public_id: result.public_id,
        url: result.secure_url,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        duration: result.duration,
        created_at: result.created_at
      };
    } catch (error) {
      console.error('Get file info error:', error);
      throw new Error(`Failed to get file info: ${error.message}`);
    }
  }

  // Transform image/video
  async transformFile(publicId, transformations, resourceType = 'auto') {
    try {
      const url = cloudinary.url(publicId, {
        resource_type: resourceType,
        transformation: transformations
      });
      
      return url;
    } catch (error) {
      console.error('File transformation error:', error);
      throw new Error(`File transformation failed: ${error.message}`);
    }
  }

  // Generate video preview
  async generateVideoPreview(videoPublicId, options = {}) {
    try {
      const previewOptions = {
        resource_type: 'video',
        format: 'mp4',
        quality: 'auto',
        ...options
      };

      const url = cloudinary.url(videoPublicId, previewOptions);
      return url;
    } catch (error) {
      console.error('Video preview generation error:', error);
      throw new Error(`Video preview generation failed: ${error.message}`);
    }
  }
}

module.exports = new CloudinaryService();
