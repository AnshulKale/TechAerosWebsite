'use client';

import { useAuth } from '@/context/AuthContext';
import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TwoFactorSetup from '@/components/TwoFactorSetup';
import api from '@/lib/api';
import { toast } from 'sonner';
import ConnectPayPalButton from '@/components/ConnectPayPalButton';

export default function ProfilePage() {
  const { user, setUser, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const hasFinalized = useRef(false); // Ref to prevent re-running the finalization

  // --- THE DEFINITIVE FIX FOR THE INFINITE LOOP ---
  useEffect(() => {
    const merchantId = searchParams.get('merchantIdInPayPal');

    // Only run if there is a merchantId AND we have not already tried to finalize.
    if (merchantId && !hasFinalized.current) {
      // Immediately mark as "attempted" to prevent the loop.
      hasFinalized.current = true;
      
      const finalizeConnection = async (id) => {
        const toastId = toast.loading("Finalizing connection with PayPal...");
        try {
          const { data } = await api.post('/paypal/finalize-onboarding', { merchantId: id });
          
          if (setUser) {
            setUser(prevUser => ({ 
              ...prevUser, 
              paypalMerchantId: data.paypalMerchantId,
              paypalEmail: data.paypalEmail,
            }));
          }
          
          toast.success("PayPal account connected successfully!", { id: toastId });
          // Clean the URL parameters by replacing the current URL
          router.replace('/profile', { scroll: false }); 

        } catch (error) {
          toast.error("Failed to connect PayPal account. Please try again.", { id: toastId });
        }
      };

      finalizeConnection(merchantId);
    }
  }, [searchParams, router, setUser]);
  // ---------------------------------------------

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
    if (user) {
      setName(user.name || '');
      setBio(user.bio || ''); 
    }
  }, [user, isAuthenticated, loading, router]);
  
  const handleProfileUpdate = (e) => { e.preventDefault(); };
  const handleChangePassword = (e) => { e.preventDefault(); };

  if (loading || !user) {
    return <div>Loading...</div>;
  }

  const isConnected = !!user.paypalMerchantId;

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Account Settings</h1>
      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="payouts">Payouts</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader><CardTitle>Profile</CardTitle><CardDescription>Manage your public profile information.</CardDescription></CardHeader>
            <CardContent>
              <form onSubmit={handleProfileUpdate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} />
                </div>
                <Button type="submit">Save Changes</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="payouts">
            <Card>
                <CardHeader>
                    <CardTitle>Payout Method</CardTitle>
                    <CardDescription>
                        Connect your PayPal account to receive payments for your sales.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isConnected ? (
                        <div className="p-4 bg-secondary rounded-lg">
                            <p className="font-semibold">PayPal Account Connected</p>
                            <p className="text-sm text-muted-foreground">Your Merchant ID is securely saved.</p>
                        </div>
                    ) : (
                        <ConnectPayPalButton />
                    )}
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader><CardTitle>Security</CardTitle><CardDescription>Manage your password and account security.</CardDescription></CardHeader>
            <CardContent className="space-y-8">
              <form onSubmit={handleChangePassword} className="space-y-4">
                 <h3 className="text-lg font-semibold">Change Password</h3>
                 <div className="space-y-2"><Label htmlFor="current-password">Current Password</Label><Input id="current-password" type="password" required/></div>
                 <div className="space-y-2"><Label htmlFor="new-password">New Password</Label><Input id="new-password" type="password" required/></div>
                 <Button type="submit">Update Password</Button>
              </form>
              <TwoFactorSetup isTwoFactorEnabled={user.twoFactor?.isVerified} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}