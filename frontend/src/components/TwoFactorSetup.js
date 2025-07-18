'use client';

import { useState } from 'react';
import api from '../lib/api';

export default function TwoFactorSetup() {
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');

  const handleGenerate = async () => {
    try {
      const response = await api.post('/auth/2fa/generate');
      setQrCodeUrl(response.data.qrCodeUrl);
      setMessage('Scan the QR code with your authenticator app and enter the code below.');
    } catch (error) {
      setMessage('Error generating QR code.');
    }
  };

  const handleVerify = async () => {
    try {
      await api.post('/auth/2fa/verify', { token });
      setMessage('2FA has been enabled successfully!');
      setQrCodeUrl(''); // Clear the QR code
    } catch (error) {
      setMessage('Verification failed. The code is incorrect.');
    }
  };

  return (
    <div>
      <h2>Two-Factor Authentication Setup</h2>
      <button onClick={handleGenerate}>Enable 2FA</button>

      {qrCodeUrl && (
        <div>
          <p>{message}</p>
          <img src={qrCodeUrl} alt="2FA QR Code" />
          <input 
            type="text" 
            placeholder="Enter 6-digit code"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <button onClick={handleVerify}>Verify & Activate</button>
        </div>
      )}

      {!qrCodeUrl && message && <p>{message}</p>}
    </div>
  );
}