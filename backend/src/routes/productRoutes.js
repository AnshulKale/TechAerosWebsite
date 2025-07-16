import express from 'express';
import { getProducts, createProduct } from '../controllers/productController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Chaining the route handlers for the same path '/'
router.route('/')
  .get(getProducts) // Anyone can view products
  .post(protect, admin, createProduct); // Only logged-in admins can create products

export default router;