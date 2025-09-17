'use client';
import PayoutsTab from '@/components/dashboard/PayoutsTab';
import { useDashboard } from '@/context/dashboard/DashboardContext';

export default function PayoutsPage() {
    const { selectedStore, loading } = useDashboard();
    if (loading) return <div>Loading...</div>;
    if (!selectedStore) return <div>Please select a store to view payouts.</div>;
    return <PayoutsTab store={selectedStore} />;
}