import asyncHandler from 'express-async-handler';
import pool from '../config/db_sql.js';
import User from '../models/userModel.js';
import Product from '../models/productModel.js';
import { notify } from '../utils/notify.js';

/**
 * Admin gifts — give any user a product for free, as if TechAeros gifted it.
 * Powers the /admin/gifts page.
 *
 * Data philosophy: the created order is REAL (a genuine completed order the
 * recipient can download from), but its payment fields are truthful about the
 * fact that no money changed hands:
 *   - total_price / item price = 0   (nothing was paid — same as free orders)
 *   - payment_provider = 'admin-gift' (distinct from 'paypal' / 'free' / 'gift')
 *   - is_paid = TRUE, paid_at = NOW() (the entitlement IS granted, so these are true)
 *   - PayPal columns stay NULL        (consistent with free orders)
 *   - is_gift = TRUE + gifted_from_*  (reuses the existing gift metadata so the
 *     purchases page tags it correctly without any risky changes)
 */

// ─── 1. GET /api/admin/gifts/user-lookup?q=… ─────────────────────────────────
// Exact username/email match (same pattern as the grants lookup), plus the
// product IDs the user already owns so the UI can block duplicate gifts early.
export const lookupGiftRecipient = asyncHandler(async (req, res) => {
  const q = req.query.q?.trim();
  if (!q) return res.status(400).json({ message: 'Search query is required.' });

  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const user = await User.findOne({
    $or: [
      { username: { $regex: `^${escaped}$`, $options: 'i' } },
      { email:    { $regex: `^${escaped}$`, $options: 'i' } },
    ],
  }).select('username email createdAt');

  if (!user) return res.status(404).json({ message: 'No user matches that username or email.' });

  // Every product this user already owns via a completed order.
  const { rows } = await pool.query(
    `SELECT DISTINCT oi.mongo_product_id
     FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     WHERE o.mongo_user_id = $1
       AND o.order_status = 'completed'
       AND o.is_gifted = FALSE`,
    [user._id.toString()]
  );

  res.json({
    user,
    ownedProductIds: rows.map(r => r.mongo_product_id),
  });
});

// ─── 2. GET /api/admin/gifts/product-search?q=… ──────────────────────────────
// Partial name match over published products. Returns thumbnail + store name
// so the frontend can render card-style dropdown results.
export const searchGiftableProducts = asyncHandler(async (req, res) => {
  const q = req.query.q?.trim();
  if (!q || q.length < 2) return res.json([]);

  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const products = await Product.find({
    name: { $regex: escaped, $options: 'i' },
    status: 'Published',
  })
    .select('name slug price thumbnailUrl store license')
    .populate('store', 'name slug')
    .limit(8)
    .lean();

  res.json(products.map(p => ({
    _id: p._id,
    name: p.name,
    slug: p.slug,
    price: p.price, // cents
    thumbnailUrl: p.thumbnailUrl,
    storeName: p.store?.name ?? '—',
    licenseTier: p.license?.tier ?? 'standard',
  })));
});

// ─── 3. POST /api/admin/gifts ─────────────────────────────────────────────────
// body: { userId, productId }
// Creates a completed $0 order for the recipient — behaves exactly like a
// normal purchase afterwards (download, license check), tagged as an admin gift.
export const giftProductToUser = asyncHandler(async (req, res) => {
  const { userId, productId } = req.body;
  if (!userId || !productId) {
    return res.status(400).json({ message: 'userId and productId are required.' });
  }

  const [recipient, product] = await Promise.all([
    User.findById(userId).select('username'),
    Product.findById(productId).select('name price store status license'),
  ]);
  if (!recipient) return res.status(404).json({ message: 'User not found.' });
  if (!product)   return res.status(404).json({ message: 'Product not found.' });
  if (product.status !== 'Published') {
    return res.status(400).json({ message: 'Only published products can be gifted.' });
  }

  // Duplicate ownership check — same rule as checkout and user-to-user gifting.
  const { rows: alreadyOwned } = await pool.query(
    `SELECT oi.mongo_product_id
     FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     WHERE o.mongo_user_id = $1
       AND o.order_status = 'completed'
       AND o.is_gifted = FALSE
       AND oi.mongo_product_id = $2`,
    [userId, productId.toString()]
  );
  if (alreadyOwned.length > 0) {
    return res.status(409).json({ message: `${recipient.username} already owns "${product.name}".` });
  }

  // License snapshot — same as a real purchase, so the buyer's record is accurate.
  const licTier = product.license?.tier || 'standard';
  const licText = product.license?.customText || '';

  const pgClient = await pool.connect();
  try {
    await pgClient.query('BEGIN');

    const { rows: newOrderRows } = await pgClient.query(
      `INSERT INTO orders
         (mongo_user_id, total_price, order_status, is_paid, paid_at,
          payment_provider, buyer_username,
          is_gift, gifted_from_user_id, gifted_from_username)
       VALUES ($1, 0, 'completed', TRUE, NOW(), 'admin-gift', $2, TRUE, $3, $4)
       RETURNING id`,
      [userId, recipient.username, req.user._id.toString(), req.user.username]
    );
    const newOrderId = newOrderRows[0].id;

    await pgClient.query(
      `INSERT INTO order_items
         (order_id, mongo_product_id, mongo_store_id, name, quantity, price,
          license_type, license_custom_text)
       VALUES ($1, $2, $3, $4, 1, 0, $5, $6)`,
      [newOrderId, product._id.toString(), product.store.toString(),
       product.name, licTier, licText]
    );

    await pgClient.query('COMMIT');

    console.log(`[ADMIN GIFT] ${req.user.username ?? req.user._id} gifted product ${product._id} ("${product.name}") to ${recipient.username} — order #${newOrderId}`);

    // Recipient notification only — intentionally silent for the store owner.
    await notify(userId, `You received "${product.name}" as a gift from TechAeros! 🎁`, '/purchases');

    res.status(201).json({
      ok: true,
      orderId: newOrderId,
      message: `"${product.name}" gifted to ${recipient.username}.`,
    });
  } catch (error) {
    await pgClient.query('ROLLBACK');
    console.error('[ADMIN GIFT] Error:', error);
    res.status(500).json({ message: 'Server error while gifting the product.' });
  } finally {
    pgClient.release();
  }
});
