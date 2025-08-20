import RawAnalyticsEvent from '../models/rawAnalyticsEventModel.js';
import mongoose from 'mongoose';
/**
 * @desc   Log a single analytics event (e.g., an impression)
 * @route  POST /api/analytics/log
 * @access Private
 */
export const logAnalyticsEvent = async (req, res) => {
  try {
    const { productId, storeId, type } = req.body;

    // Validate the event type
    const validTypes = ['impression', 'view', 'sale'];
    if (!productId || !storeId || !validTypes.includes(type)) {
      return res.status(400).json({ message: 'productId, storeId, and a valid type are required.' });
    }

    // Fire-and-forget: we don't wait for the DB write to finish
    RawAnalyticsEvent.create({ productId, storeId, type });

    res.status(202).json({ message: 'Event accepted for processing.' });
  } catch (error) {
    console.error('Analytics logging failed:', error);
    res.status(202).json({ message: 'Event accepted for processing.' });
  }
};

/**
 * @desc   Get aggregated dashboard analytics for the last 30 days
 * @route  GET /api/analytics/dashboard/:storeId
 * @access Private
 */
export const getDashboardAnalytics = async (req, res) => {
  try {
    const { storeId } = req.params;
    const days = 30;

    // --- 🕵️‍♂️ START DEBUGGING ---
    console.log(`\n--- Analytics Request for storeId: ${storeId} ---`);
    if (!mongoose.Types.ObjectId.isValid(storeId)) {
        console.error("The provided storeId is not a valid MongoDB ObjectId.");
        // You might want to return an error here as well
    }
    // --- END DEBUGGING ---

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    // A single, powerful aggregation query on the event collection
    const results = await RawAnalyticsEvent.aggregate([
      // 1. Filter for the specific store and date range
      {
        $match: {
          storeId: new mongoose.Types.ObjectId(storeId),
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      // 2. Group by both date AND the event type, and count them
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            type: '$type',
          },
          count: { $sum: 1 },
        },
      },
      // 3. Project for easier processing
      {
          $project: {
              _id: 0,
              date: '$_id.date',
              type: '$_id.type',
              count: '$count'
          }
      }
    ]);

     // --- 🕵️‍♂️ START DEBUGGING ---
    console.log(`Date Range: ${startDate.toISOString()} to ${endDate.toISOString()}`);
    console.log(`Aggregation query found ${results.length} results.`);
    console.log("Raw aggregation results:", JSON.stringify(results, null, 2));
    // --- END DEBUGGING ---


    // Initialize a map with all dates in the range
    const analyticsData = {};
    for (let i = 0; i < days; i++) {
        const d = new Date(startDate);
        d.setDate(d.getDate() + i);
        const dateString = d.toISOString().split('T')[0];
        analyticsData[dateString] = {
            date: dateString,
            impressionCount: 0,
            viewCount: 0,
            salesCount: 0,
        };
    }

    // Populate the map with the data from our query
    results.forEach(item => {
      if (analyticsData[item.date]) {
        switch (item.type) {
          case 'impression':
            analyticsData[item.date].impressionCount = item.count;
            break;
          case 'view':
            analyticsData[item.date].viewCount = item.count;
            break;
          case 'sale':
            analyticsData[item.date].salesCount = item.count;
            break;
        }
      }
    });

    const finalData = Object.values(analyticsData);
    res.json(finalData);

  } catch (error) {
    console.error('Error fetching dashboard analytics:', error);
    res.status(500).send('Server Error');
  }
};