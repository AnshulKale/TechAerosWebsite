import asyncHandler from 'express-async-handler';
import pool from '../config/db_sql.js';
import Cart from '../models/cartModel.js';
import axios from 'axios';
import Store from '../models/storeModel.js';
import { getPayPalAccessToken } from '../utils/paypalUtils.js';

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
            await pgClient.query(
                `INSERT INTO order_items (order_id, mongo_product_id, mongo_store_id, name, quantity, price)
                 VALUES ($1, $2, $3, $4, $5, $6);`,
                [newOrder.id, item.product._id.toString(), item.product.store.toString(), item.product.name, 1, item.product.price / 100]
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
 * a corresponding order on PayPal's system. Returns PayPal's order ID for the frontend
 * to open the PayPal payment popup.
 * @access Private
 */
export const createPayPalOrder = asyncHandler(async (req, res) => {
    const cart = await Cart.findOne({ user: req.user._id}).populate('items.product')
    if(!cart || cart.items.length === 0) {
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
    res.status(201).json({ orderId: response.data.id });
});

/** 3. CaptureOrder —
 * !Route: POST /api/orders/capture-paypal-order
 * Step 3 of checkout. Called after the user approves payment in the PayPal popup.
 * Tells PayPal to actually capture (charge) the money. On success, marks the order
 * as paid in PostgreSQL and clears the buyer's cart in MongoDB.
 * @access Private
 */
export const captureOrder = asyncHandler(async (req, res) => {
    const { pgOrderId, paypalOrderId } = req.body;
    if (!pgOrderId || !paypalOrderId) {
        return res.status(400).json({ message: 'pgOrderId and paypalOrderId are required.' });
    }
    const accessToken = await getPayPalAccessToken();
    const response = await axios.post(
        `${process.env.PAYPAL_API_BASE}/v2/checkout/orders/${paypalOrderId}/capture`, {},
        { headers: { 'Authorization': `Bearer ${accessToken}` } }
    );
    const captureData = response.data;
    if (captureData.status === 'COMPLETED') {
        await pool.query(
            `UPDATE orders SET is_paid = TRUE, paid_at = NOW(), order_status = 'completed', 
             payment_provider = 'paypal', payment_result_id = $1, payment_result_status = $2, 
             payment_result_email = $3, buyer_username = $4
             WHERE id = $5;`,
            [captureData.id, captureData.status, captureData.payer.email_address, req.user.username, pgOrderId]
        );
        await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    }
    else
    {
        await pool.query(
            `UPDATE orders SET order_status = 'failed' where id = $1;`,
            [pgOrderId]
        );
        return res.status(400).json({ message: 'Payment failed', data: captureData });
    }
    res.json({ message: 'Payment successful', data: captureData });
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
 * @access Private (buyer)
 */
export const getMyOrders = asyncHandler(async (req, res) => {
    const query = `
    SELECT o.id as order_id, o.created_at, o.total_price, o.order_status,
           json_agg(json_build_object(
             'id', oi.id,
             'name', oi.name,
             'quantity', oi.quantity,
             'price', oi.price,
             'mongo_product_id', oi.mongo_product_id,
             'mongo_store_id', oi.mongo_store_id
           ) ORDER BY oi.id) as items
    FROM orders o
    JOIN order_items oi ON o.id = oi.order_id
    WHERE o.mongo_user_id = $1
    GROUP BY o.id
    ORDER BY o.created_at DESC;`;
    const { rows: orders } = await pool.query(query, [req.user._id.toString()]);
    res.json(orders);
});