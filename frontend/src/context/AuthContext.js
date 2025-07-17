'use client'; // This is required for creating context and using hooks in Next.js

import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../lib/api'; // We will create this API client file later
import { useRouter } from 'next/navigation';

// 1. Create the context itself
const AuthContext = createContext(null);

// 2. Create the "Provider" component. This is the component that will hold all the logic and data.
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // To handle initial page load
  const router = useRouter();

  // This effect runs when the app first loads to check if a user is already logged in
  useEffect(() => {
    const checkLoggedInUser = async () => {
      try {
        // We will need a '/api/users/me' route on the backend to get the current user info
        const response = await api.get('/auth/profile'); 
        setUser(response.data);
      } catch (error) {
        // If the request fails (e.g., no valid cookie), it means no one is logged in
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkLoggedInUser();
  }, []);

  // --- Core Functions ---

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      setUser(response.data); // Set the user state with the data from the backend
      router.push('/dashboard'); // Redirect to the dashboard on successful login
    } catch (error) {
      console.error("Login failed:", error);
      throw error; // Throw the error so the login page can display a message
    }
  };

  const register = async (name, email, password) => {
    try {
      const response = await api.post('/auth/register', { name, email, password });
      setUser(response.data); // Automatically log in the user after registration
      router.push('/dashboard'); // Redirect to the dashboard
    } catch (error) {
      console.error("Registration failed:", error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
      setUser(null); // Clear the user from the state
      router.push('/login'); // Redirect to the login page
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // The value that will be provided to all children components
  const value = {
    user,
    isAuthenticated: !!user, // A handy boolean: true if user is not null, false otherwise
    loading,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {/* Only render the children once we've finished loading the user status */}
      {!loading && children}
    </AuthContext.Provider>
  );
};

// 3. Create a custom hook for easy access. Instead of importing and using useContext everywhere,
// components can just call useAuth()
export const useAuth = () => {
  return useContext(AuthContext);
};