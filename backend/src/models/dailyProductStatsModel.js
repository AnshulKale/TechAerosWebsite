import mongoose from 'mongoose';

const dailyProductStatsSchema = new mongoose.Schema({
  // The specific day these stats are for (stored as the start of the day in UTC)
  date: {
    type: Date,
    required: true,
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true,
  },
  impressionCount: {
    type: Number,
    default: 0,
  },
  // We'll add this later, but it's good to have the field ready
  viewCount: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

// Create a compound index to ensure we only have one stats document
// per product per day, and to speed up queries.
dailyProductStatsSchema.index({ productId: 1, date: 1 }, { unique: true });

const DailyProductStats = mongoose.model('DailyProductStats', dailyProductStatsSchema);

export default DailyProductStats;