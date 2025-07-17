'use client';

import Link from 'next/link';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <header style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '1rem 2rem',
      backgroundColor: 'white',
      borderBottom: '1px solid #eaeaea',
      zIndex: 1000,
    }}>
      <Link href="/">Home</Link>
      
      {/* Search Bar */}
      <input type="search" placeholder="Search for products..." style={{ width: '400px', padding: '0.5rem' }} />

      <nav>
        <Link href="/products" style={{ marginRight: '1rem' }}>Store</Link>
        {isAuthenticated ? (
          <>
            <Link href="/dashboard" style={{ marginRight: '1rem' }}>Dashboard</Link>
            <Link href="/profile" style={{ marginRight: '1rem' }}>{user?.name}</Link>
            <button onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            <Link href="/login" style={{ marginRight: '1rem' }}>Login</Link>
            <Link href="/register">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}