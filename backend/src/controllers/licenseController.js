import asyncHandler from 'express-async-handler';
import License from '../models/licenseModel.js';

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