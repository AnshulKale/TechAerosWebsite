import axios from 'axios';
import Order from '../models/orderModel.js';
import Cart from '../models/cartModel.js';
import RawAnalyticsEvent from '../models/rawAnalyticsEventModel.js';

// --- Helper Function to get PayPal Access Token ---
const getPayPalAccessToken = async () => {
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
  try {
    const response = await axios.post(`${process.env.PAYPAL_API_BASE}/v1/oauth2/token`, 'grant_type=client_credentials', {
      headers: {
        'Authorization': `Basic ${auth}`,
      },
    });
    return response.data.access_token;
  } catch (error) {
    console.error('Failed to get PayPal access token:', error.response?.data);
    throw new Error('Could not authenticate with PayPal.');
  }
};

/**
 * @desc   Create a new PLATFORM order and get the PayPal order ID
 * @route  POST /api/orders
 * @access Private
 */
export const createOrder = async (req, res) => {
  try {
    // 1. Get cart and populate product, store, and owner details
    const cart = await Cart.findOne({ user: req.user._id }).populate({
      path: 'items.product',
      populate: {
        path: 'store',
        model: 'Store',
        populate: { path: 'owner', model: 'User' }
      }
    });
    
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    // 2. Get the seller's details from the store's owner
    const seller = cart.items[0].product.store.owner;
    if (!seller || !seller.paypalEmail) {
      return res.status(400).json({ message: 'The seller has not configured their payment details.' });
    }

    // 3. Calculate total and platform fee (e.g., 10% fee) on the server
    const totalInCents = cart.items.reduce((acc, item) => acc + item.product.price, 0);
    const totalValue = (totalInCents / 100).toFixed(2);
    const platformFee = (Math.round(totalInCents * 0.10) / 100).toFixed(2); // 10% commission

    // 4. Get PayPal access token
    const accessToken = await getPayPalAccessToken();
    
    // 5. Create a PLATFORM order with PayPal, including payee and platform fee
    const response = await axios.post(`${process.env.PAYPAL_API_BASE}/v2/checkout/orders`, {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: {
          currency_code: 'USD', // Change if needed
          value: totalValue,
        },
        payee: {
            email_address: seller.paypalEmail, // The creator's PayPal email
        },
        payment_instruction: {
            platform_fees: [
                {
                    amount: {
                        currency_code: 'USD',
                        value: platformFee, // Your commission
                    }
                }
            ],
            disbursement_mode: 'INSTANT',
        }
      }],
    }, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    
    res.status(201).json({ orderId: response.data.id });

  } catch (error) {
    console.error('Error creating PayPal order:', error.response?.data || error.message);
    res.status(500).json({ message: 'Server error while creating order.' });
  }
};


/**
 * @desc   Capture a PayPal order and finalize the transaction
 * @route  POST /api/orders/:orderId/capture
 * @access Private
 */
export const captureOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const accessToken = await getPayPalAccessToken();

    // 1. Capture the payment with PayPal
    const response = await axios.post(`${process.env.PAYPAL_API_BASE}/v2/checkout/orders/${orderId}/capture`, {}, {
      headers: { 
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    const capturedData = response.data;

    // 2. Get the full cart details with ALL necessary data populated
    const cart = await Cart.findOne({ user: req.user._id }).populate({
        path: 'items.product',
        model: 'Product',
        populate: [
            { path: 'store', model: 'Store' },
            { path: 'category', model: 'Category' }
        ]
    });

    if (cart && cart.items.length > 0) {
      // 3. Create a new Order document with safe data access
      const order = new Order({
        user: req.user._id,
        store: cart.items[0].product.store,
        orderItems: cart.items.map(item => ({
          name: item.product.name,
          image: item.product.images?.[0] || null,
          price: item.product.price,
          product: item.product._id,
        })),
        totalPrice: cart.items.reduce((acc, item) => acc + item.product.price, 0),
        isPaid: true,
        paidAt: new Date(),
        orderStatus: 'Completed',
        paymentProvider: 'paypal',
        paymentResult: {
          id: capturedData.id,
          status: capturedData.status,
          update_time: capturedData.update_time,
          email_address: capturedData.payer?.email_address,
        },
      });
      await order.save();

      // 4. Log a 'sale' event for every item in the cart
      for (const item of cart.items) {
        RawAnalyticsEvent.create({
          type: 'sale',
          productId: item.product._id,
          storeId: item.product.store._id,
        }).catch(err => console.error('Failed to log sale event:', err));
      }

      // 5. Clear the user's cart
      cart.items = [];
      await cart.save();
    }
    
    res.json({ message: 'Payment successful and order created', order: capturedData });

  } catch (error) {
    console.error('Error capturing PayPal order:', error.response?.data || error.message);
    res.status(500).json({ message: 'Server error while capturing payment.' });
  }
};