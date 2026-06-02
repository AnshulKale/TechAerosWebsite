import express from 'express';
import { getProductReviews, createOrUpdateReview, deleteReview } from '../controllers/reviewController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getProductReviews);
router.post('/', authMiddleware, protect, createOrUpdateReview);
router.delete('/:id', authMiddleware, protect, deleteReview);

export default router;
