import express from 'express';
import { 
  getProducts, 
  createDraftProduct, 
  updateProductDetails,
  getProductBySlug,
  generateDownloadUrl,
  getSuggestions   
} from '../controllers/productController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// --- Product Search / List ---
router.route('/')
  .get(getProducts)
  .post(protect, admin, createDraftProduct);

// --- Autocomplete Suggestions ---
router.get('/suggestions', getSuggestions);  

// --- Product Slug ---
router.route('/:slug').get(getProductBySlug);

// --- File Download URL ---
router.post('/download-url', generateDownloadUrl);

// --- Update Product ---
router.route('/:id')
  .patch(protect, admin, updateProductDetails);

export default router;
