import pool from '../config/db_sql.js';
import Order from '../models/orderModel.js'; // Still needed for earnings data
import Store from '../models/storeModel.js'; // Still needed for ownership verification
import mongoose from 'mongoose';

/**
 * @desc   Log a single analytics event (e.g., an impression)
 * @route  POST /api/analytics/log
 * @access Private
 */
export const logAnalyticsEvent = async (req, res) => {
  try {
    // Add visitorId to the destructuring
    const { productId, storeId, type, visitorId } = req.body;
    
    const validTypes = ['impression', 'view', 'sale'];
    if (!productId || !storeId || !validTypes.includes(type)) {
      return res.status(400).json({ message: 'productId, storeId, and a valid type are required.' });
    }

    // Update the INSERT query to include the visitorId
    pool.query(
      'INSERT INTO analytics_events (type, product_id, store_id, visitor_id) VALUES ($1, $2, $3, $4)',
      [type, productId, storeId, visitorId]
    ).catch(err => console.error('Failed to log event to PostgreSQL:', err));
    
    res.status(202).json({ message: 'Event accepted for processing.' });
  } catch (error) {
    console.error('Initial error in logAnalyticsEvent:', error);
    res.status(202).json({ message: 'Event accepted for processing.' });
  }
};

/**
 * @desc   Get aggregated dashboard analytics for a dynamic date range from PostgreSQL
 * @route  GET /api/analytics/dashboard/:storeId
 * @access Private
 */
export const getDashboardAnalytics = async (req, res) => {
  try {
    const { storeId } = req.params;
    const { from, to } = req.query;

    const startDate = from ? new Date(from) : new Date(new Date().setDate(new Date().getDate() - 29));
    const endDate = to ? new Date(to) : new Date();

    const query = `
      SELECT
        generate_series(
          $1::date,
          $2::date,
          '1 day'::interval
        ) AS date,
        COALESCE(SUM(impression_count), 0) as "impressionCount",
        COALESCE(SUM(view_count), 0) as "viewCount",
        COALESCE(SUM(sales_count), 0) as "salesCount"
      FROM
        generate_series($1::date, $2::date, '1 day'::interval) AS dates
      LEFT JOIN
        daily_product_stats ON dates.date = daily_product_stats.date AND daily_product_stats.store_id = $3
      GROUP BY
        dates.date
      ORDER BY
        dates.date;
    `;
    
    const { rows } = await pool.query(query, [startDate, endDate, storeId]);
    res.json(rows);

  } catch (error) {
    console.error('Error fetching dashboard analytics from PostgreSQL:', error);
    res.status(500).send('Server Error');
  }
};

/**
 * @desc   Get detailed earnings and sales data for a store
 * @route  GET /api/analytics/earnings/:storeId
 * @access Private
 */
export const getEarningsData = async (req, res) => {
    try {
        const { storeId } = req.params;
        const store = await Store.findOne({ _id: storeId, owner: req.user._id });
        if (!store) {
            return res.status(403).json({ message: 'You are not authorized to view this data.' });
        }
        const orders = await Order.find({ store: storeId, isPaid: true })
            .populate('orderItems.product', 'name')
            .sort({ createdAt: -1 });
        const earnings = orders.flatMap(order => 
            order.orderItems.map(item => {
                const revenue = item.price;
                const platformFee = Math.round(revenue * 0.10);
                const netEarning = revenue - platformFee;
                return {
                    uniqueKey: item._id, 
                    date: order.createdAt,
                    productName: item.product.name,
                    revenue,
                    platformFee,
                    netEarning,
                };
            })
        );
        res.json(earnings);
    } catch (error) {
        console.error('Error fetching earnings data:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};


/**
 * @desc   Get aggregated data for top products over time from PostgreSQL
 * @route  GET /api/analytics/product-performance/:storeId
 * @access Private
 */
export const getProductPerformance = async (req, res) => {
    try {
        const { storeId } = req.params;
        const { from, to } = req.query;
        const startDate = from ? new Date(from) : new Date(new Date().setDate(new Date().getDate() - 29));
        const endDate = to ? new Date(to) : new Date();

        // This query is complex, let's break it down:
        // 1. Selects daily stats within the date range for the given store.
        // 2. Joins with the MongoDB 'products' collection to get the product name.
        //    (Note: This requires a way to query Mongo from the backend, we'll use a simple loop for now).
        // 3. Pivots the data to create a structure that Recharts can use directly.
        
        // Step 1: Get aggregated data from Postgres
        const statsQuery = `
          SELECT 
            date,
            product_id,
            SUM(sales_count) as sales
          FROM daily_product_stats
          WHERE store_id = $1 AND date >= $2 AND date <= $3 AND sales_count > 0
          GROUP BY date, product_id
          ORDER BY date;
        `;
        const { rows: stats } = await pool.query(statsQuery, [storeId, startDate, endDate]);

        if (stats.length === 0) {
            return res.json([]);
        }

        // Step 2: Get product names from MongoDB
        const productIds = [...new Set(stats.map(s => s.product_id))];
        const products = await mongoose.model('Product').find({ _id: { $in: productIds } }).select('name');
        const productMap = new Map(products.map(p => [p._id.toString(), p.name]));

        // Step 3: Combine and format the data for the chart
        const performanceData = {};
        stats.forEach(stat => {
            const dateStr = new Date(stat.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            if (!performanceData[dateStr]) {
                performanceData[dateStr] = { date: dateStr };
            }
            const productName = productMap.get(stat.product_id);
            if (productName) {
                performanceData[dateStr][productName] = stat.sales;
            }
        });

        res.json(Object.values(performanceData));

    } catch (error) {
        console.error('Error fetching product performance:', error);
        res.status(500).send('Server Error');
    }
};