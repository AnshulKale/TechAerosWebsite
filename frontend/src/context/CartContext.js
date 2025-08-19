'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Toaster, toast } from 'sonner';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);

  // Load cart from localStorage on the client side
  useEffect(() => {
    try {
      const localData = localStorage.getItem('techAerosCart');
      if (localData) {
        setCartItems(JSON.parse(localData));
      }
    } catch (error) {
      console.error("Failed to load cart from localStorage", error);
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('techAerosCart', JSON.stringify(cartItems));
    } catch (error) {
      console.error("Failed to save cart to localStorage", error);
    }
  }, [cartItems]);

  const addToCart = (product) => {
    setCartItems(prevItems => {
      const isItemInCart = prevItems.find(item => item._id === product._id);
      if (isItemInCart) {
        toast.info(`${product.name} is already in your cart.`);
        return prevItems;
      }
      toast.success(`Added ${product.name} to cart!`);
      // Add the product with a default quantity of 1
      return [...prevItems, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    setCartItems(prevItems => {
      const itemToRemove = prevItems.find(item => item._id === productId);
      if (itemToRemove) {
        toast.error(`Removed ${itemToRemove.name} from cart.`);
      }
      return prevItems.filter(item => item._id !== productId);
    });
  };

  const clearCart = () => {
    setCartItems([]);
    toast.info("Cart has been cleared.");
  };

  const itemCount = cartItems.length;
  // Calculate total price, converting from cents
  const cartTotal = cartItems.reduce((total, item) => total + item.price, 0);

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    clearCart,
    itemCount,
    cartTotal,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
      <Toaster position="bottom-right" richColors />
    </CartContext.Provider>
  );
};
