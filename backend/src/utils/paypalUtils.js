import axios from "axios";

export const getPayPalAccessToken = async () => {
    const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
    try{
        const response = await axios.post(
            `${process.env.PAYPAL_API_BASE}/v1/oauth2/token`,
            "grant_type=client_credentials",
            {
                headers: {
                    Authorization: `Basic ${auth}`,
                    "Content-Type": "application/x-www-form-urlencoded"
                }
            }
        );

        return response.data.access_token;
    }
    catch(error){
        console.error("Error fetching PayPal access token:", error.response?.data || error.message);
        throw new Error("Failed to authenticate with PayPal.", { cause: error });
    }
};