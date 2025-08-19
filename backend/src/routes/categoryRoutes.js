import express from 'express';
import { getCategories, getCategoryFilters, createCategory, getAllCategories, getCategoryTree } from '../controllers/categoryController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// It must come before the dynamic '/:slug' route to be matched correctly
router.get('/all', getAllCategories);

// Chain the GET (public) and POST (admin-only) routes for the base path
router.get('/tree', getCategoryTree);

router.route('/')
  .get(getCategories)
  .post(protect, admin, createCategory);

router.get('/:slug/filters', getCategoryFilters);

export default router;