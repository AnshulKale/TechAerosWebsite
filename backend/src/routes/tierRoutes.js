import express from 'express';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { getTierPlans, createTierOrder, captureTierOrder } from '../controllers/tierController.js';

const router = express.Router();

// Public — pricing display
router.get('/plans', getTierPlans);

// Authenticated — purchase flow (one-time PayPal orders)
router.post('/purchase/create', authMiddleware, protect, createTierOrder);
router.post('/purchase/capture', authMiddleware, protect, captureTierOrder);

export default router;
