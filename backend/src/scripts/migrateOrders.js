import 'dotenv/config';
import connectDB from '../config/db.js';      // Your Mongo connection
import pool from '../config/db_sql.js';     // Your Postgres connection
import Product from '../models/productModel.js';
import Order from '../models/orderModel.js';
import mongoose from 'mongoose';

const migrateOrders = async () => {
    console.log('🚀 Starting order migration from MongoDB to PostgreSQL...');
    
    // Connect to both databases
    await connectDB();
    const pgClient = await pool.connect();

    try {
        // Fetch all orders from MongoDB, populating the product info
        const mongoOrders = await Order.find({}).populate('orderItems.product');
        if (mongoOrders.length === 0) {
            console.log('No orders found in MongoDB to migrate.');
            return;
        }
        console.log(`Found ${mongoOrders.length} orders to migrate.`);

        // Start a transaction in Postgres for safety
        await pgClient.query('BEGIN');

        for (const mongoOrder of mongoOrders) {
            // Insert the main order details into the 'orders' table
            const orderInsertResult = await pgClient.query(`
                INSERT INTO orders (
                    id, mongo_user_id, mongo_store_id, total_price, is_paid, paid_at, 
                    payment_provider, payment_result_id, payment_result_status, 
                    payment_result_email, order_status, created_at
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
                RETURNING id;
            `, [
                mongoOrder._id.toString(), // Use the Mongo ID for consistency
                mongoOrder.user.toString(),
                mongoOrder.store.toString(),
                mongoOrder.totalPrice / 100, // Convert from cents to dollars for NUMERIC
                mongoOrder.isPaid,
                mongoOrder.paidAt,
                mongoOrder.paymentProvider,
                mongoOrder.paymentResult?.id,
                mongoOrder.paymentResult?.status,
                mongoOrder.paymentResult?.email_address,
                mongoOrder.orderStatus?.toLowerCase() || 'pending',
                mongoOrder.createdAt
            ]);
            
            const newOrderId = orderInsertResult.rows[0].id;

            // Insert each item from the order into the 'order_items' table
            for (const item of mongoOrder.orderItems) {
                await pgClient.query(`
                    INSERT INTO order_items (order_id, mongo_product_id, name, quantity, price)
                    VALUES ($1, $2, $3, $4, $5);
                `, [
                    newOrderId,
                    item.product._id.toString(),
                    item.name,
                    item.quantity,
                    item.price / 100 // Convert from cents
                ]);
            }
        }

        // If everything was successful, commit the transaction
        await pgClient.query('COMMIT');
        console.log('✅ Migration successful! All orders have been moved to PostgreSQL.');

    } catch (error) {
        // If any error occurs, roll back all changes
        await pgClient.query('ROLLBACK');
        console.error('❌ Migration failed. Transaction has been rolled back.', error);
    } finally {
        // Release the connections
        pgClient.release();
        await pool.end();
        await mongoose.disconnect();
        console.log('🔌 Disconnected from databases.');
    }
};

migrateOrders();