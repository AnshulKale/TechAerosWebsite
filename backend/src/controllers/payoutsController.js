import asyncHandler from 'express-async-handler';
import pool from '../config/db_sql.js';
import Store from '../models/storeModel.js';

/**
 * 1. GetMyStorePayouts —
 * !Route: GET /api/payouts/mystore?storeId=...
 * @desc Returns all payout records for a store from the PostgreSQL payouts table,
 * ordered newest first. Verifies the requesting user owns the store before returning.
 * Note: this only reads existing payout records — there is currently no function
 * that triggers a payout (writes to this table / sends money). That is pending.
 * @access Private
 */
export const getMyStorePayouts = asyncHandler(async (req, res) => {
  const { storeId } = req.query;
  if (!storeId) {
    res.status(400);
    throw new Error('Store ID is required');
  }

  const store = await Store.findOne({ _id: storeId, owner: req.user._id });
  if (!store) {
    res.status(403);
    throw new Error('Not authorized to view payouts for this store.');
  }

  const { rows: payouts } = await pool.query(
    `SELECT * FROM payouts WHERE mongo_store_id = $1 ORDER BY payout_date DESC`,
    [storeId]
  );

  res.json(payouts);
});
