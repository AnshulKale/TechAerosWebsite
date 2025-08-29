import Report from '../models/reportModel.js';
import Product from '../models/productModel.js';
import User from '../models/userModel.js';
import Notification from '../models/notificationModel.js';
// import { sendEmail } from '../utils/sendEmail.js'; // Make sure this utility exists for emails

/**
 * @purpose Contains the business logic for creating, managing, and resolving reports.
 */

// --- Helper function to create notifications ---
const createNotification = async (userId, message, link = '') => {
  try {
    await Notification.create({ user: userId, message, link });
  } catch (error) {
    console.error(`Failed to create notification for user ${userId}:`, error);
  }
};

// @desc   Create a new product report
export const createReport = async (req, res) => {
  const { productId, reason, description } = req.body;
  const reporterId = req.user._id;

  if (!productId || !reason || !description) {
    return res.status(400).json({ message: 'Product ID, reason, and description are required.' });
  }

  try {
    const product = await Product.findById(productId).populate({ path: 'store', select: 'owner' });
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    if (!product.store || !product.store.owner) return res.status(404).json({ message: 'Product owner not found.' });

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
    
    // await sendEmail({ to: req.user.email, subject: 'Report Submitted', ... });
    // const seller = await User.findById(sellerId);
    // await sendEmail({ to: seller.email, subject: 'Product Under Review', ... });

    res.status(201).json(newReport);
  } catch (error) {
    console.error('Error creating report:', error);
    res.status(500).json({ message: 'Server error while creating report.' });
  }
};

// @desc   Get all reports for the staff dashboard
export const getReportsForDashboard = async (req, res) => {
  try {
    const reports = await Report.find({})
      .populate('reporter', 'name email')
      .populate('reportedProduct', 'name slug status')
      .populate('reportedSeller', 'name email strikes')
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching reports.' });
  }
};

// @desc   Update a report's status and apply penalties
export const resolveReport = async (req, res) => {
  const { reportId } = req.params;
  const { outcome, moderatorNotes, penalty } = req.body;

  if (!outcome) {
      return res.status(400).json({ message: 'An outcome is required to resolve a report.'});
  }

  try {
    const report = await Report.findById(reportId).populate('reportedProduct reportedSeller reporter');
    if (!report) return res.status(404).json({ message: 'Report not found.' });

    report.status = 'Resolved';
    report.outcome = outcome;
    report.moderatorNotes = moderatorNotes;
    
    const seller = report.reportedSeller;
    const product = report.reportedProduct;
    const reporter = report.reporter;

    if (penalty === 'strike') {
      seller.strikes = (seller.strikes || 0) + 1;
      // You can add logic here: if strikes >= 3, suspend the user.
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
  } catch (error) {
      console.error('Error resolving report:', error);
      res.status(500).json({ message: 'Server error resolving report.' });
  }
};

