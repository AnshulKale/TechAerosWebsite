import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from '../config/r2.js';
import crypto from 'crypto';
import Store from '../models/storeModel.js';

const randomFileName = (bytes = 16) => crypto.randomBytes(bytes).toString('hex');

export const generateUploadUrl = async (req, res) => {
  try {
    // MODIFIED: Expect 'productId' and 'uploadContext' for clarity
    const { fileType, uploadType, contextId, uploadContext, contentType } = req.body; 
    
    const userStore = await Store.findOne({ owner: req.user._id });
    if (!userStore) {
      return res.status(403).json({ message: 'User does not own a store.' });
    }

    const fileName = randomFileName();
    let filePath;

    // MODIFIED: Added robust logic for product file paths
    if (uploadType === 'storeBranding') {
      filePath = `stores/${userStore._id}/branding/${fileName}.${fileType}`;
    } else { // Default to product uploads
      if (!contextId) {
        return res.status(400).json({ message: 'Product ID required for this upload type.' });
      }
      if (!uploadContext) {
        return res.status(400).json({ message: 'upload context are required for this upload type.' });
      }
      // This logic now correctly places files in either 'media' or 'files'
      filePath = `stores/${userStore._id}/products/${contextId}/${uploadContext}/${fileName}.${fileType}`;
    }

    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: filePath,
      ContentType: contentType, // Use the content type from the request
    });
    
    const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });

    res.status(200).json({
      uploadUrl: uploadUrl,
      filePath: filePath,
    });
  } catch (error) {
    console.error("Error generating upload URL:", error);
    res.status(500).json({ message: "Could not generate upload URL" });
  }
};