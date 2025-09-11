import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  // --- Snapshot of product details at time of purchase ---
  // This is crucial because product details can change later.
  name: { type: String, required: true },
  image: { type: String }, // Main image path
  price: { type: Number, required: true }, // Price in cents
  
  // --- Reference to the actual product ---
  product: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Product',
  },
});

const orderSchema = new mongoose.Schema(
  {
    // --- Reference to the buyer (if they are a registered user) ---
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // --- Reference to the store being purchased from ---
    store: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true,
    },

    // --- Array of items in the order ---
    // Using an array allows for future shopping cart functionality.
    orderItems: [orderItemSchema],
    
    // --- Payment information ---
    paymentProvider: {
        type: String,
        required: true,
        enum: ['paypal', 'stripe'],
        default: 'paypal',
    },
    paymentResult: {
        // --- Details provided by the payment provider (e.g., PayPal) ---
        id: { type: String }, // Transaction ID
        status: { type: String }, // e.g., 'COMPLETED'
        update_time: { type: String },
        email_address: { type: String },
    },
    
    // --- Order totals ---
    // Stored in the smallest currency unit (e.g., cents) to avoid floating-point errors
    totalPrice: {
      type: Number,
      required: true,
      default: 0,
    },
    
    // --- Payment status ---
    isPaid: {
      type: Boolean,
      required: true,
      default: false,
    },
    paidAt: {
      type: Date,
    },
    
    orderStatus: {
        type: String,
        required: true,
        enum: ['Pending', 'Completed', 'Failed', 'Refunded'],
        default: 'Pending',
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

const Order = mongoose.model('Order', orderSchema);

export default Order;