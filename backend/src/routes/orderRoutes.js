import express from 'express';
import { protect,authMiddleware} from '../middleware/authMiddleware.js';
import { getMyOrders,generateSecureDownloadUrl,createFakeOrder  } from '../controllers/orderController.js';

const router = express.Router();

router.route('/myorders').get(protect, getMyOrders);
router.route('/download-url').post(protect, generateSecureDownloadUrl);
router.route('/create-fake-order').post(protect, createFakeOrder);
import { createOrderInDb, createPayPalOrder, captureOrder, getMyStoreOrders } from '../controllers/orderController.js';




router.post('/', authMiddleware, protect, createOrderInDb);
router.post('/create-paypal-order', authMiddleware, protect, createPayPalOrder);
router.post('/capture-paypal-order', authMiddleware, protect, captureOrder);
router.get('/mystore', authMiddleware, protect, getMyStoreOrders);

export default router;