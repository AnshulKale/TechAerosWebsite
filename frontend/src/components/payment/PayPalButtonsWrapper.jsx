'use client';

import { useRef } from 'react';
import { PayPalButtons } from "@paypal/react-paypal-js";
import { useCart } from "@/context/CartContext";
import api from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from 'next/navigation';

export default function PayPalButtonsWrapper() {
  const { cartTotal, clearCart } = useCart();
  const router = useRouter();

  // useRef keeps the value stable across re-renders.
  // A plain `let` variable resets to null on every render, so by the time
  // onApprove fires (after React re-renders from the createOrder API call),
  // pgOrderId would be null again — causing the backend UPDATE to silently match 0 rows.
  const pgOrderIdRef = useRef(null);

  const createOrder = async () => {
    try {
      const dbResponse = await api.post('/orders');
      pgOrderIdRef.current = dbResponse.data.orderId;

      // Pass pgOrderId so the backend can immediately store the PayPal order ID
      // in our DB row — this is what the webhook uses to link back to our order.
      const paypalResponse = await api.post('/orders/create-paypal-order', {
        pgOrderId: pgOrderIdRef.current,
      });
      return paypalResponse.data.orderId;

    } catch (error) {
      toast.error(error.response?.data?.message || "Could not initiate checkout.");
      console.error("createOrder error:", error.response?.data?.message || error.message);
      throw new Error("Failed to create order.");
    }
  };

  const onApprove = async (data) => {
    try {
      if (!pgOrderIdRef.current) {
        toast.error("Order reference lost. Please refresh and try again.");
        return;
      }

      await api.post('/orders/capture-paypal-order', {
        paypalOrderId: data.orderID,
        pgOrderId: pgOrderIdRef.current,
      });

      toast.success("Payment successful! Your order has been placed.");
      clearCart();
      router.push('/purchases');

    } catch (error) {
      // Do NOT re-throw here. The user has already approved payment in PayPal's popup.
      // Re-throwing causes PayPal to show its own error overlay ("Something went wrong"),
      // which is confusing when money may have been taken. Instead, show a clear message
      // directing them to their purchases page where they can verify and contact support.
      const msg = error.response?.data?.message || error.message;
      console.error("onApprove error:", msg);
      toast.error(
        "Your payment was approved but there was an issue recording it. " +
        "Check your Purchases page — your order may still be there. If not, contact support.",
        { duration: 10000 }
      );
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