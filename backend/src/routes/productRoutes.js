import express from 'express';
import { getProducts, createDraftProduct, updateProductDetails,getProductBySlug,generateDownloadUrl, getMyStoreProducts, deleteProduct, getProductForEdit, deleteProductImage, deleteProductFile} from '../controllers/productController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(getProducts)
  .post(protect, admin, createDraftProduct);

// Fetches all products for a specific store ID owned by the user
router.get('/mystore/:storeId', protect, getMyStoreProducts);

router.get('/:id/edit', protect, admin, getProductForEdit)

router.route('/:slug').get(getProductBySlug);
router.post('/download-url', generateDownloadUrl);

router.delete('/:id/images', protect, admin, deleteProductImage);
router.delete('/:id/files', protect, admin, deleteProductFile);

router.route('/:id')
  .patch(protect, admin, updateProductDetails)
  .delete(protect, admin, deleteProduct);

export default router;