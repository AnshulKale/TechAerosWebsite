import 'dotenv/config';
import pool from '../config/db_sql.js';

const PLATFORM_FEE_RATE = 0.10; // 10% platform fee

const generatePayouts = async () => {
    console.log('💰 Starting payout generation...');
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Find all completed orders that are NOT yet in any payout
        const unpaidOrdersResult = await client.query(`
            SELECT 
                oi.mongo_store_id,
                o.id as order_id,
                o.total_price
            FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            LEFT JOIN payout_orders po ON o.id = po.order_id
            WHERE o.order_status = 'completed' AND po.payout_id IS NULL
            GROUP BY o.id, oi.mongo_store_id;
        `);

        const unpaidOrders = unpaidOrdersResult.rows;

        if (unpaidOrders.length === 0) {
            console.log('No new orders to process for payouts.');
            await client.query('COMMIT');
            return;
        }

        // Group the orders by store
        const payoutsByStore = unpaidOrders.reduce((acc, order) => {
            const storeId = order.mongo_store_id;
            if (!acc[storeId]) {
                acc[storeId] = {
                    gross: 0,
                    orders: []
                };
            }
            acc[storeId].gross += parseFloat(order.total_price);
            acc[storeId].orders.push(order.order_id);
            return acc;
        }, {});

        console.log(`Processing payouts for ${Object.keys(payoutsByStore).length} stores...`);

        // Create a new payout record for each store
        for (const storeId in payoutsByStore) {
            const payoutData = payoutsByStore[storeId];
            const grossRevenue = payoutData.gross;
            const platformFee = grossRevenue * PLATFORM_FEE_RATE;
            const netPayout = grossRevenue - platformFee;
            const payoutDate = new Date(); // Or the end of the period

            const payoutInsertResult = await client.query(
                `INSERT INTO payouts (mongo_store_id, gross_revenue, platform_fee, net_payout, status, payout_date) 
                 VALUES ($1, $2, $3, $4, 'pending', $5) RETURNING id;`,
                [storeId, grossRevenue, platformFee, netPayout, payoutDate]
            );
            const newPayoutId = payoutInsertResult.rows[0].id;

            // Link all the orders for this store to the new payout record
            for (const orderId of payoutData.orders) {
                await client.query(
                    `INSERT INTO payout_orders (payout_id, order_id) VALUES ($1, $2);`,
                    [newPayoutId, orderId]
                );
            }
        }

        await client.query('COMMIT');
        console.log('✅ Payouts generated successfully.');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Error generating payouts:', error);
    } finally {
        client.release();
        await pool.end();
    }
};

generatePayouts();