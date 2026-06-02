import express from 'express';
import {createCategory, getAllCategories, getCategoryFilters, getCategoryTree} from '../controllers/categoryController.js';

import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

// !--- Public route to get all categories ---
router.get('/', getAllCategories);

router.get('/tree', getCategoryTree);

router.get('/:slug/filters', getCategoryFilters );

// !--- Protected route to create a new category ---
router.post('/', authMiddleware, protect, hasPermission('MANAGE_CATEGORIES'), createCategory);

export default router;