import express from 'express';
import { getCart, addToCart, removeFromCart, clearCart } from '../controllers/cartController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(authMiddleware, protect, getCart);
router.route('/add').post(authMiddleware, protect, addToCart);
router.route('/remove/:productId').delete(authMiddleware, protect, removeFromCart);
router.route('/clear').delete(authMiddleware, protect, clearCart);

export default router;