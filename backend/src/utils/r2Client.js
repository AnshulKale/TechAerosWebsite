import AWS from 'aws-sdk';

const r2 = new AWS.S3({
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  endpoint: new AWS.Endpoint(process.env.R2_ENDPOINT),
  signatureVersion: 'v4',
  region: 'auto',
});

export default r2;
