import asyncHandler from 'express-async-handler';
import License from '../models/licenseModel.js';
import User from '../models/userModel.js';
import pool from '../config/db_sql.js';

/**
 * 1. GetLicenses —
 * !Route: GET /api/licenses
 * @desc Returns all license documents. Used to populate the license
 * selector when a seller uploads or edits a product.
 * @access Public
 */
export const getLicenses = asyncHandler(async (req, res) => {
    const licenses = await License.find({});
    res.json(licenses);
});

/**
 * 2. VerifyAssetLicense —
 * !Route: GET /api/licenses/verify
 * @desc Called by Roblox server scripts to check whether a specific Roblox
 * user (identified by robloxId) has a completed purchase of a product
 * (identified by productId, the MongoDB _id). Returns { authorized: true/false }.
 *
 * Security:
 *  - Requires X-License-Key header matching ROBLOX_LICENSE_KEY env var.
 *    Without this, anyone could enumerate which Roblox IDs own which products.
 *  - Only finds users whose Roblox account is verified (isVerified: true).
 *  - Always returns 200 with { authorized: false } on any lookup failure to
 *    avoid leaking whether a Roblox ID exists in our system.
 * @access Semi-public (key-gated)
 */
export const verifyAssetLicense = asyncHandler(async (req, res) => {
    // ── 1. Validate the license key ───────────────────────────────────────────
    const providedKey = req.headers['x-license-key'];
    const expectedKey = process.env.ROBLOX_LICENSE_KEY;

    if (!expectedKey) {
        // Misconfigured server — log and fail closed
        console.error('[LICENSE] ROBLOX_LICENSE_KEY env var is not set.');
        return res.json({ authorized: false });
    }

    if (!providedKey || providedKey !== expectedKey) {
        return res.status(401).json({ authorized: false });
    }

    // ── 2. Validate query params ──────────────────────────────────────────────
    const { robloxId, productId } = req.query;
    if (!robloxId || !productId) {
        return res.status(400).json({ authorized: false });
    }

    // ── 3. Find TechAeros user by verified Roblox ID ─────────────────────────
    // Only accepts verified accounts — prevents someone from putting any random
    // Roblox ID in their profile to claim another person's license.
    const user = await User.findOne({
        'roblox.robloxId': String(robloxId),
        'roblox.isVerified': true,
    }).select('_id').lean();

    if (!user) {
        // No verified TechAeros account linked to this Roblox ID
        return res.json({ authorized: false });
    }

    // ── 4. Check PostgreSQL for a completed purchase of this product ──────────
    const { rows } = await pool.query(
        `SELECT 1
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE o.mongo_user_id = $1
           AND o.order_status = 'completed'
           AND oi.mongo_product_id = $2
         LIMIT 1`,
        [user._id.toString(), productId]
    );

    const authorized = rows.length > 0;

    console.log(
        `[LICENSE] Roblox ${robloxId} → user ${user._id} → product ${productId}: ${authorized ? 'AUTHORIZED' : 'DENIED'}`
    );

    return res.json({ authorized });
});