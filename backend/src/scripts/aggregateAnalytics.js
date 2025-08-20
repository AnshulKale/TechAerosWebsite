import 'dotenv/config'; // Make sure to load environment variables
import connectDB from '../config/db.js';
import RawAnalyticsEvent from '../models/rawAnalyticsEventModel.js';
import mongoose from 'mongoose';

const aggregateDailyStats = async () => {
  console.log('📈 Starting daily analytics aggregation...');

  try {
    // 1. Connect to the database
    await connectDB();

    // 2. Define the date range for "yesterday"
    const endDate = new Date(); // Now
    const startDate = new Date();
    startDate.setMinutes(endDate.getMinutes() - 60);

    // 3. The Aggregation Pipeline
    const pipeline = [
      // Stage 1: Filter for events that happened yesterday
      {
        $match: {
          createdAt: {
            $gte: startDate,
            $lt: endDate,
          },
          type: 'impression', // We're only aggregating impressions for now
        },
      },
      // Stage 2: Group events by date, productId, and storeId to count them
      {
        $group: {
          _id: {
            date: { $dateTrunc: { date: '$createdAt', unit: 'day' } },
            productId: '$productId',
            storeId: '$storeId',
          },
          impressionCount: { $sum: 1 },
        },
      },
      // Stage 3: Reshape the documents for the final collection
      {
        $project: {
          _id: 0, // Exclude the old _id
          date: '$_id.date',
          productId: '$_id.productId',
          storeId: '$_id.storeId',
          impressionCount: '$impressionCount',
        },
      },
      // Stage 4: Merge the results into our clean 'dailyproductstats' collection
      {
        $merge: {
          into: 'dailyproductstats',
          on: ['date', 'productId'], // Unique identifier fields
          whenMatched: 'merge',   // If a doc for this product/day exists, replace it
          whenNotMatched: 'insert', // If not, insert a new one
        },
      },
    ];

    await RawAnalyticsEvent.aggregate(pipeline);
    console.log(`✅ Aggregation for the last 60 minutes completed successfully.`);
    // 4. Clean up the processed raw events
    const deleteResult = await RawAnalyticsEvent.deleteMany({
      createdAt: {
        $gte: startDate,
        $lt: endDate,
      },
    });
    console.log(`🧹 Cleaned up ${deleteResult.deletedCount} raw event documents.`);

  } catch (error) {
    console.error('❌ An error occurred during analytics aggregation:', error);
  } finally {
    // 5. Disconnect from the database
    await mongoose.disconnect();
    console.log('🔌 Disconnected from database.');
  }
};

aggregateDailyStats();