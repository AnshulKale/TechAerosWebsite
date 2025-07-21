import express from 'express';
import { createStore } from '../controllers/storeController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Only logged-in admins can create a store
router.route('/').post(protect, admin, createStore);

export default router;