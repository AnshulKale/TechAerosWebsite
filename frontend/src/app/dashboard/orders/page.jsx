'use client';
import OrderListTab from '@/components/dashboard/OrderListTab';
import { useDashboard } from '@/context/dashboard/DashboardContext';

export default function ProductsPage() {
  const { selectedStore, loading } = useDashboard();
  if (loading) return <div>Loading...</div>;
  if (!selectedStore) return <div>Please select a store to manage products.</div>;
  return <OrderListTab store={selectedStore} />;
}