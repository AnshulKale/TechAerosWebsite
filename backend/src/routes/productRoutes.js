import express from 'express';
import {
    getProducts,
    createDraftProduct,
    updateProductDetails,
    getProductBySlug,
    generateDownloadUrl,
    getMyStoreProducts,
    deleteProduct,
    getProductForEdit,
    deleteProductImage,
    deleteProductFile,
    getSuggestions,
    logProductView
} from '../controllers/productController.js';

// --- THE FIX ---
// 1. Import the new, consolidated auth middleware and the permission checker
import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

// --- Product Search / List (Public) ---
router.route('/').get(getProducts);

// --- Product Creation & Management (Requires Permissions) ---
// 2. Use the new middleware pattern
router.post('/', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), createDraftProduct);
router.get('/mystore/:storeId', authMiddleware, protect, getMyStoreProducts);
router.get('/:id/edit', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), getProductForEdit);
router.patch('/:id', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), updateProductDetails);
router.delete('/:id', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), deleteProduct);
router.delete('/:id/images', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), deleteProductImage);
router.delete('/:id/files', authMiddleware, protect, hasPermission('MANAGE_OWN_PRODUCTS'), deleteProductFile);

// --- Public Routes ---
router.get('/suggestions', getSuggestions);
router.get('/:slug', getProductBySlug); // Ensure this is after more specific routes like '/:id/edit'
router.post('/download-url', generateDownloadUrl);
router.post('/:productId/view', logProductView);

export default router;