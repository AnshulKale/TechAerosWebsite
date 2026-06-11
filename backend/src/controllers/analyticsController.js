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
/** Best-effort visitor country from CDN/proxy geo headers (2-letter ISO). */
const requestCountry = (req) => {
  const c = req.headers['cf-ipcountry']          // Cloudflare
    || req.headers['x-vercel-ip-country']        // Vercel
    || req.headers['x-country-code']             // generic proxies
    || null;
  return typeof c === 'string' && /^[A-Za-z]{2}$/.test(c) && c.toUpperCase() !== 'XX'
    ? c.toUpperCase()
    : null;
};

export const logAnalyticsEvent = async (req, res) => {
  try {
    const { productId, storeId, type, visitorId } = req.body;
    const validTypes = ['impression', 'view', 'sale'];
    if (!productId || !storeId || !validTypes.includes(type)) {
      return res.status(400).json({ message: 'productId, storeId, and a valid type are required.' });
    }
    // Fire-and-forget: do not await — analytics must never slow down the caller.
    pool.query(
      'INSERT INTO analytics_events (type, product_id, store_id, visitor_id, country) VALUES ($1, $2, $3, $4, $5)',
      [type, productId, storeId, visitorId, requestCountry(req)]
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
 * 2b. GetStoreOverview —
 * !Route: GET /api/analytics/overview/:storeId?from=&to=
 * @desc One call powering the whole analytics dashboard:
 *   • summary KPIs (revenue, sales, views, impressions, conversion, AOV,
 *     buyers) for the period AND the immediately-preceding period of the
 *     same length, so the frontend can render deltas
 *   • daily revenue/sales series
 *   • top products (revenue, sales, views, conversion)
 *   • customers (new vs returning, top buyers)
 *   • regions (visitor countries from analytics_events.country — collected
 *     going forward; older events fall into "Unknown")
 * @access Private (store owner)
 */
export const getStoreOverview = asyncHandler(async (req, res) => {
  const { storeId } = req.params;
  const { from, to } = req.query;

  const store = await Store.findOne({ _id: storeId, owner: req.user._id });
  if (!store) return res.status(403).json({ message: 'You are not authorized to view this data.' });

  const endDate = to ? new Date(to) : new Date();
  const startDate = from ? new Date(from) : new Date(new Date().setDate(endDate.getDate() - 29));
  const spanMs = Math.max(endDate - startDate, 24 * 60 * 60 * 1000);
  const prevStart = new Date(startDate.getTime() - spanMs);
  const prevEnd = startDate;

  // ── Sales + revenue (PG orders) for a window ──
  const salesSummary = async (s, e) => {
    const { rows } = await pool.query(
      `SELECT COALESCE(SUM(oi.price),0) AS revenue,
              COUNT(oi.id)              AS sales,
              COUNT(DISTINCT o.id)      AS orders,
              COUNT(DISTINCT o.mongo_user_id) AS buyers
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE oi.mongo_store_id = $1 AND o.order_status = 'completed'
         AND o.created_at >= $2 AND o.created_at < $3`,
      [storeId, s, e]
    );
    const r = rows[0];
    return {
      revenue: parseFloat(r.revenue) || 0,
      sales:   parseInt(r.sales, 10) || 0,
      orders:  parseInt(r.orders, 10) || 0,
      buyers:  parseInt(r.buyers, 10) || 0,
    };
  };

  // ── Traffic (pre-aggregated daily stats) for a window ──
  const trafficSummary = async (s, e) => {
    const { rows } = await pool.query(
      `SELECT COALESCE(SUM(impression_count),0) AS impressions,
              COALESCE(SUM(view_count),0)       AS views
       FROM daily_product_stats
       WHERE store_id = $1 AND date >= $2 AND date < $3`,
      [storeId, s, e]
    );
    return {
      impressions: parseInt(rows[0].impressions, 10) || 0,
      views:       parseInt(rows[0].views, 10) || 0,
    };
  };

  const [curSales, prevSales, curTraffic, prevTraffic] = await Promise.all([
    salesSummary(startDate, endDate),
    salesSummary(prevStart, prevEnd),
    trafficSummary(startDate, endDate),
    trafficSummary(prevStart, prevEnd),
  ]);

  // ── Daily revenue series (gap-filled) ──
  const { rows: revRows } = await pool.query(
    `SELECT date_trunc('day', o.created_at)::date AS date,
            COALESCE(SUM(oi.price),0) AS revenue,
            COUNT(oi.id)              AS sales
     FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     WHERE oi.mongo_store_id = $1 AND o.order_status = 'completed'
       AND o.created_at >= $2 AND o.created_at < $3
     GROUP BY 1 ORDER BY 1`,
    [storeId, startDate, endDate]
  );
  const revMap = new Map();
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const key = d.toISOString().split('T')[0];
    revMap.set(key, { date: key, revenue: 0, sales: 0 });
  }
  revRows.forEach(r => {
    const key = new Date(r.date).toISOString().split('T')[0];
    if (revMap.has(key)) revMap.set(key, { date: key, revenue: parseFloat(r.revenue) || 0, sales: parseInt(r.sales, 10) || 0 });
  });

  // ── Top products: revenue/sales from orders, views from daily stats ──
  const [{ rows: prodSales }, { rows: prodViews }] = await Promise.all([
    pool.query(
      `SELECT oi.mongo_product_id AS product_id,
              MAX(oi.name)        AS name,
              COALESCE(SUM(oi.price),0) AS revenue,
              COUNT(oi.id)        AS sales
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE oi.mongo_store_id = $1 AND o.order_status = 'completed'
         AND o.created_at >= $2 AND o.created_at < $3
       GROUP BY oi.mongo_product_id
       ORDER BY revenue DESC
       LIMIT 10`,
      [storeId, startDate, endDate]
    ),
    pool.query(
      `SELECT product_id, COALESCE(SUM(view_count),0) AS views
       FROM daily_product_stats
       WHERE store_id = $1 AND date >= $2 AND date < $3
       GROUP BY product_id`,
      [storeId, startDate, endDate]
    ),
  ]);
  const viewsByProduct = new Map(prodViews.map(r => [r.product_id, parseInt(r.views, 10) || 0]));
  // Include viewed-but-unsold products so sellers see what ISN'T converting
  const topProducts = prodSales.map(p => {
    const views = viewsByProduct.get(p.product_id) ?? 0;
    const sales = parseInt(p.sales, 10) || 0;
    return {
      productId: p.product_id,
      name: p.name,
      revenue: parseFloat(p.revenue) || 0,
      sales,
      views,
      conversion: views > 0 ? +(sales / views * 100).toFixed(1) : null,
    };
  });
  const soldIds = new Set(topProducts.map(p => p.productId));
  const viewedUnsold = [...viewsByProduct.entries()]
    .filter(([id, v]) => !soldIds.has(id) && v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.max(0, 10 - topProducts.length));
  if (viewedUnsold.length > 0) {
    const docs = await Product.find({ _id: { $in: viewedUnsold.map(([id]) => id) } }).select('name');
    const nameMap = new Map(docs.map(d => [d._id.toString(), d.name]));
    for (const [id, views] of viewedUnsold) {
      topProducts.push({ productId: id, name: nameMap.get(id) ?? 'Deleted product', revenue: 0, sales: 0, views, conversion: 0 });
    }
  }

  // ── Customers: new vs returning + top buyers ──
  const { rows: buyerRows } = await pool.query(
    `WITH store_orders AS (
       SELECT o.id, o.mongo_user_id, o.buyer_username, o.created_at,
              SUM(oi.price) AS order_total
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE oi.mongo_store_id = $1 AND o.order_status = 'completed'
       GROUP BY o.id
     )
     SELECT mongo_user_id,
            MAX(buyer_username)             AS username,
            COUNT(*) FILTER (WHERE created_at >= $2 AND created_at < $3) AS orders_in_range,
            COALESCE(SUM(order_total) FILTER (WHERE created_at >= $2 AND created_at < $3), 0) AS spent_in_range,
            MIN(created_at)                 AS first_order_at
     FROM store_orders
     GROUP BY mongo_user_id
     HAVING COUNT(*) FILTER (WHERE created_at >= $2 AND created_at < $3) > 0`,
    [storeId, startDate, endDate]
  );
  let newBuyers = 0, returningBuyers = 0;
  const topCustomers = buyerRows
    .map(b => ({
      username: b.username ?? 'Unknown',
      orders: parseInt(b.orders_in_range, 10) || 0,
      spent: parseFloat(b.spent_in_range) || 0,
      isNew: new Date(b.first_order_at) >= startDate,
    }))
    .sort((a, b) => b.spent - a.spent);
  topCustomers.forEach(b => { b.isNew ? newBuyers++ : returningBuyers++; });

  // ── Regions (raw events — country captured going forward) ──
  let regions = [];
  try {
    const { rows } = await pool.query(
      `SELECT COALESCE(country, '??') AS country,
              COUNT(*) FILTER (WHERE type = 'view') AS views,
              COUNT(*) FILTER (WHERE type = 'sale') AS sales
       FROM analytics_events
       WHERE store_id = $1 AND created_at >= $2 AND created_at < $3
       GROUP BY 1 ORDER BY views DESC
       LIMIT 12`,
      [storeId, startDate, endDate]
    );
    regions = rows.map(r => ({
      country: r.country === '??' ? 'Unknown' : r.country,
      views: parseInt(r.views, 10) || 0,
      sales: parseInt(r.sales, 10) || 0,
    }));
  } catch (err) {
    console.error('[ANALYTICS] region query failed (country column missing?):', err.message);
  }

  const pct = (cur, prev) => (prev > 0 ? +(((cur - prev) / prev) * 100).toFixed(1) : null);

  res.json({
    range: { from: startDate, to: endDate },
    summary: {
      revenue:     { value: curSales.revenue, prev: prevSales.revenue, delta: pct(curSales.revenue, prevSales.revenue) },
      netRevenue:  { value: +(curSales.revenue * 0.9).toFixed(2), prev: +(prevSales.revenue * 0.9).toFixed(2), delta: pct(curSales.revenue, prevSales.revenue) },
      sales:       { value: curSales.sales, prev: prevSales.sales, delta: pct(curSales.sales, prevSales.sales) },
      orders:      { value: curSales.orders, prev: prevSales.orders, delta: pct(curSales.orders, prevSales.orders) },
      buyers:      { value: curSales.buyers, prev: prevSales.buyers, delta: pct(curSales.buyers, prevSales.buyers) },
      views:       { value: curTraffic.views, prev: prevTraffic.views, delta: pct(curTraffic.views, prevTraffic.views) },
      impressions: { value: curTraffic.impressions, prev: prevTraffic.impressions, delta: pct(curTraffic.impressions, prevTraffic.impressions) },
      conversion:  {
        value: curTraffic.views > 0 ? +(curSales.sales / curTraffic.views * 100).toFixed(2) : 0,
        prev:  prevTraffic.views > 0 ? +(prevSales.sales / prevTraffic.views * 100).toFixed(2) : 0,
        delta: null,
      },
      aov: {
        value: curSales.orders > 0 ? +(curSales.revenue / curSales.orders).toFixed(2) : 0,
        prev:  prevSales.orders > 0 ? +(prevSales.revenue / prevSales.orders).toFixed(2) : 0,
        delta: null,
      },
    },
    revenueSeries: Array.from(revMap.values()),
    funnel: { impressions: curTraffic.impressions, views: curTraffic.views, sales: curSales.sales },
    topProducts,
    customers: { newBuyers, returningBuyers, top: topCustomers.slice(0, 8) },
    regions,
  });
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
