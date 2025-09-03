import express from 'express';
import { createOrderInDb, createPayPalOrder, captureOrder, getMyStoreOrders } from '../controllers/orderController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authMiddleware, protect, createOrderInDb);
router.post('/create-paypal-order', authMiddleware, protect, createPayPalOrder);
router.post('/capture-paypal-order', authMiddleware, protect, captureOrder);
router.get('/mystore', authMiddleware, protect, getMyStoreOrders);

export default router;