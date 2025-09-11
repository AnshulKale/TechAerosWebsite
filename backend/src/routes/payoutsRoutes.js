import express from 'express';
import { getMyStorePayouts } from '../controllers/payoutsController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/mystore', authMiddleware, protect, getMyStorePayouts);

export default router;