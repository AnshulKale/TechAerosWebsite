import express from 'express';
import { getMyStorePayouts } from '../controllers/payoutsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/mystore', protect, getMyStorePayouts);

export default router;