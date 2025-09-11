import Report from '../models/reportModel.js';
import User from '../models/userModel.js';
import Product from '../models/productModel.js';
import Notification from '../models/notificationModel.js';
import sendEmail from '../utils/sendEmail.js';

// @desc    Get all reports
// @route   GET /api/admin/reports
// @access  Private/Admin/Moderator
export const getAllReports = async (req, res) => {
    try {
        const reports = await Report.find({})
            .sort({ createdAt: -1 })
            .populate('reporter', 'username')
            .populate('reportedSeller', 'username')
            .populate('reportedProduct', 'name slug');

        res.json(reports);
    } catch (error) {
        // --- THIS IS THE FIX ---
        // Log the specific error to the backend console for debugging.
        console.error('--- ERROR FETCHING ADMIN REPORTS ---');
        console.error(error);
        console.error('------------------------------------');

        res.status(500).json({ message: 'Server Error: Could not fetch reports.' });
    }
};

// @desc    Get report by ID
// @route   GET /api/admin/reports/:id
// @access  Private/Admin/Moderator
export const getReportById = async (req, res) => {
    try {
        const report = await Report.findById(req.params.id)
            .populate('reporter', 'username')
            .populate('reportedSeller', 'username email')
            .populate('reportedProduct', 'name slug');

        if (report) {
            res.json(report);
        } else {
            res.status(404).json({ message: 'Report not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Add a message to a report's communication log
// @route   POST /api/admin/reports/:id/message
// @access  Private/Admin/Moderator
export const addModeratorMessage = async (req, res) => {
    const { text } = req.body;

    try {
        const report = await Report.findById(req.params.id);

        if (!report) {
            return res.status(404).json({ message: 'Report not found' });
        }

        const message = {
            sender: req.user._id,
            senderType: 'Moderator',
            text,
        };

        report.communicationLog.push(message);
        await report.save();

        // Notify the reported user
        await Notification.create({
            user: report.reportedUser,
            title: `Update on your reported content`,
            message: `A moderator has sent you a message regarding report #${report._id.toString().substring(0, 8)}.`,
            link: `/dashboard?tab=reports`, // A future link to a user-facing report view
        });

        res.status(201).json({ message: 'Message added' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};


// @desc    Perform a moderation action on a report
// @route   POST /api/admin/reports/:id/action
// @access  Private/Admin/Moderator
export const performModeratorAction = async (req, res) => {
    const { action, details } = req.body;

    try {
        const report = await Report.findById(req.params.id).populate('reportedUser').populate('reportedProduct');
        if (!report) {
            return res.status(404).json({ message: 'Report not found' });
        }
        
        const reportedUser = report.reportedUser;
        const reportedProduct = report.reportedProduct;
        
        switch (action) {
            case 'WARN_USER':
                await sendEmail({
                    email: reportedUser.email,
                    subject: `[Warning] A note regarding your content on TechAeros`,
                    message: `This is a formal warning regarding your product "${reportedProduct.name}". It has been found to violate our terms of service. Please review our policies to avoid further action.`
                });
                report.status = 'In Review';
                break;

            case 'DELETE_PRODUCT':
                if(reportedProduct) {
                    reportedProduct.isDeleted = true;
                    await reportedProduct.save();
                }
                report.status = 'Resolved';
                break;

            case 'TEMPBAN_USER':
                // In a real app, you'd add a ban expiry date.
                reportedUser.isBanned = true; 
                await reportedUser.save();
                report.status = 'Resolved';
                break;

            case 'PERMABAN_USER':
                reportedUser.isBanned = true;
                // Add a flag for permanent ban if your schema supports it
                await reportedUser.save();
                report.status = 'Resolved';
                break;

            case 'RESOLVE':
                report.status = 'Resolved';
                break;

            case 'DISMISS':
                report.status = 'Dismissed';
                break;
            
            default:
                return res.status(400).json({ message: 'Invalid action' });
        }

        await report.save();
        res.json({ message: `Action '${action}' performed successfully.` });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};