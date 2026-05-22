import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import asyncHandler from 'express-async-handler';
import { r2 } from '../config/r2.js';
import crypto from 'crypto';
import Store from '../models/storeModel.js';
import User from "../models/userModel.js";
import Asset from "../models/assetModel.js";

const randomFileName = (bytes = 16) => crypto.randomBytes(bytes).toString('hex');

/** 1. uploadUrlHelper —
 * Internal helper function that generates a pre-signed URL for uploading to R2.
 * Takes the file path and content type, constructs a PutObjectCommand, and returns the signed URL.
 * @access Internal
 */
const uploadUrlHelper = async (filePath, contentType) => {
  const command = new PutObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: filePath, ContentType: contentType });
  const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
  return uploadUrl;
};

/** 2. GenerateUploadUrl —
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