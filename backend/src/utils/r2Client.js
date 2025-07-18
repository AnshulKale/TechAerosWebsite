import { S3Client } from '@aws-sdk/client-s3';

// Debug: Log environment variables when this module loads
console.log('🔍 R2Client Debug - Environment Variables:', {
  R2_ENDPOINT: process.env.R2_ENDPOINT,
  R2_BUCKET: process.env.R2_BUCKET,
  R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID ? 'SET' : 'MISSING',
  R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY ? 'SET' : 'MISSING'
});

// If environment variables are missing, log a warning
if (!process.env.R2_ENDPOINT) {
  console.error('❌ R2_ENDPOINT is not set!');
}
if (!process.env.R2_ACCESS_KEY_ID) {
  console.error('❌ R2_ACCESS_KEY_ID is not set!');
}
if (!process.env.R2_SECRET_ACCESS_KEY) {
  console.error('❌ R2_SECRET_ACCESS_KEY is not set!');
}

export const r2 = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

console.log('✅ R2 Client initialized with endpoint:', process.env.R2_ENDPOINT);