import asyncHandler from "express-async-handler";
import Product from "../../models/productModel.js";
import pool from "../../config/db_sql.js";

/** 12. Log Product View -
 * !Route: POST /api/products/:productId/view
 * This route logs a product view event for analytics purposes. It expects the storeId and visitorId in the request body. If a storeId is provided, it logs the view event to a PostgreSQL database with the 
 * visitorId, and also increments the lifetime view count for the product in MongoDB. The route returns a 202 Accepted status to indicate that the view has been logged for processing, without making the client wait for the database operations to complete.
 * Note: The visitorId is expected to be generated on the client side (e.g., using a UUID) and sent with the request to track unique visitors without requiring authentication. This allows us to gather analytics on product views while respecting user privacy.
 */
export const logProductView = asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const { storeId, visitorId } = req.body;

    if (!storeId) {
        return res.status(202).json({ message: 'Event accepted.' });
    }

    // Best-effort visitor country from CDN/proxy geo headers (2-letter ISO)
    const rawCountry = req.headers['cf-ipcountry'] || req.headers['x-vercel-ip-country'] || req.headers['x-country-code'] || null;
    const country = typeof rawCountry === 'string' && /^[A-Za-z]{2}$/.test(rawCountry) && rawCountry.toUpperCase() !== 'XX'
        ? rawCountry.toUpperCase() : null;

    // Log the event to PostgreSQL with the visitorId
    pool.query(
      'INSERT INTO analytics_events (type, product_id, store_id, visitor_id, country) VALUES ($1, $2, $3, $4, $5)',
      ['view', productId, storeId, visitorId, country] // 3. Pass it to the query
    ).catch(err => console.error('Failed to log view event to PostgreSQL:', err));
    
    // Increment the lifetime viewCount on the Product model in Mongo
    Product.updateOne({ _id: productId }, { $inc: { viewCount: 1 } })
        .catch(err => console.error('Failed to increment view count:', err));

    res.status(202).json({ message: 'View accepted for processing.' });
});