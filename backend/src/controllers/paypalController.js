import axios from 'axios';
import User from '../models/userModel.js';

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
  console.log('\n--- [START] finalizeOnboarding function initiated ---');
  try {
    const { merchantId } = req.body;
    console.log(`Step 1: Received merchantId from frontend: ${merchantId}`);

    if (!merchantId) {
      console.error('Error: merchantId was not received from the frontend.');
      return res.status(400).json({ message: 'Merchant ID is required.' });
    }

    const accessToken = await getPayPalAccessToken();
    console.log('Step 2: Successfully retrieved PayPal access token.');

    // Call PayPal to get the seller's merchant details
    const merchantDetailsResponse = await axios.get(`${process.env.PAYPAL_API_BASE}/v2/customer/merchants/${merchantId}`, {
      headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
    });
    console.log('Step 3: Successfully fetched merchant details from PayPal.');

    const primaryEmail = merchantDetailsResponse.data.primary_email_address;
    if (!primaryEmail) {
      console.error('Error: Could not find primary_email_address in PayPal response.');
      return res.status(400).json({ message: 'Could not retrieve primary email from PayPal.' });
    }
    console.log(`Step 4: Found primary email: ${primaryEmail}`);

    // Save the merchant ID and email to the user's document
    const user = await User.findById(req.user._id);
    console.log(`Step 5: Found user document for: ${user.email}`);

    user.paypalMerchantId = merchantId;
    user.paypalEmail = primaryEmail;
    await user.save();
    console.log('Step 6: Successfully saved Merchant ID and Email to user document.');

    res.json({
      message: 'PayPal account connected successfully.',
      paypalMerchantId: merchantId,
      paypalEmail: primaryEmail,
    });

  } catch (error) {
    console.error('\n--- [CRITICAL ERROR] in finalizeOnboarding ---');
    console.error(error);
    if (error.response) {
      console.error('PayPal Error Body:', JSON.stringify(error.response.data, null, 2));
    }
    res.status(500).json({ message: 'Server error while finalizing onboarding.' });
  }
};