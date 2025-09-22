import express from 'express';
import { protect,authMiddleware } from '../middleware/authMiddleware.js';
import { 
    initiateOrder, 
    getMyOrders, 
    generateSecureDownloadUrl,
    createFakeOrder 
} from '../controllers/orderController.js';

const router = express.Router();

// Step 1: Create a pending order in our DB before sending user to PayPal
router.route('/initiate').post(protect, initiateOrder);

// Main route for fetching a user's completed orders
router.route('/myorders').get(protect, getMyOrders);

// Route to get a secure download link for a purchased file
router.route('/download-url').post(protect, generateSecureDownloadUrl);


router.route('/create-fake-order').post(protect, createFakeOrder);
import { createOrderInDb, createPayPalOrder, captureOrder, getMyStoreOrders } from '../controllers/orderController.js';




router.post('/', authMiddleware, protect, createOrderInDb);
router.post('/create-paypal-order', authMiddleware, protect, createPayPalOrder);
router.post('/capture-paypal-order', authMiddleware, protect, captureOrder);
router.get('/mystore', authMiddleware, protect, getMyStoreOrders);

export default router;