import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  upload,
  getCredits,
  getPackages,
  createPurchaseOrder,
  capturePurchase,
  runObfuscation,
  getHistory,
  getDownloadUrl,
} from '../controllers/obfuscatorController.js';

const router = express.Router();

// All obfuscator routes require authentication
router.use(protect);

// Credits & packages
router.get('/credits',  getCredits);
router.get('/packages', getPackages);

// Credit purchase (PayPal)
router.post('/purchase/create',  createPurchaseOrder);
router.post('/purchase/capture', capturePurchase);

// Obfuscation run — multer handles the .lua/.luau file upload
router.post('/run', upload.single('file'), runObfuscation);

// History + re-download
router.get('/history',           getHistory);
router.get('/download/:jobId',   getDownloadUrl);

export default router;
