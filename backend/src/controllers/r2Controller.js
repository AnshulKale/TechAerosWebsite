import { r2 } from '../utils/r2Client.js';
import { PutObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUploadUrl, getSignedDownloadUrl } from '../utils/generatePresignedURL.js';
import { v4 as uuidv4 } from 'uuid';
import slugify from "slugify";

// Upload a file directly to R2
export const uploadFile = async (req, res) => {
  try {
    console.log('Upload request received:', {
      hasFile: !!req.file,
      body: req.body,
      hasUser: !!req.user,
      userId: req.user?._id || req.user?.id,
    });

    const file = req.file;
    const { category, title } = req.body;
    const userId = req.user?._id || req.user?.id;
    const userName = req.user?.name; // Using name from User model

    if (!file) {
      return res.status(400).json({
        message: "No file uploaded",
        debug: 'Include a file with key "file"',
      });
    }

    if (!category) {
      return res.status(400).json({
        message: "Category is required",
        debug: 'Include "category" in request body',
      });
    }

    if (!title) {
      return res.status(400).json({
        message: "Title is required to generate slug",
        debug: 'Include "title" in request body',
      });
    }

    if (!userName || !userId) {
      return res.status(400).json({
        message: "User authentication required",
        debug: "Make sure you are logged in and token is valid",
      });
    }

    // Create safe username for file path
    const safeUserName = slugify(userName, { lower: true, strict: true });
    const slug = slugify(title, { lower: true, strict: true });
    const Key = `${safeUserName}/${slug}/${category}/${file.originalname}`;

    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    console.log('Uploading to R2 with:', { Bucket: process.env.R2_BUCKET, Key });

    await r2.send(command);

    const fileUrl = `${process.env.R2_PUBLIC_URL}/${Key}`;

    res.status(200).json({
      message: "Upload successful",
      url: fileUrl,
      Key,
      userId,
      userName: safeUserName,
      slug,
      category,
      fileName: file.originalname,
      size: file.size,
      uploadedAt: new Date().toISOString(),
    });

  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({
      message: "Upload failed",
      error: error.message,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

// Get a signed download URL - Fixed to match upload Key pattern
export const getFileURL = async (req, res) => {
  try {
    const { storeSlug, category, filename } = req.params; // Changed from storeId to storeSlug
    const userName = req.user?.name;

    if (!storeSlug || !category || !filename || !userName) {
      return res.status(400).json({ 
        message: 'Missing required parameters',
        required: ['storeSlug', 'category', 'filename'],
        received: { storeSlug, category, filename, hasUser: !!userName }
      });
    }

    const safeUserName = slugify(userName, { lower: true, strict: true });
    const Key = `${safeUserName}/${storeSlug}/${category}/${filename}`;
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
    const { storeSlug, category, filename } = req.params; // Changed from slug to storeSlug
    const userName = req.user?.name;

    if (!storeSlug || !category || !filename || !userName) {
      return res.status(400).json({ 
        message: 'Missing required parameters',
        required: ['storeSlug', 'category', 'filename'],
        received: { storeSlug, category, filename, hasUserName: !!userName }
      });
    }

    const safeUserName = slugify(userName, { lower: true, strict: true });
    const Key = `${safeUserName}/${storeSlug}/${category}/${filename}`;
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
    const userName = req.user?.name;

    if (!userName) {
      return res.status(400).json({ 
        message: 'User authentication required' 
      });
    }

    const safeUserName = slugify(userName, { lower: true, strict: true });
    const Prefix = `${safeUserName}/`; // use safe username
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
      userName: parts[0],     // safe username
      storeSlug: parts[1],    // store slug
      category: parts[2],
      filename: parts.slice(3).join('/')
    };
  }
  return { filename: key };
};

// Get a signed upload URL - Fixed to use consistent Key pattern
export const getUploadSignedUrl = async (req, res) => {
  try {
    const { category, filename, contentType, storeTitle } = req.body;
    const userName = req.user?.name;

    if (!category || !filename || !userName || !storeTitle) {
      return res.status(400).json({ 
        message: 'Missing required fields',
        required: ['category', 'filename', 'storeTitle'],
        received: { category, filename, storeTitle, userName: !!userName }
      });
    }

    const safeUserName = slugify(userName, { lower: true, strict: true });
    const storeSlug = slugify(storeTitle, { lower: true, strict: true });
    const Key = `${safeUserName}/${storeSlug}/${category}/${filename}`;

    const url = await getSignedUploadUrl(Key, contentType);
    
    return res.status(200).json({ 
      url, 
      key: Key,
      storeSlug,
      userName: safeUserName,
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

export const generateDownloadUrl = async (req, res) => {
  try {
    const { userName, storeSlug, category, filename } = req.body;

    if (!userName || !storeSlug || !category || !filename) {
      return res.status(400).json({
        message: 'Missing required fields',
        required: ['userName', 'storeSlug', 'category', 'filename'],
        received: { userName, storeSlug, category, filename }
      });
    }

    const safeUserName = slugify(userName, { lower: true, strict: true });
    const key = `${safeUserName}/${storeSlug}/${category}/${filename}`;
    const url = await getSignedDownloadUrl(key);

    res.status(200).json({
      message: 'Download URL generated successfully',
      url,
      key
    });
  } catch (error) {
    console.error('Generate signed download URL error:', error);
    res.status(500).json({
      message: 'Failed to generate signed download URL',
      error: error.message
    });
  }
};