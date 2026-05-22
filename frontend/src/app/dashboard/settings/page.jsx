'use client';
import StoreSettings from '@/components/dashboard/StoreSettings';
import { useDashboard } from '@/context/dashboard/DashboardContext';

export default function SettingsPage() {
    const { selectedStore, loading, setSelectedStore, setStores } = useDashboard();

    if (loading) return <div>Loading...</div>;
    if (!selectedStore) return <div>Please select a store to manage settings.</div>;

    const handleStoreUpdate = (updatedStore) => {
        // Keep DashboardContext in sync when store details are saved.
        setSelectedStore(updatedStore);
        setStores(prev => prev.map(s => s._id === updatedStore._id ? updatedStore : s));
    };

    return <StoreSettings store={selectedStore} onStoreUpdate={handleStoreUpdate} />;
}
