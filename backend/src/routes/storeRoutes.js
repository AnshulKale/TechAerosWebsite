import express from 'express';
import { 
  createStore, 
  getMyStores, 
  updateMyStore, 
  getStoreBySlug, 
  getStoreFilters,
  deleteStore
} from '../controllers/storeController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();


router.get('/mystores', authMiddleware, protect, getMyStores);

router.get('/:slug/filters', getStoreFilters);

router.get('/:slug', getStoreBySlug);

router.patch('/:id', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), updateMyStore);

router.post('/', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), createStore);

router.delete('/:id', authMiddleware, protect, hasPermission('MANAGE_OWN_STORE'), deleteStore);

export default router;