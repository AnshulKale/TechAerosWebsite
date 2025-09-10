import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { getMyOrders,generateSecureDownloadUrl,createFakeOrder  } from '../controllers/orderController.js';

const router = express.Router();

router.route('/myorders').get(protect, getMyOrders);
router.route('/download-url').post(protect, generateSecureDownloadUrl);
router.route('/create-fake-order').post(protect, createFakeOrder);

export default router;