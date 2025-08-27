'use client';

import { PayPalButtons } from "@paypal/react-paypal-js";
import { useCart } from "@/context/CartContext";
import api from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from 'next/navigation';

export default function PayPalButtonsWrapper() {
  const { clearCart } = useCart();
  const router = useRouter();

  // Called when the user clicks the PayPal button
  const createOrder = async () => {
    try {
      const res = await api.post('/orders');
      return res.data.orderId;
    } catch (error) {
      toast.error("Could not initiate PayPal checkout. Please try again.");
      console.error("PayPal createOrder error:", error);
      throw error;
    }
  };

  // Called after the user approves the payment in the PayPal popup
  const onApprove = async (data) => {
    try {
      const res = await api.post(`/orders/${data.orderID}/capture`);
      toast.success("Payment successful! Your order has been placed.");
      
      // Clear the cart in the frontend state
      clearCart();

      // Redirect to a success page or user's dashboard
      router.push('/dashboard');
      
    } catch (error) {
      toast.error("Payment failed. Please try again.");
      console.error("PayPal onApprove error:", error);
      throw error;
    }
  };

  // Called if an error occurs during the payment process
  const onError = (err) => {
    toast.error("An error occurred with the PayPal transaction.");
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