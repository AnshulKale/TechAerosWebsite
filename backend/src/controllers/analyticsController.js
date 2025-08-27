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
 * @desc   Get aggregated dashboard analytics for a dynamic date range
 * @route  GET /api/analytics/dashboard/:storeId
 * @access Private
 */
export const getDashboardAnalytics = async (req, res) => {
  try {
    const { storeId } = req.params;
    // Get date range from query params
    const { from, to } = req.query;

    // Use provided dates or default to the last 30 days
    const endDate = to ? new Date(to) : new Date();
    const startDate = from ? new Date(from) : new Date();

    if (!from) {
      // Default to last 30 days if 'from' is not provided
      startDate.setDate(startDate.getDate() - 29);
    }

    // Set time to start/end of day for accurate querying
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);

    // Initialize the map for the full, dynamic date range
    const analyticsData = {};
    const dateCursor = new Date(startDate);
    while (dateCursor <= endDate) {
        const dateString = dateCursor.toISOString().split('T')[0];
        analyticsData[dateString] = {
            date: dateString,
            impressionCount: 0,
            viewCount: 0,
            salesCount: 0,
        };
        dateCursor.setDate(dateCursor.getDate() + 1);
    }

    // The aggregation query uses the same dynamic startDate and endDate
    const results = await RawAnalyticsEvent.aggregate([
      {
        $match: {
          storeId: new mongoose.Types.ObjectId(storeId),
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            type: '$type',
          },
          count: { $sum: 1 },
        },
      },
    ]);

    // Populate the map with results from the database
    results.forEach(item => {
      if (analyticsData[item._id.date]) {
        switch (item._id.type) {
          case 'impression':
            analyticsData[item._id.date].impressionCount = item.count;
            break;
          case 'view':
            analyticsData[item._id.date].viewCount = item.count;
            break;
          case 'sale':
            analyticsData[item._id.date].salesCount = item.count;
            break;
        }
      }
    });

    const finalData = Object.values(analyticsData);
    finalData.sort((a, b) => new Date(a.date) - new Date(b.date));

    res.json(finalData);

  } catch (error) {
    console.error('Error fetching dashboard analytics:', error);
    res.status(500).send('Server Error');
  }
};