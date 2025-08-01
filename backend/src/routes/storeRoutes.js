import express from 'express';
import { createStore, getMyStores, updateMyStore, getStoreBySlug } from '../controllers/storeController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// This handles POST requests to /api/stores to create a store
router.route('/')
  .post(protect, createStore);

// This specific route MUST come before any dynamic ':slug' or ':id' routes
router.route('/mystores')
  .get(protect, getMyStores);

// This handles updating a specific store by its ID
router.route('/:id')
  .patch(protect, updateMyStore);

// This handles fetching a public store by its slug
router.route('/:slug')
  .get(getStoreBySlug);

export default router;