import express from 'express';
import {
  createStore,
  getMyStores,
  updateMyStore,
  getStoreBySlug,
  getStoreFilters,
  deleteStore
} from '../controllers/storeController.js';
import {
  getDraft,
  saveDraft,
  publishPage,
  getPublished,
  resetPage,
} from '../controllers/storePageController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

router.get('/mystores', authMiddleware, protect, getMyStores);

// ── Store page builder ──────────────────────────────────────────────────
// Public: published JSON for the store page renderer
router.get('/:slug/page/published', getPublished);

// Owner-only: draft CRUD + publish
router.get('/:id/page/draft', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), getDraft);
router.patch('/:id/page/draft', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), saveDraft);
router.post('/:id/page/publish', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), publishPage);
router.delete('/:id/page', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), resetPage);

// ── Existing routes ─────────────────────────────────────────────────────
router.get('/:slug/filters', getStoreFilters);

router.get('/:slug', getStoreBySlug);

router.patch('/:id', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), updateMyStore);

router.post('/', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), createStore);

router.delete('/:id', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), deleteStore);

export default router;