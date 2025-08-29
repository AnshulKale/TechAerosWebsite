import express from 'express';
import { protect, admin } from '../middleware/authMiddleware.js'; // You need an 'admin' middleware
import { createReport, getReportsForDashboard, resolveReport } from '../controllers/reportController.js';

/**
 * @purpose Defines the API endpoints for all report-related actions.
 */
const router = express.Router();

router.route('/')
  .post(protect, createReport); // A logged-in user can create a report

router.route('/dashboard')
  .get(protect, admin, getReportsForDashboard); // Only admins/mods can see the dashboard

router.route('/:reportId/resolve')
  .put(protect, admin, resolveReport); // Only admins/mods can resolve reports

export default router;

