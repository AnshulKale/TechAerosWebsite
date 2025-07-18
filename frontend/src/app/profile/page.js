'use client';

import { useAuth } from '../../context/AuthContext';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import TwoFactorSetup from '../../components/TwoFactorSetup'; // <-- 1. IMPORT IT

export default function ProfilePage() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  
  const [name, setName] = useState('');

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
    if (user) {
      setName(user.name);
    }
  }, [user, isAuthenticated, loading, router]);

  const handleProfileUpdate = (e) => {
    e.preventDefault();
    console.log('Updating profile with name:', name);
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return isAuthenticated && (
    <div>
      <h1>Your Profile</h1>
      <p>Email: {user?.email}</p>
      <hr />
      <form onSubmit={handleProfileUpdate}>
        <h3>Edit Details</h3>
        <label htmlFor="name">Name:</label>
        <input type="text" id="name" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit">Save Changes</button>
      </form>
      
      <hr style={{ margin: '2rem 0' }} />

      {/* 2. ADD THE COMPONENT HERE */}
      <TwoFactorSetup />

    </div>
  );
}