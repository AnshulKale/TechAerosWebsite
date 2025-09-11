import pool from '../config/db_sql.js';
import Order from '../models/orderModel.js';
import Store from '../models/storeModel.js';
import mongoose from 'mongoose';

// --- (logAnalyticsEvent function remains the same) ---
export const logAnalyticsEvent = async (req, res) => {
  try {
    const { productId, storeId, type, visitorId } = req.body;
    const validTypes = ['impression', 'view', 'sale'];
    if (!productId || !storeId || !validTypes.includes(type)) {
      return res.status(400).json({ message: 'productId, storeId, and a valid type are required.' });
    }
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


// --- REWRITTEN getDashboardAnalytics ---
export const getDashboardAnalytics = async (req, res) => {
  try {
    const { storeId } = req.params;
    const { from, to } = req.query;

    const startDate = from ? new Date(from) : new Date(new Date().setDate(new Date().getDate() - 29));
    const endDate = to ? new Date(to) : new Date();
    
    // Step 1: Fetch the raw, aggregated data that exists within the date range.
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

    // Step 2: Create a complete map of all days in the range, initialized to zero.
    const dataMap = new Map();
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dateString = d.toISOString().split('T')[0];
        dataMap.set(dateString, {
            date: dateString,
            impressionCount: 0,
            viewCount: 0,
            salesCount: 0
        });
    }

    // Step 3: Merge the fetched data into the complete map.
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

    // Step 4: Convert the map to an array and send it.
    res.json(Array.from(dataMap.values()));

  } catch (error) {
    console.error('Error fetching dashboard analytics from PostgreSQL:', error);
    res.status(500).send('Server Error');
  }
};


// --- (getEarningsData function remains the same) ---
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


// --- REWRITTEN getProductPerformance ---
export const getProductPerformance = async (req, res) => {
    try {
        const { storeId } = req.params;
        const { from, to } = req.query;
        const startDate = from ? new Date(from) : new Date(new Date().setDate(new Date().getDate() - 29));
        const endDate = to ? new Date(to) : new Date();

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

        const productIds = [...new Set(stats.map(s => s.product_id))];
        const products = await mongoose.model('Product').find({ _id: { $in: productIds } }).select('name');
        const productMap = new Map(products.map(p => [p._id.toString(), p.name]));

        const performanceData = {};
        stats.forEach(stat => {
            const dateStr = new Date(stat.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            if (!performanceData[dateStr]) {
                performanceData[dateStr] = { date: dateStr };
            }
            const productName = productMap.get(stat.product_id);
            if (productName) {
                // Initialize product sales to 0 if not present
                if (!performanceData[dateStr][productName]) {
                    performanceData[dateStr][productName] = 0;
                }
                performanceData[dateStr][productName] += parseInt(stat.sales, 10);
            }
        });

        res.json(Object.values(performanceData));

    } catch (error) {
        console.error('Error fetching product performance:', error);
        res.status(500).send('Server Error');
    }
};