import express from 'express';
import { 
  createStore, 
  getMyStores, 
  updateMyStore, 
  getStoreBySlug, 
  getStoreFilters // ADD THIS IMPORT
} from '../controllers/storeController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// This handles POST requests to /api/stores to create a store
router.route('/')
  .post(protect, createStore);

// This specific route MUST come before any dynamic ':slug' or ':id' routes
router.route('/mystores')
  .get(protect, getMyStores);

// ADD THIS ROUTE for store filters - must come before the general ':slug' route
router.route('/:slug/filters')
  .get(getStoreFilters);

// This handles updating a specific store by its ID
router.route('/:id')
  .patch(protect, updateMyStore);

// This handles fetching a public store by its slug
// IMPORTANT: This should come LAST among the :slug routes
router.route('/:slug')
  .get(getStoreBySlug);

export default router;