'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';
import { toast } from 'sonner';

export default function ConnectPayPalButton() {
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    setLoading(true);
    try {
      // 1. Call our backend to get the unique onboarding link
      const { data } = await api.get('/paypal/connect-account-link');

      // 2. Redirect the user to the PayPal link
      if (data.signUpLink) {
        window.location.href = data.signUpLink;
      } else {
        throw new Error('No sign-up link returned from server.');
      }
    } catch (error) {
      console.error("Failed to get PayPal connect link:", error);
      toast.error("Could not connect to PayPal. Please try again later.");
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleConnect} disabled={loading}>
      {loading ? 'Redirecting to PayPal...' : 'Connect with PayPal'}
    </Button>
  );
}