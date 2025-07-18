import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { r2 } from './r2Client.js';

export const getSignedUploadUrl = async (Key, ContentType) => {
  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET,
    Key,
    ContentType,
  });

  const url = await getSignedUrl(r2, command, { expiresIn: 60 });
  return url;
};

export const getSignedDownloadUrl = async (Key) => {
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET,
    Key,
  });

  const url = await getSignedUrl(r2, command, { expiresIn: 60 });
  return url;
};
