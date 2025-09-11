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

// --- THE FIX: Specific routes now come BEFORE dynamic routes ---

// This specific route MUST come before any dynamic ':slug' or ':id' routes
router.get('/mystores', authMiddleware, protect, getMyStores);

// This route for store filters also MUST come before the general ':slug' route
router.get('/:slug/filters', getStoreFilters);

// --- Dynamic routes now come AFTER specific routes ---

// This handles fetching a public store by its slug
router.get('/:slug', getStoreBySlug);

// This handles updating a specific store by its ID
router.patch('/:id', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), updateMyStore);

// This handles POST requests to create a store
router.post('/', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), createStore);

export default router;