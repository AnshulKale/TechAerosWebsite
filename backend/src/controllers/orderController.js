import asyncHandler from 'express-async-handler';
import pool from '../config/db_sql.js'; // Your PostgreSQL connection
import Product from '../models/productModel.js'; // Your MongoDB Product Model
import Cart from '../models/cartModel.js'; // Your MongoDB Cart Model
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from '../config/r2.js';

/**
 * @desc    Initiate an order in PostgreSQL before payment
 * @route   POST /api/orders/initiate
 * @access  Private
 */
export const initiateOrder = asyncHandler(async (req, res) => {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
        res.status(400);
        throw new Error('No items in cart');
    }
    const validItems = cart.items.filter(item => item.product);
    const totalPrice = validItems.reduce((acc, item) => acc + item.product.price, 0);

    const pgClient = await pool.connect();
    try {
        await pgClient.query('BEGIN');
        const orderInsertResult = await pgClient.query(
            `INSERT INTO orders (mongo_user_id, total_price, order_status, buyer_username)
             VALUES ($1, $2, 'pending', $3) RETURNING id;`,
            [req.user._id.toString(), totalPrice / 100, req.user.name]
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
        res.status(201).json({ orderId: newOrder.id }); // Return the new PostgreSQL Order ID
    } catch (error) {
        await pgClient.query('ROLLBACK');
        console.error("DB Error during order creation:", error);
        res.status(500).json({ message: "Server error during order creation." });
    } finally {
        pgClient.release();
    }
});

/**
 * @desc    Get logged in user's orders by combining PG and Mongo data
 * @route   GET /api/orders/myorders
 * @access  Private
 */
export const getMyOrders = asyncHandler(async (req, res) => {
    try {
        // 1. Get ALL order history from PostgreSQL with proper grouping
        const { rows: pgOrders } = await pool.query(
            `SELECT 
                o.id, 
                o.total_price, 
                o.created_at, 
                o.order_status,
                json_agg(
                    json_build_object(
                        'order_item_id', oi.id,
                        'mongo_product_id', oi.mongo_product_id,
                        'mongo_store_id', oi.mongo_store_id,
                        'name', oi.name,
                        'quantity', oi.quantity,
                        'price', oi.price
                    ) ORDER BY oi.id
                ) as items
             FROM orders o
             JOIN order_items oi ON o.id = oi.order_id
             WHERE o.mongo_user_id = $1 AND o.is_paid = true
             GROUP BY o.id, o.total_price, o.created_at, o.order_status
             ORDER BY o.created_at DESC;`,
            [req.user._id.toString()]
        );

        console.log(`Found ${pgOrders.length} orders for user ${req.user._id}`);

        if (pgOrders.length === 0) {
            return res.json([]);
        }

        // 2. Get all unique product IDs from the PostgreSQL orders
        const productIds = [...new Set(pgOrders.flatMap(o => o.items.map(i => i.mongo_product_id)))];
        
        console.log(`Fetching ${productIds.length} unique products:`, productIds);

        // 3. Fetch all product details from MongoDB including productFiles
        const mongoProducts = await Product.find({ 
            _id: { $in: productIds } 
        }).select('thumbnailUrl slug productFiles').lean();
        
        console.log(`Found ${mongoProducts.length} products in MongoDB`);
        
        // Create a map for faster lookup
        const productMap = new Map(mongoProducts.map(p => [p._id.toString(), p]));

        // 4. Merge the data and ensure productFiles are included
        const finalOrders = pgOrders.map(order => ({
            id: order.id,
            total_price: parseFloat(order.total_price), // Ensure it's a number
            created_at: order.created_at,
            order_status: order.order_status,
            items: order.items.map(item => {
                const productData = productMap.get(item.mongo_product_id);
                return {
                    order_item_id: item.order_item_id,
                    mongo_product_id: item.mongo_product_id,
                    mongo_store_id: item.mongo_store_id,
                    name: item.name,
                    quantity: item.quantity,
                    price: parseFloat(item.price), // Ensure it's a number
                    thumbnailUrl: productData?.thumbnailUrl || '',
                    slug: productData?.slug || '',
                    productFiles: productData?.productFiles || []
                };
            })
        }));

        console.log(`Returning ${finalOrders.length} orders to frontend`);
        console.log('Sample order structure:', JSON.stringify(finalOrders[0], null, 2));

        res.json(finalOrders);

    } catch (error) {
        console.error('Error in getMyOrders:', error);
        res.status(500).json({ 
            message: 'Failed to fetch orders',
            error: error.message 
        });
    }
});

/**
 * @desc    Generate a secure, temporary URL for a purchased file
 * @route   POST /api/orders/download-url
 * @access  Private
 */
export const generateSecureDownloadUrl = asyncHandler(async (req, res) => {
    const { orderId, productId, filePath } = req.body;
    const userId = req.user._id.toString();

    // 1. Verify ownership in PostgreSQL first
    const { rows } = await pool.query(
        `SELECT * FROM order_items 
         JOIN orders ON order_items.order_id = orders.id
         WHERE orders.id = $1 AND orders.mongo_user_id = $2 AND order_items.mongo_product_id = $3 AND orders.is_paid = true`,
        [orderId, userId, productId]
    );

    if (rows.length === 0) {
        res.status(403);
        throw new Error('Purchase not found or you do not have permission.');
    }

    // 2. If ownership is confirmed, get file details from MongoDB
    const product = await Product.findById(productId).select('productFiles').lean();
    if (!product) {
        res.status(404);
        throw new Error('Product details not found.');
    }

    const fileInProduct = product.productFiles.find(f => f.filePath === filePath);
    if (!fileInProduct) {
        res.status(404);
        throw new Error('File not found for this product.');
    }

    // 3. Generate the secure R2 link
    const command = new GetObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: filePath,
    });

    const downloadUrl = await getSignedUrl(r2, command, { expiresIn: 300 }); // 5 minute link
    res.json({ downloadUrl });
});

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