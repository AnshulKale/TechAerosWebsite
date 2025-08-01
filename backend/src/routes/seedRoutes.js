import express from 'express';
// Update this to import the new seedAll function
import { seedAll } from '../controllers/seedController.js'; 
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// A single route to handle everything
router.post('/all', protect, admin, seedAll);

export default router;