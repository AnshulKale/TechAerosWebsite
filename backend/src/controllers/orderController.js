import asyncHandler from 'express-async-handler';
import pool from '../config/db_sql.js';
import Cart from '../models/cartModel.js';
import axios from 'axios';
import Store from '../models/storeModel.js';
import { getPayPalAccessToken } from '../utils/paypalUtils.js';
import User from '../models/userModel.js';
import { sendOrderConfirmation } from '../utils/emailUtils.js';
import { notify } from '../utils/notify.js';

/**
 * Fire-and-forget purchase notifications: tells the buyer their order is
 * ready, and tells each store owner what sold. Never throws.
 */
async function sendPurchaseNotifications(pgOrderId, buyerId) {
    try {
        const { rows: items } = await pool.query(
            'SELECT name, price, mongo_store_id FROM order_items WHERE order_id = $1',
            [pgOrderId]
        );
        if (items.length === 0) return;

        // Buyer: one notification for the whole order
        const first = items[0].name;
        const buyerMsg = items.length === 1
            ? `Your purchase of "${first}" is complete — it's ready to download. 🎉`
            : `Your purchase of "${first}" and ${items.length - 1} more item${items.length > 2 ? 's' : ''} is complete. 🎉`;
        await notify(buyerId, buyerMsg, '/purchases');

        // Sellers: one notification per store with that store's items
        const byStore = {};
        for (const item of items) {
            if (!item.mongo_store_id) continue;
            (byStore[item.mongo_store_id] ??= []).push(item);
        }
        const stores = await Store.find({ _id: { $in: Object.keys(byStore) } }).select('owner name');
        for (const store of stores) {
            const sold = byStore[store._id.toString()] ?? [];
            const revenue = sold.reduce((sum, i) => sum + parseFloat(i.price ?? 0), 0);
            const msg = sold.length === 1
                ? `You made a sale! "${sold[0].name}" sold for $${revenue.toFixed(2)} on ${store.name}. 💰`
                : `You made a sale! ${sold.length} items sold for $${revenue.toFixed(2)} on ${store.name}. 💰`;
            await notify(store.owner, msg, '/dashboard');
        }
    } catch (err) {
        console.error('[NOTIFY] purchase notifications failed:', err.message);
    }
}

/** 1. CreateOrderInDb —
 * !Route: POST /api/orders
 * Step 1 of checkout. Reads the authenticated user's cart, calculates the total, and creates
 * a pending order + order_items in PostgreSQL inside a transaction. Returns our internal order ID.
 * If anything fails, the transaction is rolled back so no partial data is written.
 * @access Private
 */
export const createOrderInDb = asyncHandler(async (req, res) => {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
        res.status(400).json({ message: 'No items in cart' });
        return;
    }
    const validItems = cart.items.filter(item => item.product);
    if (validItems.length === 0) {
        res.status(400).json({ message: 'No valid items in cart.' });
        return;
    }
    const totalPrice = validItems.reduce((acc, item) => acc + item.product.price, 0);

    // Duplicate purchase check — refuse to create a paid order for products the user already owns.
    // Catches the case where the user bought something, then somehow re-added it to their cart.
    const productIds = validItems.map(item => item.product._id.toString());
    const { rows: alreadyOwned } = await pool.query(
        `SELECT oi.mongo_product_id
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE o.mongo_user_id = $1
           AND o.order_status = 'completed'
           AND oi.mongo_product_id = ANY($2::text[])`,
        [req.user._id.toString(), productIds]
    );
    if (alreadyOwned.length > 0) {
        res.status(409).json({ message: 'You already own one or more items in your cart. Please remove them before purchasing.' });
        return;
    }

    const pgClient = await pool.connect();
    try {
        await pgClient.query('BEGIN');
        const orderInsertResult = await pgClient.query(
            `INSERT INTO orders (mongo_user_id, total_price, order_status)
             VALUES ($1, $2, 'pending') RETURNING id;`,
            [req.user._id.toString(), totalPrice / 100]
        );
        const newOrder = orderInsertResult.rows[0];
        for (const item of validItems) {
            // Snapshot the license at the moment of purchase so the buyer always
            // has a record of what license they agreed to, even if the seller
            // changes it later.
            const licTier = item.product.license?.tier || 'standard';
            const licText = item.product.license?.customText || '';
            await pgClient.query(
                `INSERT INTO order_items (order_id, mongo_product_id, mongo_store_id, name, quantity, price, license_type, license_custom_text)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8);`,
                [newOrder.id, item.product._id.toString(), item.product.store.toString(), item.product.name, 1, item.product.price / 100, licTier, licText]
            );
        }
        await pgClient.query('COMMIT');
        res.status(201).json({ orderId: newOrder.id }); // Return OUR database ID
    } catch (error) {
        await pgClient.query('ROLLBACK');
        console.error("DB Error during order creation:", error);
        res.status(500).json({ message: "Server error during order creation." });
    } finally {
        pgClient.release();
    }
});

/** 2. CreatePayPalOrder —
 * !Route: POST /api/orders/create-paypal-order
 * Step 2 of checkout. Reads the cart server-side to get a verified total, then creates
 * a corresponding order on PayPal's system. Stores the resulting PayPal order ID back
 * into our DB row so the webhook can later look it up without trusting the client.
 * Returns PayPal's order ID for the frontend to open the PayPal payment popup.
 * @access Private
 */
export const createPayPalOrder = asyncHandler(async (req, res) => {
    const { pgOrderId } = req.body;
    if (!pgOrderId) {
        return res.status(400).json({ message: 'pgOrderId is required.' });
    }

    // Verify the DB order belongs to this user before associating a PayPal order with it.
    const { rows: orderRows } = await pool.query(
        'SELECT id FROM orders WHERE id = $1 AND mongo_user_id = $2 AND order_status = $3',
        [pgOrderId, req.user._id.toString(), 'pending']
    );
    if (orderRows.length === 0) {
        return res.status(404).json({ message: 'Pending order not found.' });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
        return res.status(400).json({ message: 'No items in cart' });
    }

    const validItems = cart.items.filter(item => item.product);
    const totalPrice = validItems.reduce((acc, item) => acc + item.product.price, 0);
    const totalInDollars = (totalPrice / 100).toFixed(2);

    const accessToken = await getPayPalAccessToken();
    const response = await axios.post(`${process.env.PAYPAL_API_BASE}/v2/checkout/orders`, {
        intent: 'CAPTURE',
        purchase_units: [{ amount: { currency_code: 'USD', value: totalInDollars } }],
    }, {
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    });

    const paypalOrderId = response.data.id;

    // Store the PayPal order ID in our DB immediately.
    // This is what the webhook uses to find which DB order to complete — it doesn't trust
    // the client. Without this column, the webhook has no way to map PayPal → pgOrderId.
    await pool.query(
        'UPDATE orders SET paypal_order_id = $1 WHERE id = $2',
        [paypalOrderId, pgOrderId]
    );

    res.status(201).json({ orderId: paypalOrderId });
});

/** 3. CaptureOrder —
 * !Route: POST /api/orders/capture-paypal-order
 * Step 3 of checkout. Called after the user approves payment in the PayPal popup.
 * Tells PayPal to actually capture (charge) the money. On success, marks the order
 * as paid in PostgreSQL and clears the buyer's cart in MongoDB.
 *
 * Security hardening:
 *  - Ownership check: verifies pgOrderId belongs to the authenticated user before updating.
 *  - Amount reconciliation: verifies PayPal captured amount matches our DB order total.
 *  - Idempotency: handles ORDER_ALREADY_CAPTURED so a retry after a network drop still
 *    completes the DB update (prevents money-taken-but-order-stuck-pending).
 *  - Response stripping: never sends raw PayPal response data to the client.
 * @access Private
 */
export const captureOrder = asyncHandler(async (req, res) => {
    const { pgOrderId, paypalOrderId } = req.body;
    if (!pgOrderId || !paypalOrderId) {
        return res.status(400).json({ message: 'pgOrderId and paypalOrderId are required.' });
    }

    // ── 1. Ownership check — ensure this order belongs to the authenticated user ──
    // Without this, a user who knows another user's order ID could mark it as paid
    // by submitting their own PayPal approval with someone else's pgOrderId.
    const { rows: orderRows } = await pool.query(
        'SELECT id, total_price, order_status, mongo_user_id FROM orders WHERE id = $1',
        [pgOrderId]
    );
    if (orderRows.length === 0) {
        return res.status(404).json({ message: 'Order not found.' });
    }
    const dbOrder = orderRows[0];
    if (dbOrder.mongo_user_id !== req.user._id.toString()) {
        // Return 404, not 403 — don't confirm the order exists to the wrong user
        return res.status(404).json({ message: 'Order not found.' });
    }
    // If the order is already completed (e.g. a duplicate request), return success immediately.
    if (dbOrder.order_status === 'completed') {
        return res.json({ message: 'Payment already recorded.' });
    }

    // ── 1b. Anti-reuse check — ensure this PayPal order ID wasn't already used on a DIFFERENT DB order ──
    // payment_result_id stores the PayPal order ID after a successful capture.
    // Checking this prevents an attacker from paying for one order and then submitting the
    // same paypalOrderId against a second different pgOrderId to get it for free.
    const { rows: reuseCheck } = await pool.query(
        `SELECT id FROM orders WHERE payment_result_id = $1 AND order_status = 'completed' AND id != $2`,
        [paypalOrderId, pgOrderId]
    );
    if (reuseCheck.length > 0) {
        console.error(`[PAYMENT ALERT] PayPal order ${paypalOrderId} already used for order #${reuseCheck[0].id}. Reuse attempted on order #${pgOrderId} by user ${req.user._id}.`);
        return res.status(400).json({ message: 'This payment reference has already been used.' });
    }

    // ── 2. Call PayPal to capture the payment ──
    let captureData;
    try {
        const accessToken = await getPayPalAccessToken();
        const response = await axios.post(
            `${process.env.PAYPAL_API_BASE}/v2/checkout/orders/${paypalOrderId}/capture`, {},
            { headers: { 'Authorization': `Bearer ${accessToken}` } }
        );
        captureData = response.data;
    } catch (paypalError) {
        // ── Idempotency: PayPal returns 422 UNPROCESSABLE_ENTITY with
        //    issue ORDER_ALREADY_CAPTURED if this order was already captured.
        //    This happens when: payment succeeded → network drop → user retries.
        //    In this case the money IS collected, so we must complete our DB record.
        const issue = paypalError.response?.data?.details?.[0]?.issue;
        if (issue === 'ORDER_ALREADY_CAPTURED') {
            // Re-fetch the order details from PayPal to get the capture ID.
            try {
                const accessToken = await getPayPalAccessToken();
                const { data: orderDetails } = await axios.get(
                    `${process.env.PAYPAL_API_BASE}/v2/checkout/orders/${paypalOrderId}`,
                    { headers: { 'Authorization': `Bearer ${accessToken}` } }
                );
                captureData = orderDetails;
            } catch {
                // If we can't re-fetch, we still know money was taken — log and alert manually.
                console.error(`[PAYMENT ALERT] ORDER_ALREADY_CAPTURED for paypalOrderId=${paypalOrderId} pgOrderId=${pgOrderId} — could not re-fetch details.`);
                return res.status(200).json({ message: 'Payment was already processed. If your order is not updated, please contact support.' });
            }
        } else {
            // Genuine PayPal error
            await pool.query(`UPDATE orders SET order_status = 'failed' WHERE id = $1`, [pgOrderId]);
            console.error(`[PAYMENT] PayPal capture failed for pgOrderId=${pgOrderId}:`, paypalError.response?.data || paypalError.message);
            return res.status(400).json({ message: 'Payment could not be completed. Please try again.' });
        }
    }

    // ── 3. Extract the capture record from the PayPal response ──
    const capture = captureData?.purchase_units?.[0]?.payments?.captures?.[0];
    const captureStatus = capture?.status ?? captureData?.status;

    if (captureStatus === 'COMPLETED') {

        // ── 4. Amount reconciliation — verify PayPal charged what we expected ──
        const capturedAmount = parseFloat(capture?.amount?.value ?? 0);
        const expectedAmount = parseFloat(dbOrder.total_price);
        if (Math.abs(capturedAmount - expectedAmount) > 0.01) {
            // Amount mismatch: log loudly for manual review, do NOT mark as completed.
            console.error(
                `[PAYMENT ALERT] Amount mismatch! pgOrderId=${pgOrderId} expected=$${expectedAmount} captured=$${capturedAmount} paypalOrderId=${paypalOrderId}`
            );
            return res.status(400).json({ message: 'Payment amount mismatch. Please contact support.' });
        }

        // ── 5. Mark order as paid in our DB ──
        await pool.query(
            `UPDATE orders
             SET is_paid = TRUE, paid_at = NOW(), order_status = 'completed',
                 payment_provider = 'paypal',
                 payment_result_id = $1,
                 payment_result_status = $2,
                 payment_result_email = $3,
                 buyer_username = $4
             WHERE id = $5 AND mongo_user_id = $6;`,
            [
                captureData.id,
                captureStatus,
                captureData.payer?.email_address ?? null,
                req.user.username,
                pgOrderId,
                req.user._id.toString(),
            ]
        );
        await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });

        // ── Send order confirmation email (fire-and-forget) ──
        // We look up the buyer's email and the order items from the DB so the
        // email reflects exactly what was stored — not the client's cart state.
        try {
            const buyer = await User.findById(req.user._id).select('email name');
            const { rows: itemRows } = await pool.query(
                'SELECT name, price FROM order_items WHERE order_id = $1',
                [pgOrderId]
            );
            if (buyer) {
                sendOrderConfirmation({
                    to: buyer.email,
                    name: buyer.name,
                    orderId: pgOrderId,
                    items: itemRows,
                    total: dbOrder.total_price,
                });
            }
        } catch (emailErr) {
            // Email errors must never affect the payment response.
            console.error('[EMAIL] Order confirmation lookup failed:', emailErr.message);
        }

        // ── On-site notifications for buyer + sellers (fire-and-forget) ──
        sendPurchaseNotifications(pgOrderId, req.user._id);

        // ── Never send raw PayPal capture data to the client ──
        return res.json({ message: 'Payment successful.' });

    } else {
        await pool.query(`UPDATE orders SET order_status = 'failed' WHERE id = $1`, [pgOrderId]);
        return res.status(400).json({ message: 'Payment was not approved. Please try again.' });
    }
});

/** 4. GetMyStoreOrders —
 * !Route: GET /api/orders/mystore?storeId=...
 * Fetch all orders containing items from a specific store owned by the authenticated user.
 * Uses a JOIN + json_agg to return one row per order with all items nested as a JSON array.
 * @access Private (store owner only)
 */
export const getMyStoreOrders = asyncHandler(async (req, res) => {
    const { storeId } = req.query;
    if (!storeId) {
        res.status(400).json({ message: 'Store ID is required' });
        return;
    }
    const store = await Store.findOne({ _id: storeId, owner: req.user._id });
    if (!store) {
        res.status(403).json({ message: 'Not authorized.' });
        return;
    }
    const query = `
        SELECT o.id as order_id, o.created_at, o.total_price, o.order_status, o.buyer_username,
               json_agg(json_build_object('name', oi.name, 'quantity', oi.quantity, 'price', oi.price)) as items
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        WHERE oi.mongo_store_id = $1
        GROUP BY o.id
        ORDER BY o.created_at DESC;`;
    const { rows: orders } = await pool.query(query, [storeId]);
    res.json(orders);
});


/** 5. GetMyOrders —
 * !Route: GET /api/orders/myorders
 * Fetch all orders placed by the authenticated buyer. Returns order history with
 * all items per order nested as a JSON array.
 *
 * Before fetching, auto-expires any pending orders older than 30 minutes to 'failed'.
 * PayPal order approvals expire in ~3 hours, so any pending order older than 30 min
 * was never completed and should be shown as failed rather than stuck pending forever.
 * @access Private (buyer)
 */
export const getMyOrders = asyncHandler(async (req, res) => {
    // Auto-expire stale pending orders before returning results.
    // 30 minutes is generous — if a capture hasn't happened in 30 min, it never will.
    await pool.query(
        `UPDATE orders
         SET order_status = 'failed'
         WHERE order_status = 'pending'
           AND created_at < NOW() - INTERVAL '30 minutes'`
    );

    // NOTE: order_items has no auto-increment 'id' column — do not reference oi.id.
    // Items are ordered by mongo_product_id for stable output across retries.
    const query = `
    SELECT o.id as order_id, o.created_at, o.total_price, o.order_status,
           o.payment_provider,
           o.is_gifted, o.gifted_to_username, o.gifted_at,
           o.is_gift,   o.gifted_from_username,
           json_agg(json_build_object(
             'name', oi.name,
             'quantity', oi.quantity,
             'price', oi.price,
             'mongo_product_id', oi.mongo_product_id,
             'mongo_store_id', oi.mongo_store_id,
             'license_type', oi.license_type,
             'license_custom_text', oi.license_custom_text,
             'has_downloaded', oi.has_downloaded
           ) ORDER BY oi.mongo_product_id) as items
    FROM orders o
    JOIN order_items oi ON o.id = oi.order_id
    WHERE o.mongo_user_id = $1
    GROUP BY o.id
    ORDER BY o.created_at DESC;`;
    const { rows: orders } = await pool.query(query, [req.user._id.toString()]);
    res.json(orders);
});

/** 6. CreateFreeOrder —
 * !Route: POST /api/orders/free
 * Handles checkout for carts where the total is $0 (free products only).
 * Skips PayPal entirely. Server-side verifies every item in the cart is actually
 * priced at $0 — the frontend check alone is not sufficient. Also performs the
 * same duplicate purchase check as createOrderInDb to prevent re-claiming items.
 * Creates the order and immediately marks it completed.
 * @access Private
 */
export const createFreeOrder = asyncHandler(async (req, res) => {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
        return res.status(400).json({ message: 'No items in cart.' });
    }
    const validItems = cart.items.filter(item => item.product);
    if (validItems.length === 0) {
        return res.status(400).json({ message: 'No valid items in cart.' });
    }

    // Server-side price guard — reject the request if ANY item costs money.
    // The frontend only shows this button when cartTotal === 0, but we must
    // verify server-side because the client is untrusted.
    const hasPaidItems = validItems.some(item => item.product.price > 0);
    if (hasPaidItems) {
        return res.status(400).json({ message: 'Your cart contains paid items. Please use PayPal to complete your purchase.' });
    }

    // Duplicate purchase check — same logic as createOrderInDb.
    const productIds = validItems.map(item => item.product._id.toString());
    const { rows: alreadyOwned } = await pool.query(
        `SELECT oi.mongo_product_id
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE o.mongo_user_id = $1
           AND o.order_status = 'completed'
           AND oi.mongo_product_id = ANY($2::text[])`,
        [req.user._id.toString(), productIds]
    );
    if (alreadyOwned.length > 0) {
        return res.status(409).json({ message: 'You already own one or more items in your cart. Please remove them.' });
    }

    const pgClient = await pool.connect();
    try {
        await pgClient.query('BEGIN');

        // Insert the order already in 'completed' state — no PayPal capture needed.
        const orderResult = await pgClient.query(
            `INSERT INTO orders (mongo_user_id, total_price, order_status, is_paid, paid_at, payment_provider, buyer_username)
             VALUES ($1, 0, 'completed', TRUE, NOW(), 'free', $2) RETURNING id;`,
            [req.user._id.toString(), req.user.username]
        );
        const newOrder = orderResult.rows[0];

        for (const item of validItems) {
            const licTier = item.product.license?.tier || 'standard';
            const licText = item.product.license?.customText || '';
            await pgClient.query(
                `INSERT INTO order_items (order_id, mongo_product_id, mongo_store_id, name, quantity, price, license_type, license_custom_text)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8);`,
                [newOrder.id, item.product._id.toString(), item.product.store.toString(), item.product.name, 1, 0, licTier, licText]
            );
        }

        await pgClient.query('COMMIT');

        // Clear the buyer's cart in MongoDB now that the order is recorded.
        await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });

        // ── Send order confirmation email (fire-and-forget) ──
        try {
            const buyer = await User.findById(req.user._id).select('email name');
            if (buyer) {
                sendOrderConfirmation({
                    to: buyer.email,
                    name: buyer.name,
                    orderId: newOrder.id,
                    items: validItems.map(i => ({ name: i.product.name, price: 0 })),
                    total: 0,
                });
            }
        } catch (emailErr) {
            console.error('[EMAIL] Free order confirmation failed:', emailErr.message);
        }

        // On-site notifications for buyer + sellers (fire-and-forget)
        sendPurchaseNotifications(newOrder.id, req.user._id);

        return res.status(201).json({ orderId: newOrder.id, message: 'Items added to your library.' });
    } catch (error) {
        await pgClient.query('ROLLBACK');
        console.error("DB Error during free order creation:", error);
        return res.status(500).json({ message: "Server error during order creation." });
    } finally {
        pgClient.release();
    }
});
/** 7. GiftOrder —
 * !Route: POST /api/orders/:orderId/gift
 * @desc  Gifts a completed order to another user. Marks the sender's order as
 *        gifted (greyed out in their library) and creates a new completed order
 *        for the recipient. The recipient's license check passes automatically
 *        because they simply have a normal completed order for the product.
 * @access Private
 */
export const giftOrder = asyncHandler(async (req, res) => {
    const { orderId } = req.params;
    const { recipientId } = req.body;

    if (!recipientId) return res.status(400).json({ message: 'recipientId is required.' });

    // 1. Recipient must exist in MongoDB
    const recipient = await User.findById(recipientId).select('_id username');
    if (!recipient) return res.status(404).json({ message: 'User not found.' });

    // 2. Can't gift to yourself
    if (recipientId === req.user._id.toString()) {
        return res.status(400).json({ message: "You can't gift something to yourself." });
    }

    // 3. Fetch the order and validate ownership
    const { rows: orderRows } = await pool.query(
        'SELECT * FROM orders WHERE id = $1',
        [orderId]
    );
    if (orderRows.length === 0) return res.status(404).json({ message: 'Order not found.' });
    const order = orderRows[0];

    if (order.mongo_user_id !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized.' });
    }
    if (order.order_status !== 'completed') {
        return res.status(400).json({ message: 'Only completed orders can be gifted.' });
    }
    if (order.is_gifted) {
        return res.status(400).json({ message: 'This item has already been gifted.' });
    }

    // 4. Fetch the items in this order
    const { rows: items } = await pool.query(
        'SELECT * FROM order_items WHERE order_id = $1',
        [orderId]
    );
    const productIds = items.map(i => i.mongo_product_id);

    // 5. Cannot gift if already downloaded — downloading locks the product to your account
    const alreadyDownloaded = items.filter(i => i.has_downloaded);
    if (alreadyDownloaded.length > 0) {
        return res.status(403).json({ message: 'You cannot gift a product you have already downloaded.' });
    }

    // 6. Recipient must not already own any of these products
    const { rows: alreadyOwned } = await pool.query(
        `SELECT oi.mongo_product_id
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE o.mongo_user_id = $1
           AND o.order_status = 'completed'
           AND oi.mongo_product_id = ANY($2::text[])`,
        [recipientId, productIds]
    );
    if (alreadyOwned.length > 0) {
        return res.status(409).json({ message: 'Recipient already owns one or more of these products.' });
    }


    const pgClient = await pool.connect();
    try {
        await pgClient.query('BEGIN');

        // 6. Mark the sender's order as gifted
        await pgClient.query(
            `UPDATE orders
             SET is_gifted = TRUE, gifted_to_user_id = $1, gifted_to_username = $2, gifted_at = NOW()
             WHERE id = $3`,
            [recipientId, recipient.username, orderId]
        );

        // 7. Create a new completed order for the recipient
        const { rows: newOrderRows } = await pgClient.query(
            `INSERT INTO orders
               (mongo_user_id, total_price, order_status, is_paid, paid_at,
                payment_provider, buyer_username,
                is_gift, gifted_from_user_id, gifted_from_username)
             VALUES ($1, $2, 'completed', TRUE, NOW(), 'gift', $3, TRUE, $4, $5)
             RETURNING id`,
            [recipientId, order.total_price, recipient.username,
             req.user._id.toString(), req.user.username]
        );
        const newOrderId = newOrderRows[0].id;

        // 8. Copy all order items to the new order
        for (const item of items) {
            await pgClient.query(
                `INSERT INTO order_items
                   (order_id, mongo_product_id, mongo_store_id, name, quantity, price,
                    license_type, license_custom_text)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [newOrderId, item.mongo_product_id, item.mongo_store_id,
                 item.name, item.quantity, item.price,
                 item.license_type, item.license_custom_text]
            );
        }

        await pgClient.query('COMMIT');
        res.json({ message: 'Gift sent!', recipientUsername: recipient.username });
    } catch (error) {
        await pgClient.query('ROLLBACK');
        console.error('[GIFT] Error:', error);
        res.status(500).json({ message: 'Server error during gifting.' });
    } finally {
        pgClient.release();
    }
});
