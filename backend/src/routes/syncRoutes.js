import express from 'express';
import { syncAllProducts } from '../controllers/syncController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// This route will trigger the full product sync.
// It is protected so that only a logged-in admin can run it.
router.route('/products').post(protect, admin, syncAllProducts);

export default router;
