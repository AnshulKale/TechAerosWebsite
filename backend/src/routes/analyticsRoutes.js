import express from 'express';
import { logAnalyticsEvent, getDashboardAnalytics } from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// This endpoint will be called by the frontend to log an event
router.post('/log', protect, logAnalyticsEvent);
// router.get('/dashboard/:storeId', protect, getDashboardStats);

router.get('/dashboard/:storeId', protect, getDashboardAnalytics);
export default router;