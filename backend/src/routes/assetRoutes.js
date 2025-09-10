import express from 'express';
import { getPublicAsset } from '../controllers/assetController.js';

const router = express.Router();

// This route will handle URLs like /avatars/xyz123.png
router.get('/avatars/:publicId', getPublicAsset);

export default router;