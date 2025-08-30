import express from 'express';
// Add getEarningsData to the import
import { logAnalyticsEvent, getDashboardAnalytics, getEarningsData } from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// This endpoint will be called by the frontend to log an event
router.post('/log', protect, logAnalyticsEvent);

router.get('/dashboard/:storeId', protect, getDashboardAnalytics);

// Add the new route for the PayoutsTab
router.get('/earnings/:storeId', protect, getEarningsData);

export default router;