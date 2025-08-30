import express from 'express';
// Add getProductPerformance to the import
import { logAnalyticsEvent, getDashboardAnalytics, getEarningsData, getProductPerformance } from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/log', protect, logAnalyticsEvent);
router.get('/dashboard/:storeId', protect, getDashboardAnalytics);
router.get('/earnings/:storeId', protect, getEarningsData);

// Add the new route for the Product Performance chart
router.get('/product-performance/:storeId', protect, getProductPerformance);

export default router;