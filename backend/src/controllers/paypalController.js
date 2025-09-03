import axios from 'axios';
import User from '../models/userModel.js';
import pool from '../config/db_sql.js';
import asyncHandler from 'express-async-handler';

// This helper function gets our API access token. We can keep it here for now.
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


/**
 * @desc   Generate a PayPal onboarding link for a seller
 * @route  GET /api/paypal/connect-account-link
 * @access Private
 */
export const generateOnboardingLink = async (req, res) => {
    try {
        const accessToken = await getPayPalAccessToken();
        const requestBody = {
            tracking_id: req.user._id.toString(),
            partner_config_override: {
                return_url: `${process.env.FRONTEND_URL}/profile`, // Redirect back to settings page
            },
            operations: [{
                operation: "API_INTEGRATION",
                api_integration_preference: {
                    rest_api_integration: {
                        integration_method: "PAYPAL",
                        integration_type: "THIRD_PARTY",
                        third_party_details: {
                            features: ["PAYMENT", "REFUND", "PARTNER_FEE"]
                        }
                    }
                }
            }],
            products: ["EXPRESS_CHECKOUT"],
            legal_consents: [{ type: "SHARE_DATA_CONSENT", granted: true }]
        };

        const response = await axios.post(`${process.env.PAYPAL_API_BASE}/v2/customer/partner-referrals`, requestBody, {
            headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
        });

        const signUpLink = response.data.links.find(link => link.rel === 'action_url');
        if (signUpLink) {
            res.json({ signUpLink: signUpLink.href });
        } else {
            throw new Error('Could not find action_url in PayPal response');
        }
    } catch (error) {
        console.error('Error generating PayPal onboarding link:', error.response?.data || error.message);
        res.status(500).json({ message: 'Server error while creating onboarding link.' });
    }
};

/**
 * @desc   Finalize PayPal onboarding and save seller credentials
 * @route  POST /api/paypal/finalize-onboarding
 * @access Private
 */
export const finalizeOnboarding = async (req, res) => {
  try {
    const { merchantId } = req.body;

    if (!merchantId) {
      return res.status(400).json({ message: 'Merchant ID is required.' });
    }

    // Since the email is not provided, we only need to save the merchant ID.
    // We no longer need to make an extra API call to PayPal here.
    const user = await User.findById(req.user._id);
    user.paypalMerchantId = merchantId;
    
    // We will set a placeholder for the email for now.
    // You can build a feature later for users to set a public business email.
    user.paypalEmail = "Not set"; 

    await user.save();

    res.json({
      message: 'PayPal account connected successfully.',
      paypalMerchantId: merchantId,
    });

  } catch (error) {
    console.error('Error finalizing PayPal onboarding:', error);
    res.status(500).json({ message: 'Server error while finalizing onboarding.' });
  }
};

/** 
// @desc    Capture a PayPal order and update Postgres
// @route   POST /api/paypal/orders/:orderID/capture
// @access  Private
*/
export const captureOrder = asyncHandler(async (req, res) => {
    const { orderID } = req.params;
    const { pgOrderId } = req.body; // CRITICAL: We need the Postgres UUID from the frontend
    const accessToken = await getPayPalAccessToken();
  
    const response = await fetch(`${process.env.PAYPAL_API_URL}/v2/checkout/orders/${orderID}/capture`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
        },
    });
  
    const captureData = await response.json();

    if (captureData.status === 'COMPLETED') {
        await pool.query(
            `UPDATE orders 
             SET 
                is_paid = TRUE, 
                paid_at = NOW(),
                order_status = 'paid',
                payment_provider = 'paypal',
                payment_result_id = $1,
                payment_result_status = $2,
                payment_result_email = $3
             WHERE id = $4;`,
            [
                captureData.id,
                captureData.status,
                captureData.payer.email_address,
                pgOrderId
            ]
        );
    }
  
    res.json(captureData);
});