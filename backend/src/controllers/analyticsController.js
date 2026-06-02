import asyncHandler from 'express-async-handler';
import pool from '../config/db_sql.js';
import Store from '../models/storeModel.js';
import Product from '../models/productModel.js';

/**
 * 1. LogAnalyticsEvent —
 * !Route: POST /api/analytics/event
 * @desc Fire-and-forget analytics event logger. Accepts impression, view, or
 * sale events and writes them to the analytics_events PostgreSQL table without
 * awaiting the result — the response is always 202 so the caller is never blocked.
 * @access Public
 */
export const logAnalyticsEvent = async (req, res) => {
  try {
    const { productId, storeId, type, visitorId } = req.body;
    const validTypes = ['impression', 'view', 'sale'];
    if (!productId || !storeId || !validTypes.includes(type)) {
      return res.status(400).json({ message: 'productId, storeId, and a valid type are required.' });
    }
    // Fire-and-forget: do not await — analytics must never slow down the caller.
    pool.query(
      'INSERT INTO analytics_events (type, product_id, store_id, visitor_id) VALUES ($1, $2, $3, $4)',
      [type, productId, storeId, visitorId]
    ).catch(err => console.error('Failed to log event to PostgreSQL:', err));

    res.status(202).json({ message: 'Event accepted for processing.' });
  } catch (error) {
    // Always return 202 — analytics failures are silent to the frontend.
    res.status(202).json({ message: 'Event accepted for processing.' });
  }
};

/**
 * 2. GetDashboardAnalytics —
 * !Route: GET /api/analytics/:storeId/dashboard
 * @desc Returns daily impression/view/sales totals for a store over a date range
 * (defaults to last 30 days). Reads from the pre-aggregated daily_product_stats
 * table. Gap-fills every day in the range with zeros so the chart has no holes.
 * @access Private
 */
export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const { storeId } = req.params;
  const { from, to } = req.query;

  const startDate = from ? new Date(from) : new Date(new Date().setDate(new Date().getDate() - 29));
  const endDate = to ? new Date(to) : new Date();

  // Step 1: Fetch aggregated data that exists within the date range.
  const query = `
    SELECT
      date_trunc('day', date)::date AS date,
      SUM(impression_count) AS "impressionCount",
      SUM(view_count) AS "viewCount",
      SUM(sales_count) AS "salesCount"
    FROM daily_product_stats
    WHERE store_id = $1 AND date >= $2 AND date <= $3
    GROUP BY date_trunc('day', date)
    ORDER BY date;
  `;
  const { rows: stats } = await pool.query(query, [storeId, startDate, endDate]);

  // Step 2: Pre-fill every day in the range with zeros to avoid chart gaps.
  const dataMap = new Map();
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const dateString = d.toISOString().split('T')[0];
    dataMap.set(dateString, { date: dateString, impressionCount: 0, viewCount: 0, salesCount: 0 });
  }

  // Step 3: Merge real data into the map, overwriting zeros where data exists.
  stats.forEach(row => {
    const dateString = new Date(row.date).toISOString().split('T')[0];
    if (dataMap.has(dateString)) {
      dataMap.set(dateString, {
        date: dateString,
        impressionCount: parseInt(row.impressionCount, 10) || 0,
        viewCount: parseInt(row.viewCount, 10) || 0,
        salesCount: parseInt(row.salesCount, 10) || 0,
      });
    }
  });

  res.json(Array.from(dataMap.values()));
});

/**
 * 3. GetEarningsData —
 * !Route: GET /api/analytics/:storeId/earnings
 * @desc Returns a per-item earnings breakdown for a store's completed orders.
 * Queries the PostgreSQL orders + order_items tables (not MongoDB — orders live
 * in PostgreSQL). Calculates a 10% platform fee and net earning per item.
 * Ownership of the store is verified before returning data.
 * @access Private
 */
export const getEarningsData = asyncHandler(async (req, res) => {
  const { storeId } = req.params;

  const store = await Store.findOne({ _id: storeId, owner: req.user._id });
  if (!store) {
    return res.status(403).json({ message: 'You are not authorized to view this data.' });
  }

  const { rows } = await pool.query(
    `SELECT o.created_at, oi.name AS product_name, oi.price, oi.id AS item_id
     FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     WHERE oi.mongo_store_id = $1 AND o.order_status = 'completed'
     ORDER BY o.created_at DESC`,
    [storeId]
  );

  const earnings = rows.map(row => {
    const revenue = row.price;
    const platformFee = Math.round(revenue * 0.10);
    const netEarning = revenue - platformFee;
    return {
      uniqueKey: row.item_id,
      date: row.created_at,
      productName: row.product_name,
      revenue,
      platformFee,
      netEarning,
    };
  });

  res.json(earnings);
});

/**
 * 4. GetProductPerformance —
 * !Route: GET /api/analytics/:storeId/performance
 * @desc Returns per-product daily sales data shaped for a Recharts multi-line chart.
 * Each object in the response has a date key plus one key per product name, e.g.:
 * { date: "Apr 21", "Sword Pack": 3, "Magic Wand": 1 }
 * Fetches sales from PostgreSQL daily_product_stats, then resolves product names
 * from MongoDB in a single batched query.
 * @access Private
 */
export const getProductPerformance = asyncHandler(async (req, res) => {
  const { storeId } = req.params;
  const { from, to } = req.query;
  const startDate = from ? new Date(from) : new Date(new Date().setDate(new Date().getDate() - 29));
  const endDate = to ? new Date(to) : new Date();

  const { rows: stats } = await pool.query(
    `SELECT date, product_id, SUM(sales_count) AS sales
     FROM daily_product_stats
     WHERE store_id = $1 AND date >= $2 AND date <= $3 AND sales_count > 0
     GROUP BY date, product_id
     ORDER BY date;`,
    [storeId, startDate, endDate]
  );

  if (stats.length === 0) {
    return res.json([]);
  }

  // Batch-resolve product names from MongoDB using the IDs returned by PostgreSQL.
  const productIds = [...new Set(stats.map(s => s.product_id))];
  const products = await Product.find({ _id: { $in: productIds } }).select('name');
  const productMap = new Map(products.map(p => [p._id.toString(), p.name]));

  // Build a { date: "Apr 21", "Product A": 3, "Product B": 1 } shape for Recharts.
  const performanceData = {};
  stats.forEach(stat => {
    const dateStr = new Date(stat.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (!performanceData[dateStr]) {
      performanceData[dateStr] = { date: dateStr };
    }
    const productName = productMap.get(stat.product_id);
    if (productName) {
      if (!performanceData[dateStr][productName]) {
        performanceData[dateStr][productName] = 0;
      }
      performanceData[dateStr][productName] += parseInt(stat.sales, 10);
    }
  });

  res.json(Object.values(performanceData));
});
