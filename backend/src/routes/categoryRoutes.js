import express from 'express';
import {
    createCategory,
    getAllCategories,
    getCategoryFilters,
    getCategoryTree
} from '../controllers/categoryController.js';

import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

// --- Public route to get all categories ---
// This allows anyone to see the list of available categories.
router.get('/', getAllCategories);
router.get('/tree', getCategoryTree);
router.get('/:slug/filters', getCategoryFilters );
// --- Protected route to create a new category ---
// Only users with the 'MANAGE_CATEGORIES' permission (like admins) can create new ones.
router.post('/', authMiddleware, protect, hasPermission('MANAGE_CATEGORIES'), createCategory);

export default router;