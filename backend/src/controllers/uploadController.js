import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from '../config/r2.js';
import crypto from 'crypto';
import Store from '../models/storeModel.js';
import User from "../models/userModel.js";
import Asset from "../models/assetModel.js";

const randomFileName = (bytes = 16) => crypto.randomBytes(bytes).toString('hex');

export const generateUploadUrl = async (req, res) => {
  try {
    const { fileType, uploadType, contextId, uploadContext, contentType } = req.body;
    
    const fileName = randomFileName();
    let filePath;

    if (uploadType === 'userAvatar') {
      filePath = `users/${req.user._id}/avatars/${fileName}.${fileType}`;

      // Create the Asset document
      const newAsset = new Asset({
        internalPath: filePath,
        owner: req.user._id,
        assetType: 'avatar',
        contentType
      });
      await newAsset.save();

      // Link this new asset to the user
      await User.findByIdAndUpdate(req.user._id, { avatar: newAsset._id });
      
      const command = new PutObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: filePath, ContentType: contentType });
      const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });

      // Send back the clean public URL for the frontend
      res.status(200).json({
        uploadUrl,
        publicUrl: `/avatars/${newAsset.publicId}.${fileType}`,
      });

    } else {
      const userStore = await Store.findOne({ owner: req.user._id });
      if (!userStore) {
        return res.status(403).json({ message: 'User does not own a store.' });
      }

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
    }

  } catch (error) {
    console.error("Error generating upload URL:", error);
    res.status(500).json({ message: "Could not generate upload URL" });
  }
};