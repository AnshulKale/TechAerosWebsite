import asyncHandler from 'express-async-handler';
import { GetObjectCommand } from "@aws-sdk/client-s3";
import Asset from '../models/assetModel.js';
import { r2 } from '../config/r2.js';

/**
 * 1. GetPublicAsset —
 * !Route: GET /api/assets/:publicId
 * @desc Streams a file from Cloudflare R2 directly to the browser. Looks up the
 * Asset document by publicId (strips any file extension from the URL param first),
 * fetches the object from R2 using its internalPath, and pipes the response body.
 * Sets a 1-year immutable cache header — safe because filenames are random hashes
 * and never reused.
 * @access Public
 */
export const getPublicAsset = asyncHandler(async (req, res) => {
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
});
