import { r2 } from '../utils/r2Client.js';
import { PutObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUploadUrl, getSignedDownloadUrl } from '../utils/generatePresignedURL.js';
import { v4 as uuidv4 } from 'uuid';

// Upload a file directly to R2
export const uploadFile = async (req, res) => {
  try {
    console.log('Upload request received:', {
      hasFile: !!req.file,
      body: req.body,
      hasUser: !!req.user,
      userId: req.user?._id || req.user?.id
    });

    const file = req.file;
    const { category } = req.body;
    const userId = req.user?._id || req.user?.id;
    const storeId = uuidv4();

    // Enhanced validation with detailed error messages
    if (!file) {
      return res.status(400).json({ 
        message: 'No file uploaded',
        debug: 'Make sure to include a file in the request with key "file"'
      });
    }

    if (!category) {
      return res.status(400).json({ 
        message: 'Category is required',
        debug: 'Include category in the request body'
      });
    }

    if (!userId) {
      return res.status(400).json({ 
        message: 'User authentication required',
        debug: 'Make sure you are logged in and token is valid'
      });
    }

    const Key = `${userId}/${storeId}/${category}/${file.originalname}`;
    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    console.log('Uploading to R2 with params:', { 
      Bucket: process.env.R2_BUCKET, 
      Key: Key, 
      ContentType: file.mimetype,
      fileSize: file.size
    });

    await r2.send(command);
    const fileUrl = `${process.env.R2_PUBLIC_URL}/${Key}`;

    res.status(200).json({
      message: 'Upload successful',
      url: fileUrl,
      Key,
      userId,
      storeId,
      category,
      fileName: file.originalname,
      size: file.size,
      uploadedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      message: 'Upload failed', 
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Get a signed download URL - Fixed to match upload Key pattern
export const getFileURL = async (req, res) => {
  try {
    const { storeId, category, filename } = req.params;
    const userId = req.user?._id || req.user?.id;

    if (!storeId || !category || !filename || !userId) {
      return res.status(400).json({ 
        message: 'Missing required parameters',
        required: ['storeId', 'category', 'filename'],
        received: { storeId, category, filename, hasUser: !!userId }
      });
    }

    const Key = `${userId}/${storeId}/${category}/${filename}`;
    console.log('Generating download URL for Key:', Key);
    
    const url = await getSignedDownloadUrl(Key);
    res.status(200).json({ url, Key });
  } catch (error) {
    console.error('Download URL generation error:', error);
    res.status(500).json({ 
      message: 'Failed to generate URL', 
      error: error.message 
    });
  }
};

// Delete a file from R2 - Fixed to match upload Key pattern
export const deleteFile = async (req, res) => {
  try {
    const { storeId, category, filename } = req.params;
    const userId = req.user?._id || req.user?.id;

    if (!storeId || !category || !filename || !userId) {
      return res.status(400).json({ 
        message: 'Missing required parameters',
        required: ['storeId', 'category', 'filename'],
        received: { storeId, category, filename, hasUser: !!userId }
      });
    }

    const Key = `${userId}/${storeId}/${category}/${filename}`;
    console.log('Deleting file with Key:', Key);
    
    const command = new DeleteObjectCommand({ 
      Bucket: process.env.R2_BUCKET, 
      Key 
    });
    await r2.send(command);
    res.status(200).json({ message: 'File deleted', path: Key });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ 
      message: 'Deletion failed', 
      error: error.message 
    });
  }
};

// List all files of a user
export const listFiles = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    
    if (!userId) {
      return res.status(400).json({ 
        message: 'User authentication required' 
      });
    }

    const Prefix = `${userId}/`;
    console.log('Listing files with prefix:', Prefix);

    const command = new ListObjectsV2Command({ 
      Bucket: process.env.R2_BUCKET, 
      Prefix 
    });
    const data = await r2.send(command);
    const files = data.Contents?.map(item => ({
      key: item.Key,
      size: item.Size,
      lastModified: item.LastModified,
      // Parse the key to extract metadata
      ...parseFileKey(item.Key)
    })) || [];
    
    res.status(200).json({ 
      files,
      count: files.length,
      totalSize: files.reduce((sum, file) => sum + file.size, 0)
    });
  } catch (error) {
    console.error('List files error:', error);
    res.status(500).json({ 
      message: 'Listing failed', 
      error: error.message 
    });
  }
};

// Helper function to parse file key and extract metadata
const parseFileKey = (key) => {
  const parts = key.split('/');
  if (parts.length >= 4) {
    return {
      userId: parts[0],
      storeId: parts[1],
      category: parts[2],
      filename: parts.slice(3).join('/')
    };
  }
  return { filename: key };
};

// Get a signed upload URL - Fixed to use consistent Key pattern
export const getUploadSignedUrl = async (req, res) => {
  try {
    const { category, filename, contentType } = req.body;
    const userId = req.user?._id || req.user?.id;
    const storeId = uuidv4();

    console.log('Presigned URL request:', { category, filename, contentType, userId: !!userId });

    if (!category || !filename || !userId) {
      return res.status(400).json({ 
        message: 'Missing required fields',
        required: ['category', 'filename'],
        received: { category, filename, userId: !!userId }
      });
    }

    const Key = `${userId}/${storeId}/${category}/${filename}`;
    console.log('Generating presigned URL for Key:', Key);
    
    const url = await getSignedUploadUrl(Key, contentType);
    res.status(200).json({ 
      url, 
      key: Key,
      storeId,
      message: 'Presigned URL generated successfully'
    });
  } catch (error) {
    console.error('Presigned URL error:', error);
    res.status(500).json({ 
      message: 'Failed to generate signed upload URL', 
      error: error.message 
    });
  }
};