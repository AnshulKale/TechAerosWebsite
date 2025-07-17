import r2 from './r2Client.js';
import { buildR2Key } from './filePathResolver.js';

export const generatePresignedURL = async (category, filename, operation = 'getObject') => {
  const Key = buildR2Key(category, filename);
  const params = {
    Bucket: process.env.R2_BUCKET,
    Key,
    Expires: 60 * 5, // 5 minutes
  };
  return r2.getSignedUrlPromise(operation, params);
};
