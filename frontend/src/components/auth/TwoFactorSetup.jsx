'use client';

import { useState } from 'react';
import api from '../../lib/api';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { CheckCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function TwoFactorSetup({ isTwoFactorEnabled, onChanged }) {
  // --- ALL HOOKS MUST BE AT THE TOP ---
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const { manualLogin } = useAuth();
  // --- LOGIC FUNCTIONS ---
  const handleGenerate = async () => {
    setLoading(true);
    setMessage('');
    try {
      const response = await api.post('/auth/2fa/generate');
      setQrCodeUrl(response.data.qrCodeUrl);
      setMessage('Scan the QR code with your authenticator app and enter the code below.');
    } catch (error) {
      setMessage('Error generating QR code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    setMessage('');
    try {
      // 3. The backend now returns the updated user object
      const response = await api.post('/auth/2fa/verify', { token });
      
      // 4. Manually update the global user state with the new data
      manualLogin(response.data);

      // 5. Refetch the settings object on the parent page so the
      //    isTwoFactorEnabled prop flips without a page reload.
      await onChanged?.();

      setMessage('2FA has been enabled successfully!');
      setQrCodeUrl('');
    } catch (error) {
      setMessage('Verification failed. The code is incorrect.');
    } finally {
      setLoading(false);
    }
  };
  
  // --- CONDITIONAL RENDERING (now happens after all hooks) ---
  if (isTwoFactorEnabled) {
    return (
      <div>
        <h3 className="text-lg font-semibold">Two-Factor Authentication</h3>
        <div className="flex items-center gap-2 mt-2 text-green-600">
          <CheckCircle size={20} />
          <p className="font-medium">2FA is enabled on your account.</p>
        </div>
        <Button variant="destructive" className="mt-4">Disable 2FA</Button>
      </div>
    );
  }

  // If 2FA is not enabled, show the setup flow
  return (
    <div>
      <h3 className="text-lg font-semibold">Two-Factor Authentication</h3>
      <p className="text-sm text-muted-foreground mt-1">Add an additional layer of security to your account.</p>
      <Button onClick={handleGenerate} disabled={loading} className="mt-4">
        {loading ? 'Generating...' : 'Enable 2FA'}
      </Button>

      {qrCodeUrl && (
        <div className="mt-4 space-y-2">
          <p className="text-sm">{message}</p>
          <img src={qrCodeUrl} alt="2FA QR Code" />
          <div className="flex gap-2">
            <Input 
              type="text" 
              placeholder="Enter 6-digit code"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <Button onClick={handleVerify} disabled={loading}>
              {loading ? 'Verifying...' : 'Verify & Activate'}
            </Button>
          </div>
        </div>
      )}

      {!qrCodeUrl && message && <p className="mt-4 text-sm font-medium">{message}</p>}
    </div>
  );
}