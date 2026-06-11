'use client';

import { useRef, useState } from 'react';
import { PayPalButtons } from "@paypal/react-paypal-js";
import { useCart } from "@/context/CartContext";
import api from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Loader2, Download } from "lucide-react";

export default function PayPalButtonsWrapper() {
  const { cartTotal, clearCart } = useCart();
  const router = useRouter();
  const [freeLoading, setFreeLoading] = useState(false);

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
      sessionStorage.removeItem('purchases_cache');
      window.dispatchEvent(new Event('notificationsUpdated')); // refresh the bell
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

  // ─── Free checkout handler ────────────────────────────────────────────────────
  // When the entire cart totals $0 we skip PayPal entirely and call our own
  // /orders/free endpoint which creates + immediately completes the order.
  const handleFreeCheckout = async () => {
    setFreeLoading(true);
    try {
      await api.post('/orders/free');
      toast.success("Items added to your library!");
      clearCart();
      sessionStorage.removeItem('purchases_cache');
      router.push('/purchases');
    } catch (error) {
      const msg = error.response?.data?.message || "Could not complete checkout. Please try again.";
      toast.error(msg);
    } finally {
      setFreeLoading(false);
    }
  };

  // If the entire cart is free, show a simple button — no PayPal needed.
  if (cartTotal === 0) {
    return (
      <Button
        className="w-full"
        size="lg"
        onClick={handleFreeCheckout}
        disabled={freeLoading}
      >
        {freeLoading ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing…</>
        ) : (
          <><Download className="mr-2 h-4 w-4" />Get for Free</>
        )}
      </Button>
    );
  }

  return (
    <PayPalButtons
      style={{ layout: "vertical" }}
      createOrder={createOrder}
      onApprove={onApprove}
      onError={onError}
    />
  );
}