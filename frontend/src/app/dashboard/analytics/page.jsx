'use client';
import AnalyticsTab from '@/components/dashboard/AnalyticsTab';
import { useDashboard } from '@/context/dashboard/DashboardContext';

export default function AnalyticsPage() {
  const { selectedStore, loading } = useDashboard();
  if (loading) return <div>Loading...</div>;
  if (!selectedStore) return <div>Please select a store to view analytics.</div>;
  return <AnalyticsTab store={selectedStore} />;
}