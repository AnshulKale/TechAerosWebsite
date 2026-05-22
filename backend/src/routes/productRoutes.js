import express from 'express';
import { getProducts, getProductBySlug, getSuggestions, getProductsByIds } from '../controllers/product/queryController.js';
import { createDraftProduct, updateProductDetails, deleteProduct, getProductForEdit, getMyStoreProducts } from '../controllers/product/crudController.js';
import { deleteProductImage, deleteProductFile, generateDownloadUrl, downloadAllFiles } from '../controllers/product/MediaController.js';
import { logProductView } from '../controllers/product/trackingController.js';

import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

// --- Public route for general product list ---
router.get('/', getProducts);

// --- Specific routes first (must be before /:slug) ---
router.get('/suggestions', getSuggestions);
router.get('/mystore/:storeId', authMiddleware, protect, getMyStoreProducts);
router.get('/:id/edit', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), getProductForEdit);
router.get('/:id/download-files', authMiddleware, protect, downloadAllFiles);

// --- Dynamic routes last ---
router.get('/:slug', getProductBySlug);

// --- POST/PATCH/DELETE routes ---
router.post('/', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), createDraftProduct);
router.post('/metadata', authMiddleware, protect, getProductsByIds);
router.patch('/:id', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), updateProductDetails);
router.delete('/:id', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), deleteProduct);
router.delete('/:id/images', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), deleteProductImage);
router.delete('/:id/files', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), deleteProductFile);
router.post('/download-url', authMiddleware, protect, generateDownloadUrl);
router.post('/:productId/view', logProductView);

export default router;