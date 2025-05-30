import mongoose from "mongoose";

const assetSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  fileKey: { type: String, required: true }, // here actually we use the key from the R2 cloudefare
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  price: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});

const Asset = mongoose.model("Asset", assetSchema);
export default Asset;