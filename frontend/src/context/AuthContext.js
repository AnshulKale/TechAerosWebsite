'use client';

import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../lib/api';
import { useRouter } from 'next/navigation';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // --- THIS IS THE NEW PART ---
  // This effect runs once when the component mounts
  useEffect(() => {
    const checkUserIsLoggedIn = async () => {
      try {
        // Make a request to our new backend route
        const response = await api.get('/auth/profile');
        if (response.data) {
          setUser(response.data); // If we get data, set the user state
        }
      } catch (error) {
        // If it fails, it just means no one is logged in.
        setUser(null);
      } finally {
        // We're done loading, whether we found a user or not.
        setLoading(false);
      }
    };

    checkUserIsLoggedIn();
  }, []); // The empty array [] means this effect runs only once on initial load

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      setUser(response.data);
      router.push('/dashboard');
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    }
  };

  // ... register and logout functions remain the same ...
  const register = async (name, email, password) => {
    try {
      const response = await api.post('/auth/register', { name, email, password });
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
    }
  };


  const value = {
    user,
    isAuthenticated: !!user,
    loading,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {/* Don't render the app until we've finished checking for a user */}
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};