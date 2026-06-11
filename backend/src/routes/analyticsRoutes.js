import express from 'express';
import { logAnalyticsEvent, getDashboardAnalytics, getStoreOverview, getEarningsData, getProductPerformance } from '../controllers/analyticsController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/log', logAnalyticsEvent);
// Assuming any logged-in user who owns the store can view analytics
router.get('/dashboard/:storeId', authMiddleware, protect, getDashboardAnalytics);
router.get('/overview/:storeId', authMiddleware, protect, getStoreOverview);
router.get('/earnings/:storeId', authMiddleware, protect, getEarningsData);
router.get('/product-performance/:storeId', authMiddleware, protect, getProductPerformance);

export default router;