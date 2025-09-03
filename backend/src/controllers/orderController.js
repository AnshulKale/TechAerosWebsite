import asyncHandler from 'express-async-handler';
import pool from '../config/db_sql.js';
import Cart from '../models/cartModel.js';
import axios from 'axios';
import mongoose from 'mongoose';
import Store from '../models/storeModel.js';
import Product from '../models/productModel.js';

const getPayPalAccessToken = async () => {
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
  try {
    const response = await axios.post(`${process.env.PAYPAL_API_BASE}/v1/oauth2/token`, 'grant_type=client_credentials', {
      headers: { 'Authorization': `Basic ${auth}` },
    });
    return response.data.access_token;
  } catch (error) {
    console.error('Failed to get PayPal access token:', error.response?.data);
    throw new Error('Could not authenticate with PayPal.');
  }
};

// STEP 1 (NEW): Create a placeholder order in OUR database first.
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

// STEP 2: Create an order with PAYPAL
export const createPayPalOrder = asyncHandler(async (req, res) => {
    const { totalPrice } = req.body;
    const accessToken = await getPayPalAccessToken();
    const response = await axios.post(`${process.env.PAYPAL_API_BASE}/v2/checkout/orders`, {
        intent: 'CAPTURE',
        purchase_units: [{ amount: { currency_code: 'USD', value: totalPrice } }],
    }, {
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    });
    res.status(201).json({ orderId: response.data.id });
});

// STEP 3: Capture the PayPal payment and finalize OUR order
export const captureOrder = asyncHandler(async (req, res) => {
    const { pgOrderId, paypalOrderId } = req.body;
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
    res.json({ message: 'Payment successful', data: captureData });
});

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