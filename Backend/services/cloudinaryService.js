const cloudinary = require('cloudinary').v2;
const dotenv = require('dotenv');

dotenv.config();

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Upload image to Cloudinary
const uploadImage = async (file, folder = 'social_media') => {
  try {
    // If file is base64 string
    if (file.startsWith('data:image')) {
      const result = await cloudinary.uploader.upload(file, {
        folder: folder,
        resource_type: 'auto'
      });
      return {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height
      };
    }
    
    // If file is URL
    if (file.startsWith('http')) {
      const result = await cloudinary.uploader.upload(file, {
        folder: folder,
        resource_type: 'auto'
      });
      return {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height
      };
    }
    
    throw new Error('Invalid file format');
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    throw error;
  }
};

// Upload multiple images
const uploadMultipleImages = async (files, folder = 'social_media') => {
  try {
    const uploadPromises = files.map(file => uploadImage(file, folder));
    return await Promise.all(uploadPromises);
  } catch (error) {
    console.error('Multiple upload error:', error);
    throw error;
  }
};

// Delete image from Cloudinary
const deleteImage = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    console.error('Cloudinary delete error:', error);
    throw error;
  }
};

// Extract public ID from URL
const getPublicIdFromUrl = (url) => {
  const splitUrl = url.split('/');
  const publicIdWithExtension = splitUrl[splitUrl.length - 1];
  const publicId = publicIdWithExtension.split('.')[0];
  return publicId;
};

module.exports = {
  uploadImage,
  uploadMultipleImages,
  deleteImage,
  getPublicIdFromUrl
};