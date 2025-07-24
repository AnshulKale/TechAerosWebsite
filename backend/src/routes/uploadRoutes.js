import express from 'express';
import { generateUploadUrl } from '../controllers/uploadController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// This route must be protected so only logged-in users can get an upload link
router.post('/generate-url', protect, generateUploadUrl);

export default router;