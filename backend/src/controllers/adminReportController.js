import asyncHandler from 'express-async-handler';
import Report from '../models/reportModel.js';
import User from '../models/userModel.js';
import Product from '../models/productModel.js';
import Notification from '../models/notificationModel.js';
import sendEmail from '../utils/sendEmail.js';

/**
 * 1. GetAllReports —
 * !Route: GET /api/admin/reports
 * @desc Returns all reports sorted newest first, with reporter username,
 * reportedSeller username, and reportedProduct name/slug populated.
 * @access Private — Admin/Moderator
 */
export const getAllReports = asyncHandler(async (req, res) => {
    const reports = await Report.find({})
        .sort({ createdAt: -1 })
        .populate('reporter', 'username')
        .populate('reportedSeller', 'username')
        .populate('reportedProduct', 'name slug');

    res.json(reports);
});

/**
 * 2. GetReportById —
 * !Route: GET /api/admin/reports/:id
 * @desc Returns a single report by ID with fuller populate for the detail view.
 * @access Private — Admin/Moderator
 */
export const getReportById = asyncHandler(async (req, res) => {
    const report = await Report.findById(req.params.id)
        .populate('reporter', 'username')
        .populate('reportedSeller', 'username email')
        .populate('reportedProduct', 'name slug');

    if (!report) {
        res.status(404);
        throw new Error('Report not found');
    }
    res.json(report);
});

/**
 * 3. AddModeratorMessage —
 * !Route: POST /api/admin/reports/:id/message
 * @desc Appends a moderator message to the report's communicationLog and
 * sends an in-app notification to the reported seller.
 * @access Private — Admin/Moderator
 */
export const addModeratorMessage = asyncHandler(async (req, res) => {
    const { text } = req.body;

    const report = await Report.findById(req.params.id);
    if (!report) {
        res.status(404);
        throw new Error('Report not found');
    }

    const message = {
        sender: req.user._id,
        senderType: 'Moderator',
        text,
    };

    report.communicationLog.push(message);
    await report.save();

    // Notify the seller (reportedSeller, not reportedUser — field name is reportedSeller in schema)
    await Notification.create({
        user: report.reportedSeller,
        title: `Update on your reported content`,
        message: `A moderator has sent you a message regarding report #${report._id.toString().substring(0, 8)}.`,
        link: `/dashboard?tab=reports`,
    });

    res.status(201).json({ message: 'Message added' });
});

/**
 * 4. PerformModeratorAction —
 * !Route: POST /api/admin/reports/:id/action
 * @desc Applies a moderation action to a report. Valid actions: WARN_USER,
 * DELETE_PRODUCT, TEMPBAN_USER, PERMABAN_USER, RESOLVE, DISMISS.
 * Sends a warning email for WARN_USER. Updates report.status on all actions.
 * @access Private — Admin/Moderator
 */
export const performModeratorAction = asyncHandler(async (req, res) => {
    const { action, details } = req.body;

    const report = await Report.findById(req.params.id)
        .populate('reportedSeller')
        .populate('reportedProduct');

    if (!report) {
        res.status(404);
        throw new Error('Report not found');
    }

    const reportedSeller = report.reportedSeller;
    const reportedProduct = report.reportedProduct;

    switch (action) {
        case 'WARN_USER':
            await sendEmail({
                email: reportedSeller.email,
                subject: `[Warning] A note regarding your content on TechAeros`,
                message: `This is a formal warning regarding your product "${reportedProduct.name}". It has been found to violate our terms of service. Please review our policies to avoid further action.`
            });
            report.status = 'In Review';
            break;

        case 'DELETE_PRODUCT':
            if (reportedProduct) {
                reportedProduct.isDeleted = true;
                await reportedProduct.save();
            }
            report.status = 'Resolved';
            break;

        case 'TEMPBAN_USER':
            reportedSeller.isBanned = true;
            await reportedSeller.save();
            report.status = 'Resolved';
            break;

        case 'PERMABAN_USER':
            reportedSeller.isBanned = true;
            await reportedSeller.save();
            report.status = 'Resolved';
            break;

        case 'RESOLVE':
            report.status = 'Resolved';
            break;

        case 'DISMISS':
            report.status = 'Dismissed';
            break;

        default:
            res.status(400);
            throw new Error('Invalid action');
    }

    await report.save();
    res.json({ message: `Action '${action}' performed successfully.` });
});
