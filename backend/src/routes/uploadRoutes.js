import express from 'express';
import { generateUploadUrl } from '../controllers/uploadController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// This route should be protected so only authenticated users can get an upload link
router.post('/generate-url', authMiddleware, protect, generateUploadUrl);

export default router;