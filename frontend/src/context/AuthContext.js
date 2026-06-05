'use client';

import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import api from '../lib/api';
import { useRouter } from 'next/navigation';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // This is the new, exportable function to refresh user data.
  const fetchUser = useCallback(async () => {
    try {
      const response = await api.get('auth/profile');
      if (response.data) {
        setUser(response.data);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // The initial check now uses the new fetchUser function.
  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // --- YOUR EXISTING FUNCTIONS ARE PRESERVED BELOW ---

  // Called by the login/register pages after they've made the API call.
  // Sets user state immediately (so the UI updates at once), then fetches
  // the full profile so username, avatarUrl, etc. are populated without a refresh.
  const manualLogin = useCallback((userData) => {
    setUser(userData);
    fetchUser();
  }, [fetchUser]);

  const register = async (name, username, email, password) => {
    try {
      const response = await api.post('auth/register', { name, username, email, password });
      setUser(response.data);
      fetchUser(); // Fetch full profile (avatarUrl, username, etc.) — mirrors manualLogin
      router.push('/');
    } catch (error) {
      console.error("Registration failed:", error);
      throw error;
    }
  };

  const logout = () => {
    // Clear local state and redirect immediately — don't wait for the API.
    // The API call fires in the background to clear the server-side session/cookie.
    setUser(null);
    router.push('/login');
    api.post('auth/logout').catch((err) => {
      console.error('Logout API call failed (session may already be expired):', err);
    });
  };

  const updateUserState = (newUserData) => {
    setUser(prevUser => ({ ...prevUser, ...newUserData }));
  };

  // All functions, old and new, are provided to the app.
  const value = {
    user,
    isAuthenticated: !!user,
    loading,
    manualLogin,
    register,
    updateUserState,
    logout,
    fetchUser, // The new function is now available to other components
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};