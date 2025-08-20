import mongoose from 'mongoose';

const rawAnalyticsEventSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['impression', 'view', 'sale'], // We can track both types of events
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  // Storing the storeId here makes the daily aggregation job much more efficient
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true,
  },
}, {
  // We'll use MongoDB's built-in timestamp for when the event was logged
  timestamps: { createdAt: true, updatedAt: false },
});

// Create a TTL (Time To Live) index to automatically delete raw logs after 2 days.
// This is a safety net to prevent the collection from growing infinitely if your daily cron job fails.
rawAnalyticsEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 172800 });


const RawAnalyticsEvent = mongoose.model('RawAnalyticsEvent', rawAnalyticsEventSchema);

export default RawAnalyticsEvent;