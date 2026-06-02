import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import asyncHandler from 'express-async-handler';
import sharp from 'sharp';
import { r2 } from '../config/r2.js';
import crypto from 'crypto';
import Store from '../models/storeModel.js';
import User from "../models/userModel.js";
import Asset from "../models/assetModel.js";

const randomFileName = (bytes = 16) => crypto.randomBytes(bytes).toString('hex');

/** 1. uploadUrlHelper -
 * Internal helper function that generates a pre-signed URL for uploading to R2.
 * Takes the file path and content type, constructs a PutObjectCommand, and returns the signed URL.
 * @access Internal
 */
const uploadUrlHelper = async (filePath, contentType) => {
  const command = new PutObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: filePath, ContentType: contentType });
  const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
  return uploadUrl;
};

/** 2. GenerateUploadUrl -
 * !Route: POST /api/upload/generate-url
 * Generates a short-lived pre-signed URL that allows the frontend to upload a file
 * directly to Cloudflare R2 without routing the file bytes through the server.
 * Handles three upload types: userAvatar, storeBranding, and product uploads (media/files).
 * For avatars, also creates an Asset document and links it to the user.
 * Input : 
 * 1. fileType (e.g., 'png', 'jpg', 'pdf')
 * 2. uploadType (e.g., 'userAvatar', 'storeBranding')
 * 3. contextId (e.g., productId for product uploads)
 * 4. uploadContext (e.g., 'media' or 'files' for product uploads)
 * 5. contentType (e.g., 'image/png', 'application/pdf')
 * @access Private
 */
export const generateUploadUrl = asyncHandler(async (req, res) => {
  const { fileType, uploadType, contextId, uploadContext, contentType } = req.body;
  
  const fileName = randomFileName();
  let filePath;

  if (uploadType === 'userAvatar') {
    filePath = `users/${req.user._id}/avatars/${fileName}.${fileType}`;

    const oldFilePath = await Asset.findOne({ owner: req.user._id, assetType: 'avatar' })
      .then(asset => asset ? asset.internalPath : null);
    if(oldFilePath) {
      const command = new DeleteObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: oldFilePath });
      await r2.send(command);
    }
    await Asset.findOneAndDelete({ owner: req.user._id, assetType: 'avatar' });
    
    
    // Create the Asset document
    const newAsset = new Asset({
      internalPath: filePath,
      owner: req.user._id,
      assetType: 'avatar',
      contentType
    });

    await newAsset.save();

    await User.findByIdAndUpdate(req.user._id, { avatar: newAsset._id });
    
    const uploadUrl = await uploadUrlHelper(filePath, contentType);

    res.status(200).json({
      uploadUrl,
      publicUrl: `/avatars/${newAsset.publicId}.${fileType}`,
    });

  } 
  else 
  {
    const {storeId} = req.body;
    if (!storeId) {
      return res.status(400).json({ message: 'Store ID required for this upload type.' });
    }
    const userStore = await Store.findOne({ _id: storeId, owner: req.user._id });
    if (!userStore) {
      return res.status(403).json({ message: 'Not authorized to upload for this store.' });
    }
    

    if (uploadType === 'storeBranding') {
      filePath = `stores/${userStore._id}/branding/${fileName}.${fileType}`;
    } 
    else 
    { 
      if (!contextId) {
        return res.status(400).json({ message: 'Product ID required for this upload type.' });
      }
      if (!uploadContext) {
        return res.status(400).json({ message: 'upload context are required for this upload type.' });
      }
      
      filePath = `stores/${userStore._id}/products/${contextId}/${uploadContext}/${fileName}.${fileType}`;
    }
    const uploadUrl = await uploadUrlHelper(filePath, contentType);

    res.status(200).json({
      uploadUrl,
      // Always return a /cdn/ path so the R2 domain is never exposed to the browser.
      // Next.js rewrites /cdn/:path* → R2 server-side.
      publicUrl: `/cdn/${filePath}`
    });
  }
});


/** 3. UploadOptimizedImage - 
 * !Route: POST /api/uploads/optimize-image
 * Universal image processing route for products, store branding, and user avatars.
 */
export const uploadOptimizedImage = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No image file provided' });

  const { uploadType } = req.body;
  const fileBuffer = req.file.buffer;
  const uniqueId = randomFileName();

  try {
    // ---------------------------------------------------------
    // 1. PRODUCT IMAGES (Requires Main + Thumbnail generation)
    // ---------------------------------------------------------
    if (uploadType === 'product') {
      const { storeId, contextId } = req.body;
      const userStore = await Store.findOne({ _id: storeId, owner: req.user._id });
      if (!userStore) return res.status(403).json({ message: 'Not authorized.' });

      const basePath = `stores/${userStore._id}/products/${contextId}/images`;
      const mainPath = `${basePath}/${uniqueId}-main.webp`;
      const thumbPath = `${basePath}/${uniqueId}-thumb.webp`;

      // Optimize Main & Thumb
      const mainBuf = await sharp(fileBuffer).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
      const thumbBuf = await sharp(fileBuffer).resize({ width: 600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();

      await r2.send(new PutObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: mainPath, Body: mainBuf, ContentType: 'image/webp' }));
      await r2.send(new PutObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: thumbPath, Body: thumbBuf, ContentType: 'image/webp' }));

      return res.status(200).json({ mainUrl: `/cdn/${mainPath}`, thumbnailUrl: `/cdn/${thumbPath}` });
    }
    
    // ---------------------------------------------------------
    // 2. STORE BRANDING (Banner or Avatar)
    // ---------------------------------------------------------
    else if (uploadType === 'storeBanner' || uploadType === 'storeAvatar') {
      const { storeId } = req.body;
      const userStore = await Store.findOne({ _id: storeId, owner: req.user._id });
      if (!userStore) return res.status(403).json({ message: 'Not authorized.' });

      const filePath = `stores/${userStore._id}/branding/${uniqueId}.webp`;
      
      let optimizedBuffer;
      if (uploadType === 'storeBanner') {
        optimizedBuffer = await sharp(fileBuffer).resize({ width: 1200, height: 300, fit: 'cover' }).webp({ quality: 85 }).toBuffer();
      } else {
        optimizedBuffer = await sharp(fileBuffer).resize({ width: 400, height: 400, fit: 'cover' }).webp({ quality: 85 }).toBuffer();
      }

      await r2.send(new PutObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: filePath, Body: optimizedBuffer, ContentType: 'image/webp' }));
      
      return res.status(200).json({ publicUrl: `/cdn/${filePath}` });
    }

    // ---------------------------------------------------------
    // 3. USER AVATAR (Requires Asset Model updates)
    // ---------------------------------------------------------
    else if (uploadType === 'userAvatar') {
      const filePath = `users/${req.user._id}/avatars/${uniqueId}.webp`;

      // Clean up old avatar from R2 and Database
      const oldAsset = await Asset.findOne({ owner: req.user._id, assetType: 'avatar' });
      if (oldAsset) {
        await r2.send(new DeleteObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: oldAsset.internalPath }));
        await Asset.findByIdAndDelete(oldAsset._id);
      }

      // Optimize strictly to a 400x400 square
      const optimizedBuffer = await sharp(fileBuffer).resize({ width: 400, height: 400, fit: 'cover' }).webp({ quality: 85 }).toBuffer();
      await r2.send(new PutObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: filePath, Body: optimizedBuffer, ContentType: 'image/webp' }));

      // Create new Asset record
      const newAsset = await Asset.create({ internalPath: filePath, owner: req.user._id, assetType: 'avatar', contentType: 'image/webp' });
      await User.findByIdAndUpdate(req.user._id, { avatar: newAsset._id });

      return res.status(200).json({ publicUrl: `/avatars/${newAsset.publicId}.webp` });
    }

    return res.status(400).json({ message: 'Invalid uploadType' });

  } catch (error) {
    console.error("Image optimization failed:", error);
    res.status(500).json({ message: 'Failed to process image' });
  }
});