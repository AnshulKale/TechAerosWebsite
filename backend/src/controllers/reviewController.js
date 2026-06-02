import asyncHandler from 'express-async-handler';
import Review from '../models/reviewModel.js';
import Product from '../models/productModel.js';
import { buildAvatarUrl } from '../utils/authUtils.js';
import pool from '../config/db_sql.js';

/** 1. Get Reviews for a Product
 * !Route: GET /api/reviews?productId=...
 * Public — anyone can read reviews.
 */
export const getProductReviews = asyncHandler(async (req, res) => {
  const { productId } = req.query;
  if (!productId) {
    return res.status(400).json({ message: 'productId query param is required.' });
  }

  const reviews = await Review.find({ product: productId })
    .sort({ createdAt: -1 })
    .populate({
      path: 'user',
      select: 'name username avatar',
      populate: { path: 'avatar' },
    })
    .lean();

  // Build avatar URL for each reviewer
  const enriched = reviews.map(review => {
    let avatarUrl = null;
    if (review.user?.avatar) {
      avatarUrl = buildAvatarUrl(review.user.avatar);
      delete review.user.avatar;
    }
    return { ...review, user: { ...review.user, avatarUrl } };
  });

  res.json(enriched);
});

/** 2. Create or Update a Review
 * !Route: POST /api/reviews
 * Protected — must be logged in.
 * Uses findOneAndUpdate with upsert so a user can edit their own review.
 */
export const createOrUpdateReview = asyncHandler(async (req, res) => {
  const { productId, rating, comment } = req.body;

  if (!productId || !rating) {
    return res.status(400).json({ message: 'productId and rating are required.' });
  }
  if (rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
  }

  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({ message: 'Product not found.' });
  }

  // Check if this user has actually purchased the product
  let verifiedPurchase = false;
  try {
    const { rows } = await pool.query(
      `SELECT 1 FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.mongo_user_id = $1
         AND oi.mongo_product_id = $2
         AND o.order_status = 'completed'
       LIMIT 1`,
      [req.user._id.toString(), productId.toString()]
    );
    verifiedPurchase = rows.length > 0;
  } catch (_) {
    // If SQL check fails, just don't mark as verified — don't break the review
  }

  // Upsert: create if not exists, update if already left a review
  await Review.findOneAndUpdate(
    { product: productId, user: req.user._id },
    { rating, comment: comment || '', verifiedPurchase },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Recalculate product rating from all reviews
  const stats = await Review.aggregate([
    { $match: { product: product._id } },
    { $group: { _id: '$product', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  product.stats.rating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  product.stats.reviews = stats[0]?.count || 0;
  await product.save();

  res.status(201).json({ message: 'Review submitted.' });
});

/** 3. Delete a Review
 * !Route: DELETE /api/reviews/:id
 * Protected — can only delete your own review.
 */
export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ message: 'Review not found.' });
  if (review.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized.' });
  }

  await review.deleteOne();

  // Recalculate product stats after deletion
  const product = await Product.findById(review.product);
  if (product) {
    const stats = await Review.aggregate([
      { $match: { product: product._id } },
      { $group: { _id: '$product', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    product.stats.rating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
    product.stats.reviews = stats[0]?.count || 0;
    await product.save();
  }

  res.json({ message: 'Review deleted.' });
});
