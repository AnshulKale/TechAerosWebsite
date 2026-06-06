'use client';

import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import api from '../lib/api';
import { useRouter } from 'next/navigation';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

const CACHE_KEY = 'ta_user';

const readCache = () => {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch { return null; }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const fetchUser = useCallback(async () => {
    try {
      const response = await api.get('auth/profile');
      if (response.data) {
        setUser(response.data);
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(response.data)); } catch {}
      }
    } catch {
      // Session expired or invalid — clear both state and cache
      setUser(null);
      try { localStorage.removeItem(CACHE_KEY); } catch {}
    } finally {
      setLoading(false);
    }
  }, []);

  // On mount: restore from cache immediately (so pages render at once),
  // then validate with the API in the background. If the session is expired
  // the API call clears the cache and redirects via normal auth guards.
  useEffect(() => {
    const cached = readCache();
    if (cached) {
      setUser(cached);
      setLoading(false); // pages render now; API validates silently below
    }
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
    setUser(null);
    try { localStorage.removeItem(CACHE_KEY); } catch {}
    router.push('/login');
    api.post('auth/logout').catch((err) => {
      console.error('Logout API call failed (session may already be expired):', err);
    });
  };

  const updateUserState = (newUserData) => {
    setUser(prevUser => {
      const next = { ...prevUser, ...newUserData };
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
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