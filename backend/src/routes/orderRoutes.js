import express from 'express';
import { createOrder, captureOrder  } from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// This endpoint will be called when the user proceeds to checkout
router.post('/', protect, createOrder);

// Add this new route for capturing the payment
router.post('/:orderId/capture', protect, captureOrder);

export default router;