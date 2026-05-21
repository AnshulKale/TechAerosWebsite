import asyncHandler from "express-async-handler";
import axios from "axios";
import User from "../models/userModel.js";
import { getPayPalAccessToken } from "../utils/paypalUtils.js";


/** 1. GenerateOnboardingLink —
 * !Route: POST /api/paypal/connect
 * Generates a PayPal onboarding URL for a seller to connect their PayPal account
 * to the platform. Uses the Partner Referrals API to request PAYMENT, REFUND, and
 * PARTNER_FEE permissions. The returned URL is opened in the frontend for the seller
 * to complete PayPal's account connection wizard.
 * @access Private
 */
export const generateOnboardingLink = asyncHandler(async (req, res) => {
  console.log("✅ /api/paypal/connect route hit by user:", req.user?._id);
  const accessToken = await getPayPalAccessToken();

  console.log("✅ Got PayPal access token:", !!accessToken);

  const requestBody = {
    tracking_id: req.user._id.toString(),
    partner_config_override: {
      return_url: `${process.env.FRONTEND_URL}/account-settings?payouts=paypal`,
    },
    operations: [
      {
        operation: "API_INTEGRATION",
        api_integration_preference: {
          rest_api_integration: {
            integration_method: "PAYPAL",
            integration_type: "THIRD_PARTY",
            third_party_details: {
              features: ["PAYMENT", "REFUND", "PARTNER_FEE"],
            },
          },
        },
      },
    ],
    products: ["EXPRESS_CHECKOUT"],
    legal_consents: [{ type: "SHARE_DATA_CONSENT", granted: true }],
  };

  const response = await axios.post(
    `${process.env.PAYPAL_API_BASE}/v2/customer/partner-referrals`,
    requestBody,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  // 🔍 Debug log — useful while sandbox testing
  console.log("Partner Referral Response:", response.data);

  const signUpLink = response.data.links.find(
    (link) => link.rel === "action_url"
  );

  if (!signUpLink) {
    return res
      .status(500)
      .json({ message: "No onboarding link returned from PayPal" });
  }

  res.json({ onboardingUrl: signUpLink.href });
});

/** 2. FinalizeOnboarding —
 * !Route: POST /api/paypal/finalize-onboarding
 * Called after PayPal redirects the seller back to the platform. Receives the
 * PayPal-assigned merchantId, optionally fetches the seller's PayPal email via
 * the Partner integrations API, and saves both to the User document.
 * Only attempts the email fetch if a valid PAYPAL_PARTNER_ID is configured.
 * @access Private
 */
export const finalizeOnboarding = asyncHandler(async (req, res) => {
    const { merchantId } = req.body;

    if (!merchantId) {
      return res.status(400).json({ message: "Missing merchantId" });
    }

    let paypalEmail = null;

    // Only try fetching details if we actually have a valid Partner ID
    if (process.env.PAYPAL_PARTNER_ID && process.env.PAYPAL_PARTNER_ID.startsWith("P-")) {
      const accessToken = await getPayPalAccessToken();
      const details = await axios.get(
        `${process.env.PAYPAL_API_BASE}/v1/customer/partners/${process.env.PAYPAL_PARTNER_ID}/merchant-integrations/${merchantId}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      paypalEmail = details.data?.merchant_info?.email || null;
    }

    const user = await User.findById(req.user._id);
    user.paypalMerchantId = merchantId;
    user.paypalEmail = paypalEmail;
    await user.save();

    res.json({
      paypalMerchantId: merchantId,
      paypalEmail,
    });
});

/** 3. DisconnectPayPal —
 * !Route: DELETE /api/paypal/disconnect
 * Disconnects a seller's PayPal account from the platform. Attempts to revoke
 * the partner integration on PayPal's side first, but continues with DB cleanup
 * even if the PayPal API call fails — the seller should never be blocked from
 * disconnecting due to an external API outage.
 * @access Private
 */
export const disconnectPayPal = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);

    if (!user || !user.paypalMerchantId) {
      return res.status(404).json({ message: "No PayPal account connected." });
    }

    try {
      // Attempt to revoke the partnership on PayPal's side.
      // We do this in an inner try/catch so that even if PayPal's API fails,
      // we still clear the fields in our DB — the user shouldn't be blocked
      // from disconnecting just because PayPal's API is down.
      // TODO: verify this is the correct PayPal endpoint for revoking a partner integration.
      const accessToken = await getPayPalAccessToken();
      await axios.delete(
        `${process.env.PAYPAL_API_BASE}/v1/customer/partners/${process.env.PAYPAL_CLIENT_ID}/merchant-integrations/${user.paypalMerchantId}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
    } catch (paypalError) {
      // Log the PayPal-side failure but continue — DB cleanup still happens below.
      console.error("PayPal API revocation failed (continuing with DB cleanup):", paypalError.response?.data || paypalError.message);
    }

    // Clear the stored PayPal data from our database regardless of the API result above.
    user.paypalMerchantId = null;
    user.paypalEmail = null;
    await user.save();

    res.json({ message: "PayPal disconnected successfully." });
});
