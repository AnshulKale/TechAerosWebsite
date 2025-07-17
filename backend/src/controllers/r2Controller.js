import r2 from '../utils/r2Client.js';
import { buildR2Key } from '../utils/filePathResolver.js';
import { generatePresignedURL } from '../utils/generatePresignedURL.js';
import { v4 as uuidv4 } from 'uuid';


export const uploadFile = async (req, res) => {
    const { category } = req.body;
    const file = req.file;
  
    // ✅ Securely extract userId from JWT
    const userId = req.user?._id || req.user?.id;
  
    if (!file || !category || !userId) {
      return res.status(400).json({ message: 'Missing file, category, or user' });
    }
  
    const storeId = uuidv4(); // 🎯 unique ID for this upload session
  
    // ✅ Build S3-style path: userId/storeId/category/filename
    const Key = `${userId}/${storeId}/${category}/${file.originalname}`;
  
    const params = {
      Bucket: process.env.R2_BUCKET,
      Key,
      Body: file.buffer,
      ContentType: file.mimetype,
    };
  
    try {
      await r2.putObject(params).promise();
  
      const fileUrl = `${process.env.R2_ENDPOINT}/${Key}`;
  
      res.status(200).json({
        message: 'Upload successful',
        path: Key,
        url: fileUrl,
        userId,
        storeId,
        category,
        fileName: file.originalname,
        contentType: file.mimetype,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      });
    } catch (error) {
      res.status(500).json({
        message: 'Upload failed',
        error: error.message,
      });
    }
  };
  

export const listObjects = async (req, res) => {
    try {
      const result = await r2.listObjectsV2({
        Bucket: process.env.R2_BUCKET,
      }).promise();
  
      res.json(result.Contents);
    } catch (error) {
      console.error('R2 List Error:', error);
      res.status(500).json({ error: 'R2 list failed', details: error.message });
    }
  };

export const getFileURL = async (req, res) => {
  const { category, filename } = req.params;
  try {
    const url = await generatePresignedURL(category, filename);
    res.status(200).json({ url });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate URL', error: error.message });
  }
};

export const deleteFile = async (req, res) => {
  const { category, filename } = req.params;
  const Key = buildR2Key(category, filename);

  try {
    await r2.deleteObject({ Bucket: process.env.R2_BUCKET, Key }).promise();
    res.status(200).json({ message: 'File deleted', path: Key });
  } catch (error) {
    res.status(500).json({ message: 'Deletion failed', error: error.message });
  }
};

export const listFilesByCategory = async (req, res) => {
  const { category } = req.params;
  const Prefix = `store/${category}/`;

  try {
    const data = await r2.listObjectsV2({ Bucket: process.env.R2_BUCKET, Prefix }).promise();
    const files = data.Contents.map(item => item.Key);
    res.status(200).json({ files });
  } catch (error) {
    res.status(500).json({ message: 'Listing failed', error: error.message });
  }
};
