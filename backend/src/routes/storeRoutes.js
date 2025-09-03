import express from 'express';
import { 
  createStore, 
  getMyStores, 
  updateMyStore, 
  getStoreBySlug, 
  getStoreFilters
} from '../controllers/storeController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

// Public route to get a store by its slug
router.get('/:slug', getStoreBySlug);

// Public route to get store filters
router.get('/:slug/filters', getStoreFilters);

// Protected routes for store management
router.post('/', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), createStore);
router.get('/mystores', authMiddleware, protect, getMyStores);
router.patch('/:id', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), updateMyStore);

export default router;