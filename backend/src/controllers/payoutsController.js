import asyncHandler from 'express-async-handler';
import pool from '../config/db_sql.js';
import Store from '../models/storeModel.js'; // To verify store ownership

/**
 * @desc    Get all payouts for a creator's store
 * @route   GET /api/payouts/mystore
 * @access  Private
 */
export const getMyStorePayouts = asyncHandler(async (req, res) => {
    const { storeId } = req.query;
    if (!storeId) {
        res.status(400);
        throw new Error('Store ID is required');
    }

    // Verify the user owns the store
    const store = await Store.findOne({ _id: storeId, owner: req.user._id });
    if (!store) {
        res.status(403);
        throw new Error('Not authorized to view payouts for this store.');
    }

    // Fetch all payout records for this store
    const { rows: payouts } = await pool.query(
        `SELECT * FROM payouts WHERE mongo_store_id = $1 ORDER BY payout_date DESC`,
        [storeId]
    );

    res.json(payouts);
});