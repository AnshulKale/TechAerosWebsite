import express from 'express';
import { createOrderInDb, createPayPalOrder, captureOrder, getMyStoreOrders } from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Route to create the placeholder order in YOUR database
router.post('/', protect, createOrderInDb);

// Route to create the order on PAYPAL's servers
router.post('/create-paypal-order', protect, createPayPalOrder);

// Route to capture the payment and finalize the order in our DB
router.post('/capture-paypal-order', protect, captureOrder);

// Route for creators to see their orders
router.get('/mystore', protect, getMyStoreOrders);

export default router;