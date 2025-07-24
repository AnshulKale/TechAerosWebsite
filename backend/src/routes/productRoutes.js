import express from 'express';
import { getProducts, createDraftProduct, updateProductDetails } from '../controllers/productController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(getProducts)
  .post(protect, admin, createDraftProduct);

router.route('/:id')
  .patch(protect, admin, updateProductDetails);

export default router;