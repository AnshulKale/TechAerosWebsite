import express from 'express';
import { uploadFile, getFileURL, deleteFile, listFilesByCategory,listObjects  } from '../controllers/r2Controller.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

router.post('/upload', verifyToken, upload.single('file'), uploadFile);
router.get('/file/:category/:filename', verifyToken, getFileURL);
router.delete('/file/:category/:filename', verifyToken, deleteFile);
router.get('/list/:category', verifyToken, listFilesByCategory);
router.get('/list', listObjects);

export default router;
