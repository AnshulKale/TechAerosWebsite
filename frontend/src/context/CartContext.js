'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import api from '@/lib/api';
// You need a way to check if a user is logged in.
// This is an example, you might have a different auth hook.
import { useAuth } from './AuthContext';
import { toast } from "sonner";

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth(); // Get the logged-in user from your auth context

  // Fetch cart from DB when user logs in
  useEffect(() => {
    const fetchCart = async () => {
      if (user) {
        setLoading(true);
        try {
          const { data } = await api.get('cart');
          setCartItems(data);
        } catch (error) {
          console.error('Failed to fetch cart:', error);
        } finally {
          setLoading(false);
        }
      } else {
        // User logged out, clear the cart
        setCartItems([]);
        setLoading(false);
      }
    };
    fetchCart();
  }, [user]); // Re-run this effect when the user's login status changes

  const addToCart = async (item) => {
    // Deduplicate by slug — no _id needed
    if (cartItems.find(i => i.slug === item.slug)) {
      toast.info(`${item.name} is already in your cart.`);
      return;
    }
    try {
      await api.post('cart/add', { productSlug: item.slug });
      setCartItems(prevItems => [...prevItems, item]);
      toast.success(`${item.name} has been added to your cart!`);
    } catch (error) {
      console.error('Failed to add to cart:', error);
      toast.error("Oops! Could not add item to cart.");
    }
  };

  // itemSlug is a product slug — no MongoDB _id in the URL
  const removeFromCart = async (itemSlug) => {
    try {
      await api.delete(`cart/remove/${itemSlug}`);
      setCartItems(prevItems => prevItems.filter(item => item.slug !== itemSlug));
    } catch (error) {
      console.error('Failed to remove from cart:', error);
    }
  };

  const clearCart = async () => {
    try {
        await api.delete('cart/clear');
        setCartItems([]);
    } catch (error) {
        console.error('Failed to clear cart:', error);
    }
  };

  const itemCount = cartItems.length;
  const cartTotal = cartItems.reduce((total, item) => total + item.price, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        clearCart,
        itemCount,
        cartTotal,
        loading,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);