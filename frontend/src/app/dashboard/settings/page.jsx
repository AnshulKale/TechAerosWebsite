'use client';
import StoreSettings from '@/components/dashboard/StoreSettings';
import { useDashboard } from '@/context/dashboard/DashboardContext';

export default function SettingsPage() {
    const { selectedStore, loading } = useDashboard();
    if (loading) return <div>Loading...</div>;
    if (!selectedStore) return <div>Please select a store to manage settings.</div>;
    return <StoreSettings store={selectedStore} />;
}