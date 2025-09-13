'use client';

import { PayPalButtons } from "@paypal/react-paypal-js";
import { useCart } from "@/context/CartContext";
import api from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from 'next/navigation';

export default function PayPalButtonsWrapper() {
  const { cartTotal, clearCart } = useCart();
  const router = useRouter();

  let pgOrderId = null; // Variable to hold our internal database order ID

  const createOrder = async () => {
    try {
      // Step 1: Create the placeholder order in our database first.
      // This is safe because it uses the cart data stored securely on the server.
      const dbResponse = await api.post('/orders');
      pgOrderId = dbResponse.data.orderId; // Save our internal ID

      // Step 2: Now, create the order with PayPal, using the total from our cart.
      const paypalResponse = await api.post('/orders/create-paypal-order', {
        totalPrice: (cartTotal / 100).toFixed(2)
      });
      return paypalResponse.data.orderId; // Return PayPal's ID to the button

    } catch (error) {
      toast.error(error.response?.data?.message || "Could not initiate checkout.");
      console.error("createOrder error:", error.response?.data?.message || error.message);
      throw new Error("Failed to create order.");
    }
  };

  const onApprove = async (data) => {
    try {
      // Step 3: Capture the order and send BOTH IDs to the backend for finalization.
      await api.post('/orders/capture-paypal-order', {
        paypalOrderId: data.orderID,
        pgOrderId: pgOrderId // Send our internal ID for the final update
      });

      toast.success("Payment successful! Your order has been placed.");
      clearCart();
      // As you noted, redirect to the main dashboard. The user can then click the 'Payouts' or 'Orders' tab.
      router.push('/dashboard'); 
      
    } catch (error) {
      toast.error("Payment failed to finalize. Please contact support.");
      console.error("onApprove error:", error.response?.data?.message || error.message);
      throw new Error("Failed to capture order.");
    }
  };

  const onError = (err) => {
    toast.error("An error occurred during the transaction.");
    console.error("PayPal onError:", err);
  };

  return (
    <PayPalButtons
      style={{ layout: "vertical" }}
      createOrder={createOrder}
      onApprove={onApprove}
      onError={onError}
    />
  );
}