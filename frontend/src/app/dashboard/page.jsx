'use client';

import { useAuth } from '../../context/AuthContext';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Protect the route: if not authenticated and not loading, redirect to login
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  // Show a loading state while auth status is being determined
  if (loading) {
    return <div>Loading...</div>;
  }
  
  // If authenticated, show the dashboard
  return isAuthenticated && (
    <div>
      <h1>Welcome to your Dashboard, {user?.name}</h1>
      <p>Here are your store's analytics.</p>

      {/* Placeholder sections for analytics */}
      <div style={{ border: '1px solid #ccc', padding: '1rem', margin: '1rem 0' }}>
        <h3>Sales Overview</h3>
        <p>Chart of sales over the last 30 days...</p>
      </div>
      <div style={{ border: '1px solid #ccc', padding: '1rem', margin: '1rem 0' }}>
        <h3>Top Performing Products</h3>
        <p>List of your most sold items...</p>
      </div>
    </div>
  );
}