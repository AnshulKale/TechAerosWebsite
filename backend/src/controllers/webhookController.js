import axios from 'axios';
import pool from '../config/db_sql.js';
import Cart from '../models/cartModel.js';
import { getPayPalAccessToken } from '../utils/paypalUtils.js';

/**
 * Verifies a PayPal webhook signature using PayPal's own verification API.
 *
 * PayPal signs every webhook delivery with:
 *   paypal-transmission-id, paypal-transmission-time, paypal-cert-url,
 *   paypal-auth-algo, paypal-transmission-sig
 *
 * We send all of these back to PayPal along with our webhook_id and the raw
 * event body. PayPal checks the signature and returns SUCCESS or FAILURE.
 * This prevents anyone from forging a POST to our webhook endpoint.
 */
async function verifyPayPalWebhook(headers, body) {
    const accessToken = await getPayPalAccessToken();
    const { data } = await axios.post(
        `${process.env.PAYPAL_API_BASE}/v1/notifications/verify-webhook-signature`,
        {
            auth_algo:        headers['paypal-auth-algo'],
            cert_url:         headers['paypal-cert-url'],
            transmission_id:  headers['paypal-transmission-id'],
            transmission_sig: headers['paypal-transmission-sig'],
            transmission_time: headers['paypal-transmission-time'],
            webhook_id:       process.env.PAYPAL_WEBHOOK_ID,
            webhook_event:    body,  // PayPal needs the parsed event object here
        },
        {
            headers: {
                Authorization:  `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
        }
    );
    return data.verification_status === 'SUCCESS';
}

/**
 * Marks a DB order as completed and clears the buyer's cart.
 * Extracted as a helper because both the capture webhook and the
 * normal capture flow need to do the same thing.
 */
async function fulfillOrder(pgOrderId, mongoUserId, captureId, captureStatus, payerEmail) {
    await pool.query(
        `UPDATE orders
         SET is_paid             = TRUE,
             paid_at             = NOW(),
             order_status        = 'completed',
             payment_provider    = 'paypal',
             payment_result_id   = $1,
             payment_result_status = $2,
             payment_result_email  = $3
         WHERE id = $4 AND order_status != 'completed'`,
        // The WHERE guard makes this idempotent — double-delivery from PayPal is harmless.
        [captureId, captureStatus, payerEmail ?? null, pgOrderId]
    );
    // Clear the buyer's cart in MongoDB.
    if (mongoUserId) {
        await Cart.findOneAndUpdate(
            { user: mongoUserId },
            { $set: { items: [] } }
        );
    }
}

/**
 * POST /api/paypal/webhook
 *
 * PayPal calls this endpoint directly when a payment event occurs — independently
 * of whether the buyer's browser is still open. This is the safety net for:
 *   • User approves payment then closes the tab before /capture-paypal-order fires
 *   • Network dropout between PayPal popup approval and our capture call
 *   • Any other scenario where the normal capture flow didn't complete
 *
 * Events handled:
 *   PAYMENT.CAPTURE.COMPLETED — mark order paid, clear cart
 *   PAYMENT.CAPTURE.DENIED    — mark order failed
 *
 * PayPal expects a 200 response quickly (within ~30 s). If we return anything
 * else, PayPal retries the delivery up to ~25 times over ~3 days. Our DB guard
 * (`order_status != 'completed'`) makes repeated deliveries safe.
 *
 * @access Public (no auth — PayPal calls this, not the browser)
 */
export const handlePayPalWebhook = async (req, res) => {
    // ── 1. Always respond 200 immediately so PayPal doesn't retry on our processing errors ──
    // We do the real work below. If we crash, PayPal retries; if we respond non-200, PayPal retries.
    // Sending 200 first and logging errors is fine — the DB guard prevents double-fulfillment.

    // ── 2. Verify the webhook signature ──
    let isVerified = false;
    try {
        isVerified = await verifyPayPalWebhook(req.headers, req.body);
    } catch (err) {
        console.error('[WEBHOOK] Signature verification call failed:', err.message);
        // Don't process if we can't verify — return 200 so PayPal doesn't retry endlessly,
        // but log loudly so we know something is misconfigured.
        return res.sendStatus(200);
    }

    if (!isVerified) {
        console.warn('[WEBHOOK] Signature verification FAILED — possible forged request. Ignoring.');
        // Still 200 — a 401 would cause PayPal to retry, spamming our logs.
        return res.sendStatus(200);
    }

    const event     = req.body;
    const eventType = event.event_type;
    const resource  = event.resource;

    // ── 3. Extract the PayPal order ID from the capture event ──
    // For PAYMENT.CAPTURE.* events, the parent order ID lives in supplementary_data.
    const paypalOrderId = resource?.supplementary_data?.related_ids?.order_id;

    if (!paypalOrderId) {
        // This can happen for webhook test events from the PayPal dashboard — no action needed.
        console.log(`[WEBHOOK] Event ${eventType} has no paypal order ID — likely a test event. Skipping.`);
        return res.sendStatus(200);
    }

    // ── 4. Look up our DB order by the stored paypal_order_id ──
    // This is why createPayPalOrder stores paypal_order_id immediately — so we can find
    // the right DB row here without trusting anything from the client.
    const { rows } = await pool.query(
        'SELECT id, order_status, mongo_user_id FROM orders WHERE paypal_order_id = $1',
        [paypalOrderId]
    );

    if (rows.length === 0) {
        // Could be a sandbox test event for an order we don't know about. Not an error.
        console.log(`[WEBHOOK] No DB order found for paypal_order_id=${paypalOrderId}. Skipping.`);
        return res.sendStatus(200);
    }

    const dbOrder = rows[0];

    // ── 5. Handle by event type ──
    try {
        if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
            if (dbOrder.order_status === 'completed') {
                // Already fulfilled (normal capture flow completed before webhook arrived).
                // This is the common case — webhook is the backup, not the primary path.
                console.log(`[WEBHOOK] Order #${dbOrder.id} already completed. Skipping duplicate webhook.`);
                return res.sendStatus(200);
            }

            // Order is still pending — the normal capture flow didn't complete.
            // This is the exact scenario the webhook exists to fix.
            console.log(`[WEBHOOK] Fulfilling order #${dbOrder.id} via webhook (normal capture did not complete).`);

            const captureId     = resource.id;
            const captureStatus = resource.status;
            // Payer email is not always present in capture webhooks — that's fine.
            const payerEmail    = resource.payer?.email_address ?? null;

            await fulfillOrder(dbOrder.id, dbOrder.mongo_user_id, captureId, captureStatus, payerEmail);

            console.log(`[WEBHOOK] Order #${dbOrder.id} successfully fulfilled.`);

        } else if (eventType === 'PAYMENT.CAPTURE.DENIED') {
            if (dbOrder.order_status !== 'pending') {
                return res.sendStatus(200); // Already resolved one way or another
            }
            await pool.query(
                `UPDATE orders SET order_status = 'failed' WHERE id = $1`,
                [dbOrder.id]
            );
            console.log(`[WEBHOOK] Order #${dbOrder.id} marked failed (capture denied).`);

        } else {
            // We subscribed to only two events, but PayPal sometimes sends others.
            console.log(`[WEBHOOK] Unhandled event type: ${eventType}. Ignoring.`);
        }
    } catch (err) {
        // Log the error but still return 200 — if we return 500, PayPal retries the
        // same event. Our DB idempotency guard means retries are safe, but we'd
        // rather fix the root cause than have PayPal retry for 3 days.
        console.error(`[WEBHOOK] Error processing event ${eventType} for order #${dbOrder.id}:`, err.message);
    }

    res.sendStatus(200);
};
