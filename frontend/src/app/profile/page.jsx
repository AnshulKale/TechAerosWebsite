'use client';

import { useAuth } from '@/context/AuthContext';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TwoFactorSetup from '@/components/TwoFactorSetup';

export default function ProfilePage() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  
  // State for the edit profile form
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
    if (user) {
      setName(user.name || '');
      // You would add a 'bio' field to your user model
      setBio(user.bio || ''); 
    }
  }, [user, isAuthenticated, loading, router]);

  const handleProfileUpdate = (e) => {
    e.preventDefault();
    // TODO: Call API to update user name and bio
    console.log('Updating profile with:', { name, bio });
  };
  
  const handleChangePassword = (e) => {
    e.preventDefault();
    // TODO: Call API to change password
    console.log('Changing password...');
  };

  if (loading || !user) {
    return <div>Loading...</div>;
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Account Settings</h1>
      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        {/* --- PROFILE TAB --- */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Public Profile</CardTitle>
              <CardDescription>
                This information will be displayed on your public seller page.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileUpdate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Display Name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bio">About Me</Label>
                  <Textarea id="bio" placeholder="Tell us a little about yourself" value={bio} onChange={(e) => setBio(e.target.value)} />
                </div>
                <Button type="submit">Save Changes</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- SECURITY TAB --- */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
              <CardDescription>Manage your password and account security.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
              {/* Change Password Form */}
              <form onSubmit={handleChangePassword} className="space-y-4">
                 <h3 className="text-lg font-semibold">Change Password</h3>
                 <div className="space-y-2">
                   <Label htmlFor="current-password">Current Password</Label>
                   <Input id="current-password" type="password" required/>
                 </div>
                 <div className="space-y-2">
                   <Label htmlFor="new-password">New Password</Label>
                   <Input id="new-password" type="password" required/>
                 </div>
                 <Button type="submit">Update Password</Button>
              </form>
              
              {/* 2FA Component */}
              <TwoFactorSetup isTwoFactorEnabled={user.twoFactor?.isVerified} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}