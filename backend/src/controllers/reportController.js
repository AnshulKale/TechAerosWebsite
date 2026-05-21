import asyncHandler from 'express-async-handler';
import Report from '../models/reportModel.js';
import Product from '../models/productModel.js';
import Notification from '../models/notificationModel.js';

// Internal helper — not an Express handler, so NOT wrapped with asyncHandler.
// Failures are swallowed so a notification error never breaks the main response.
const createNotification = async (userId, message, link = '') => {
  try {
    await Notification.create({ user: userId, message, link });
  } catch (error) {
    console.error(`Failed to create notification for user ${userId}:`, error);
  }
};

/**
 * 1. CreateReport —
 * !Route: POST /api/reports
 * @desc Creates a report against a product. Looks up the product to find its store
 * owner (the seller being reported). Sets the product status to 'Under Review' and
 * sends in-app notifications to both the reporter and the seller.
 * @access Private
 */
export const createReport = asyncHandler(async (req, res) => {
  const { productId, reason, description } = req.body;
  const reporterId = req.user._id;

  if (!productId || !reason || !description) {
    res.status(400);
    throw new Error('Product ID, reason, and description are required.');
  }

  const product = await Product.findById(productId).populate({ path: 'store', select: 'owner' });
  if (!product) {
    res.status(404);
    throw new Error('Product not found.');
  }
  if (!product.store || !product.store.owner) {
    res.status(404);
    throw new Error('Product owner not found.');
  }

  const sellerId = product.store.owner;

  const newReport = await Report.create({
    reporter: reporterId,
    reportedProduct: productId,
    reportedSeller: sellerId,
    reason,
    description,
  });

  product.status = 'Under Review';
  await product.save();

  await createNotification(reporterId, `Your report for "${product.name}" was submitted.`);
  await createNotification(sellerId, `Your product "${product.name}" is under review.`);

  res.status(201).json(newReport);
});

/**
 * 2. GetReportsForDashboard —
 * !Route: GET /api/reports
 * @desc Returns all reports for the staff dashboard, sorted newest first.
 * Populates reporter, reportedProduct, and reportedSeller details.
 * @access Private — Admin/Moderator
 */
export const getReportsForDashboard = asyncHandler(async (req, res) => {
  const reports = await Report.find({})
    .populate('reporter', 'name email')
    .populate('reportedProduct', 'name slug status')
    .populate('reportedSeller', 'name email strikes')
    .sort({ createdAt: -1 });
  res.json(reports);
});

/**
 * 3. ResolveReport —
 * !Route: PATCH /api/reports/:reportId/resolve
 * @desc Resolves a report with an outcome. Optionally applies a 'strike' penalty
 * to the seller. If outcome is 'No Violation Found' and the product was Under Review,
 * the product status is restored to 'Published'. Notifies both parties on resolution.
 * @access Private — Admin/Moderator
 */
export const resolveReport = asyncHandler(async (req, res) => {
  const { reportId } = req.params;
  const { outcome, moderatorNotes, penalty } = req.body;

  if (!outcome) {
    res.status(400);
    throw new Error('An outcome is required to resolve a report.');
  }

  const report = await Report.findById(reportId).populate('reportedProduct reportedSeller reporter');
  if (!report) {
    res.status(404);
    throw new Error('Report not found.');
  }

  report.status = 'Resolved';
  report.outcome = outcome;
  report.moderatorNotes = moderatorNotes;

  const seller = report.reportedSeller;
  const product = report.reportedProduct;
  const reporter = report.reporter;

  if (penalty === 'strike') {
    seller.strikes = (seller.strikes || 0) + 1;
    await seller.save();
  }

  if (outcome === 'No Violation Found' && product.status === 'Under Review') {
    product.status = 'Published';
    await product.save();
  }

  await report.save();

  await createNotification(reporter._id, `Your report for "${product.name}" has been resolved.`);
  await createNotification(seller._id, `The review for "${product.name}" is complete. Outcome: ${outcome}.`);

  res.json(report);
});
