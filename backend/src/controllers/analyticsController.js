import RawAnalyticsEvent from '../models/rawAnalyticsEventModel.js';
import DailyProductStats from '../models/dailyProductStatsModel.js'; // Import the correct model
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
    const { from, to } = req.query;

    const endDate = to ? new Date(to) : new Date();
    const startDate = from ? new Date(from) : new Date();

    if (!from) {
      startDate.setDate(startDate.getDate() - 29);
    }

    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);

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

    // --- THIS IS THE CORRECTED AGGREGATION ---
    const results = await DailyProductStats.aggregate([
      {
        $match: {
          storeId: new mongoose.Types.ObjectId(storeId),
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          },
          impressionCount: { $sum: '$impressionCount' },
          viewCount: { $sum: '$viewCount' },
          // Note: salesCount is not on this model yet, but this is how you would add it
          // salesCount: { $sum: '$salesCount' }, 
        },
      },
       {
        $sort: { '_id.date': 1 } // Sort the results by date
      }
    ]);

    results.forEach(item => {
      const dateStr = item._id.date;
      if (analyticsData[dateStr]) {
        analyticsData[dateStr].impressionCount = item.impressionCount;
        analyticsData[dateStr].viewCount = item.viewCount;
        // analyticsData[dateStr].salesCount = item.salesCount;
      }
    });

    res.json(Object.values(analyticsData));

  } catch (error) {
    console.error('Error fetching dashboard analytics:', error);
    res.status(500).send('Server Error');
  }
};