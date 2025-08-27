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
          const { data } = await api.get('/cart');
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
    // Check if item is already in the cart to prevent duplicate toasts
    if (cartItems.find(i => i._id === item._id)) {
        toast.info(`${item.name} is already in your cart.`);
        return;
    }
    
    try {
      await api.post('/cart/add', { productId: item._id });
      setCartItems(prevItems => [...prevItems, item]);

      // 2. Show a success toast after adding the item
      toast.success(`${item.name} has been added to your cart!`);

    } catch (error) {
      console.error('Failed to add to cart:', error);
      // 3. Show an error toast if something goes wrong
      toast.error("Oops! Could not add item to cart.");
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      await api.delete(`/cart/remove/${itemId}`);
      setCartItems(prevItems => prevItems.filter(item => item._id !== itemId));
    } catch (error) {
      console.error('Failed to remove from cart:', error);
    }
  };

  const clearCart = async () => {
    try {
        await api.delete('/cart/clear');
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