'use client';

import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import api from '../lib/api';
import { useRouter } from 'next/navigation';
import {axios} from 'axios';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // This is the new, exportable function to refresh user data.
  const fetchUser = useCallback(async () => {
    try {
      const response = await api.get('/auth/profile');
      if (response.data) {
        setUser(response.data);
      }
    } catch (error) {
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

  const manualLogin = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      setUser(response.data.user);
      router.push('/dashboard');
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    }
  };

  const register = async (name, username, email, password) => {
    try {
      const response = await api.post('/auth/register', { name, username, email, password });
      setUser(response.data);
      router.push('/dashboard');
    } catch (error) {
      console.error("Registration failed:", error);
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