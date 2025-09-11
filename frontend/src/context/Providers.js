'use client';

import { AuthProvider } from './AuthContext';
import { CartProvider } from './CartContext';
import { PayPalScriptProvider } from '@paypal/react-paypal-js';

export function Providers({ children }) {
  const initialOptions = {
    "client-id": process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID,
    currency: "USD",
    intent: "capture",
  };

  return (
    <PayPalScriptProvider options={initialOptions}>
      <AuthProvider>
        <CartProvider>
          {children}
        </CartProvider>
      </AuthProvider>
    </PayPalScriptProvider>
  );
}