
import Order from '../models/orderModel.js';
import Product from '../models/productModel.js';
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from '../config/r2.js';
import asyncHandler from 'express-async-handler';
import pool from '../config/db_sql.js';
import Cart from '../models/cartModel.js';
import axios from 'axios';
import mongoose from 'mongoose';
import Store from '../models/storeModel.js';

// We will create this model next

/**
 * @desc    Get logged in user's orders
 * @route   GET /api/orders/myorders
 * @access  Private
 */
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};


export const generateSecureDownloadUrl = async (req, res) => {
    const { orderId, productId, filePath } = req.body;
    const userId = req.user._id;

    console.log("Download request:", { orderId, productId, filePath, userId: userId.toString() });

    try {
        let orderFound = false;
        
        // Determine if orderId is MongoDB ObjectId (24 chars) or PostgreSQL ID (numeric)
        const isMongoOrderId = orderId.length === 24 && /^[0-9a-fA-F]+$/.test(orderId);
        
        if (!isMongoOrderId) {
            // Try PostgreSQL for newer orders (numeric IDs)
            try {
                const orderQuery = `
                    SELECT o.*, oi.mongo_product_id 
                    FROM orders o 
                    JOIN order_items oi ON o.id = oi.order_id 
                    WHERE o.id = $1 AND o.mongo_user_id = $2 AND o.is_paid = true AND oi.mongo_product_id = $3
                `;
                const { rows } = await pool.query(orderQuery, [orderId, userId.toString(), productId]);
                
                if (rows.length > 0) {
                    orderFound = true;
                    console.log("Order found in PostgreSQL");
                }
            } catch (pgError) {
                console.log("PostgreSQL query failed:", pgError.message);
            }
        }

        // If not found in PostgreSQL or it's a MongoDB ObjectId, try MongoDB
        if (!orderFound && isMongoOrderId) {
            try {
                // Check if mongoose is connected and Order model exists
                if (mongoose.connection.readyState === 1 && Order) {
                    const mongoOrder = await Order.findOne({ _id: orderId, user: userId });
                    if (mongoOrder && mongoOrder.products) {
                        const productInOrder = mongoOrder.products.find(p => p.productId.toString() === productId);
                        if (productInOrder) {
                            orderFound = true;
                            console.log("Order found in MongoDB");
                        }
                    }
                } else {
                    console.log("MongoDB not connected or Order model not available");
                }
            } catch (mongoError) {
                console.log("MongoDB query failed:", mongoError.message);
            }
        }

        if (!orderFound) {
            return res.status(404).json({ message: 'Paid order not found or you do not have permission.' });
        }

        // Get product details from MongoDB to access product files
        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: 'Product not found.' });
        }

        // Check if the file exists in the product
        const fileInProduct = product.productFiles.find(f => f.filePath === filePath);
        if (!fileInProduct) {
            return res.status(404).json({ message: 'File not found for this product.' });
        }

        const command = new GetObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME,
            Key: filePath,
        });

        // Generate a URL that expires in 5 minutes
        const downloadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });

        console.log("Download URL generated successfully");
        res.json({ downloadUrl });

    } catch (error) {
        console.error("Error generating download URL:", error);
        res.status(500).json({ message: 'Could not generate download URL', error: error.message });
    }
};

export const createFakeOrder = async (req, res) => {
    const { productId } = req.body;
    const userId = req.user._id;

    if (!productId) {
        return res.status(400).json({ message: 'ProductId is required.' });
    }

    try {
        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: 'Product not found.' });
        }

        const newOrder = new Order({
            user: userId,
            products: [
                {
                    productId: product._id,
                    name: product.name,
                    thumbnailUrl: product.thumbnailUrl,
                    price: product.price,
                    license: product.license,
                    productFiles: product.productFiles,
                },
            ],
            totalPrice: product.price,
            paymentResult: {
                id: `fake_txn_${Date.now()}`,
                status: 'COMPLETED',
                update_time: new Date().toISOString(),
                email_address: 'test-buyer@example.com',
            },
        });

        const createdOrder = await newOrder.save();
        res.status(201).json(createdOrder);

    } catch (error) {
        console.error("Error creating fake order:", error);
        res.status(500).json({ message: 'Could not create fake order.' });
    }
};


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

