'use client';

import { useState } from 'react';
import api from '../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      await api.post('/auth/forgot-password', { email });
      setMessage('If an account with that email exists, a password reset link has been sent.');
    } catch (error) {
      // We show the same message for success or failure to prevent email enumeration
      setMessage('If an account with that email exists, a password reset link has been sent.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Forgot Your Password?</h1>
      <p>Enter your email address below, and we'll send you a link to reset your password.</p>
      
      <form onSubmit={handleSubmit}>
        <input 
          type="email" 
          placeholder="Your Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>

      {message && <p>{message}</p>}
    </div>
  );
}