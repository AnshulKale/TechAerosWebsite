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
        // Use the persistent HttpOnly cookie to get the user's profile
        const response = await api.get('/auth/profile');
        if (response.data) {
          setUser(response.data); // If successful, set the user state
        }
      } catch (error) {
        // If it fails, it just means no one is logged in
        setUser(null);
      } finally {
        // We're done checking, so we can now show the app
        setLoading(false);
      }
    };

    checkUserIsLoggedIn();
  }, []); // The empty array [] ensures this runs only once

  /**
   * Used by login/register pages to manually set the user state
   * after a successful API call, without needing a page refresh.
   */
  const manualLogin = (userData) => {
    setUser(userData);
  };

  /**
   * Clears the user state and redirects to the login page.
   * The backend handles clearing the HttpOnly cookies.
   */
  const logout = async () => {
    try {
      await api.post('/auth/logout');
      setUser(null);
      router.push('/login');
    } catch (error) {
      console.error("Logout failed:", error);
      // Even if the API call fails, force a local logout
      setUser(null);
      router.push('/login');
    }
  };

  // The value provided to all consuming components
  const value = {
    user,
    isAuthenticated: !!user,
    loading,
    manualLogin, // Expose the manual login function
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {/* Don't render the app until we've finished the initial user check */}
      {!loading && children}
    </AuthContext.Provider>
  );
};

// 3. Create a custom hook for easy consumption of the context
export const useAuth = () => {
  return useContext(AuthContext);
};