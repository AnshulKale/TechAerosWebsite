'use client';

import { AuthProvider } from './AuthContext';
import { CartProvider } from './CartContext';

// PayPalScriptProvider has been moved to the cart page so the heavy PayPal SDK
// only loads when the user actually visits the cart — not on every page of the site.
export function Providers({ children }) {
  return (
    <AuthProvider>
      <CartProvider>
        {children}
      </CartProvider>
    </AuthProvider>
  );
}