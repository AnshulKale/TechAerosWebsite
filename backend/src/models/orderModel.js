import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  products: [
    {
      productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      name: { type: String, required: true },
      thumbnailUrl: { type: String },
      price: { type: Number, required: true },
      license: { type: String, required: true },
      // This field is essential for the download feature
      productFiles: { type: Array, required: true },
    },
  ],
  totalPrice: { type: Number, required: true },
  paymentResult: {
    id: { type: String },
    status: { type: String },
    update_time: { type: String },
    email_address: { type: String },
  },
}, { timestamps: true });

const Order = mongoose.model('Order', orderSchema);
export default Order;