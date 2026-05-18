// controllers/paypalController.js
import axios from "axios";
import User from "../models/userModel.js"; // adjust path if different

// 🔹 Get OAuth token from PayPal
const getPayPalAccessToken = async () => {
  const auth = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString("base64");

  const response = await axios.post(
    `${process.env.PAYPAL_API_BASE}/v1/oauth2/token`,
    "grant_type=client_credentials",
    {
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
    }
  );

  return response.data.access_token;
};

// 🔹 Generate Onboarding Link (Partner Referrals API)
export const generateOnboardingLink = async (req, res) => {
  try {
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

    res.json({ onboardingUrl: signUpLink.href }); // ✅ frontend expects `onboardingUrl`
  } catch (error) {
    console.error("❌ PayPal connect backend error:", {
      msg: error.message,
      status: error.response?.status,
      data: error.response?.data,
    });
    res.status(500).json({ message: "Backend error at connect" });
  }
};

// 🔹 Finalize Onboarding — save merchantId + email in DB
export const finalizeOnboarding = async (req, res) => {
  try {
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
  } catch (error) {
    console.error("Error finalizing PayPal onboarding:", error.response?.data || error.message);
    res.status(500).json({ message: "Error finalizing PayPal onboarding process" });
  }
};


// 🔹 Capture PayPal order (example for delayed payouts)
export const captureOrder = async (req, res) => {
  try {
    const { paypalOrderId } = req.body;

    if (!paypalOrderId) {
      return res.status(400).json({ message: "Missing PayPal order ID" });
    }

    const accessToken = await getPayPalAccessToken();

    const response = await axios.post(
      `${process.env.PAYPAL_API_BASE}/v2/checkout/orders/${paypalOrderId}/capture`,
      {},
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    res.json(response.data);
  } catch (error) {
    console.error(
      "Error capturing PayPal order:",
      error.response?.data || error.message
    );
    res.status(500).json({ message: "Error capturing PayPal order" });
  }
};

/**
 * Disconnects a user's PayPal account.
 * Attempts to terminate the partnership on PayPal's side first,
 * then clears the merchant ID and email from our database.
 *
 * @route  DELETE /api/auth/paypal
 * @access Private
 */
export const disconnectPayPal = async (req, res) => {
  try {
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
  } catch (error) {
    console.error("Error disconnecting PayPal:", error.message);
    res.status(500).json({ message: "Error disconnecting PayPal." });
  }
};
