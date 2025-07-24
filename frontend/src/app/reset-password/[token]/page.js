'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '../../../lib/api';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const params = useParams(); // Hook to get URL parameters
  const router = useRouter();
  const { token } = params; // Extracts the token from the URL

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }
    setLoading(true);
    setMessage('');

    try {
      await api.patch(`/auth/reset-password/${token}`, { password });
      setMessage('Your password has been reset successfully! You can now log in.');
      // Optional: redirect to login after a few seconds
      setTimeout(() => router.push('/login'), 3000);
    } catch (error) {
      setMessage('This token is invalid or has expired. Please request a new one.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Set a New Password</h1>
      <form onSubmit={handleSubmit}>
        <input 
          type="password" 
          placeholder="New Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <br /><br />
        <input 
          type="password" 
          placeholder="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <br /><br />
        <button type="submit" disabled={loading}>
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}