'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import api from '@/lib/api';

const DashboardContext = createContext(null);

export function DashboardProvider({ children }) {
  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStores = async () => {
      try {
        const { data } = await api.get('/stores/mystores');
        setStores(data);
        if (data.length > 0) {
          const lastSelected = localStorage.getItem('selectedStoreId');
          const found = data.find(s => s._id === lastSelected);
          setSelectedStore(found || data[0]);
        }
      } catch (error) {
        console.error("Failed to fetch stores", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStores();
  }, []);

  const handleSetSelectedStore = (store) => {
    if (store) {
      setSelectedStore(store);
      localStorage.setItem('selectedStoreId', store._id);
    }
  };
  
  const value = {
    stores,
    selectedStore,
    setSelectedStore: handleSetSelectedStore,
    loading,
    setStores,
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

// Custom hook to easily use the context in your pages
export function useDashboard() {
  const context = useContext(DashboardContext);
  if (context === null) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
}