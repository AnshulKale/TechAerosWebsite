'use client';

import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../lib/api';
import { useRouter } from 'next/navigation';

// 1. Create the context
const AuthContext = createContext(null);

// 2. Create the provider component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // This effect runs once when the app loads to check for a logged-in user
  useEffect(() => {
    const checkUserIsLoggedIn = async () => {
      try {
        const response = await api.get('/auth/profile');
        if (response.data) {
          setUser(response.data);
          // --- ADD THESE LOGS FOR DEBUGGING ---
          console.log('%c[FRONTEND LOG] User profile received:', 'color: green; font-weight: bold;', response.data);
          if (response.data.role && typeof response.data.role === 'object') {
            console.log('%c[FRONTEND LOG] User role object is:', 'color: blue;', response.data.role);
          } else {
            console.error('%c[FRONTEND LOG] ERROR: Role is NOT a populated object.', 'color: red;', response.data.role);
          }
          // --- END LOGS ---
        }
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkUserIsLoggedIn();
  }, []);

  const manualLogin = (userData) => {
    setUser(userData);
  };

  // --- THIS IS THE RESTORED FUNCTION ---
  const register = async (name, username, email, password) => {
    try {
      const response = await api.post('/auth/register', { name, username, email, password });
      setUser(response.data); // Set user state after successful registration
      router.push('/dashboard'); // Redirect to the dashboard
    } catch (error) {
      console.error("Registration failed:", error);
      // Re-throw the error so the register page's form can catch it and display a message
      throw error;
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
      setUser(null);
      router.push('/login');
    } catch (error) {
      console.error("Logout failed:", error);
      setUser(null);
      router.push('/login');
    }
  };

  // The value provided to all consuming components
  const value = {
    user,
    isAuthenticated: !!user,
    loading,
    manualLogin,
    register, // <-- Add the register function here
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

// 3. Create a custom hook for easy consumption of the context
export const useAuth = () => {
  return useContext(AuthContext);
};