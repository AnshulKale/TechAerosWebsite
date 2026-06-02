import express from 'express';
import multer from 'multer';
import { generateUploadUrl, uploadOptimizedImage } from '../controllers/uploadController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

const upload = multer({ storage: multer.memoryStorage()});


router.post('/generate-url', authMiddleware, protect, generateUploadUrl);

router.post('/optimize-image', authMiddleware, protect, upload.single('file'), uploadOptimizedImage);

export default router;