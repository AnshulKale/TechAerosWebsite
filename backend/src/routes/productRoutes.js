import express from 'express';

import { getProducts, createDraftProduct, updateProductDetails,getProductBySlug,generateDownloadUrl, getMyStoreProducts, deleteProduct, getProductForEdit, deleteProductImage, deleteProductFile, getSuggestions, logProductView  } from '../controllers/productController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// --- Product Search / List ---
router.route('/')
  .get(getProducts)
  .post(protect, admin, createDraftProduct);


// Fetches all products for a specific store ID owned by the user
router.get('/mystore/:storeId', protect, getMyStoreProducts);

router.get('/:id/edit', protect, admin, getProductForEdit)


// --- Autocomplete Suggestions ---
router.get('/suggestions', getSuggestions);  

// --- Product Slug ---
router.route('/:slug').get(getProductBySlug);

// --- File Download URL ---
router.post('/download-url', generateDownloadUrl);


router.delete('/:id/images', protect, admin, deleteProductImage);
router.delete('/:id/files', protect, admin, deleteProductFile);


router.route('/:id')
  .patch(protect, admin, updateProductDetails)
  .delete(protect, admin, deleteProduct);

router.post('/:productId/view', logProductView);

export default router;
