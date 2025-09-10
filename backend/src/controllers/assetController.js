import Asset from '../models/assetModel.js';
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { r2 } from '../config/r2.js';

export const getPublicAsset = async (req, res) => {
  try {
    const { publicId } = req.params;
    const asset = await Asset.findOne({ publicId: publicId.split('.')[0] });

    if (!asset) {
      return res.status(404).send('Asset not found.');
    }

    const command = new GetObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: asset.internalPath,
    });
    
    const { Body, ContentType } = await r2.send(command);

    res.setHeader('Content-Type', ContentType || asset.contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    
    Body.pipe(res);
  } catch (error) {
    console.error("Error serving public asset:", error);
    res.status(500).send('Error retrieving asset.');
  }
};