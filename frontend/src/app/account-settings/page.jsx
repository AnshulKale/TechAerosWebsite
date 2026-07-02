'use client';

import { useAuth } from '@/context/AuthContext';
import { useState, useEffect, useRef, useCallback, Suspense  } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import TwoFactorSetup from '@/components/auth/TwoFactorSetup';
import PasswordStrengthIndicator from '@/components/auth/PasswordStrengthIndicator';
import RobloxVerification from '@/components/auth/RobloxVerification';
import api from '@/lib/api';
import { toast } from 'sonner';
import {
  User,
  CreditCard,
  Shield,
  Bell,
  Globe,
  Eye,
  Download,
  Store,
  Mail,
  MapPin,
  Link as LinkIcon,
  Camera,
  Trash2,
  ExternalLink,
  DollarSign,
  BarChart3,
  Settings,
  Gamepad2,
} from 'lucide-react';
import PayPalConnect from '@/components/payment/PayPalConnect';

function ProfilePageContent() {
  const { user, setUser, isAuthenticated, loading, updateUserState, fetchUser} = useAuth();
  // Sensitive settings (bio, socialLinks, twoFactor, roblox) are NOT in the global
  // AuthContext anymore. Fetch them directly here so they only hit the browser on
  // this page, not on purchases / products / every other page.
  const [settings, setSettings] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(true);

  const router = useRouter();
  const searchParams = useSearchParams();

  const [avatarFile, setAvatarFile] = useState(null); // To hold the selected image file
  const [avatarPreview, setAvatarPreview] = useState(''); // To hold the local preview URL
  const fileInputRef = useRef(null); // To trigger the file input click
  
  // Profile states
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [socialLinks, setSocialLinks] = useState({
    twitter: '',
    instagram: '',
    youtube: '',
    artstation: '',
    behance: ''
  });
  const socialPlatforms = ['twitter', 'instagram', 'youtube', 'artstation', 'behance'];
  
  // Privacy & Notification states
  const [emailNotifications, setEmailNotifications] = useState({
    newFollowers: true,
    productUpdates: true,
    salesNotifications: true,
    marketing: false,
    weeklyDigest: true
  });

  const hasFinalized = useRef(false);

  // PayPal finalization effect
  useEffect(() => {
    const finalizeConnection = async (merchantId) => {
      if (hasFinalized.current) return;
      hasFinalized.current = true;

      const toastId = toast.loading("Finalizing PayPal connection...");
      try {
        await api.post('/paypal/finalize-onboarding', { merchantId });
        await fetchUser();
        toast.success("PayPal account connected successfully!", { id: toastId });
        router.replace('/account-settings', { scroll: false });
      } catch (error) {
        toast.error("Failed to finalize PayPal connection.", { id: toastId });
      }
    };

    let merchantId = searchParams.get('merchantIdInPayPal');
    if (!merchantId && window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      merchantId = hashParams.get('merchantIdInPayPal');
    }

    if (merchantId) {
      finalizeConnection(merchantId);
    }
  }, [searchParams, router, fetchUser]);


  // Fetch sensitive settings — reusable so child components (e.g. Roblox
  // verification) can refetch after they mutate settings on the server.
  const fetchSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/settings');
      setSettings(data);
    } catch {
      toast.error('Failed to load account settings.');
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  // Initial fetch once the user session is confirmed
  useEffect(() => {
    if (!isAuthenticated || loading) return;
    fetchSettings();
  }, [isAuthenticated, loading, fetchSettings]);

  // Initialize form data
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
    if (user) {
      setName(user.name || '');
      setUsername(user.username || '');
      setEmail(user.email || '');
      setAvatarPreview(user.avatarUrl || null);
    }
  }, [user, isAuthenticated, loading, router]);

  // Populate settings-sourced form fields once settings load
  useEffect(() => {
    if (!settings) return;
    setBio(settings.bio || '');
    setSocialLinks(settings.socialLinks || {
      twitter: '',
      instagram: '',
      youtube: '',
      artstation: '',
      behance: '',
    });
    setEmailNotifications(settings.emailNotifications || {
      newFollowers: true,
      productUpdates: true,
      salesNotifications: true,
      marketing: false,
      weeklyDigest: true,
    });
  }, [settings]);
  
  const handleAvatarClick = () => {
    // Programmatically click the hidden file input
    fileInputRef.current.click();
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    } else {
      toast.error("Please select a valid image file.");
    }
  };
  
  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    const toastId = toast.loading("Saving profile...");

    try {
      // If a new avatar file was selected, upload it first
      let avatarUrl = user.avatarUrl;
      if (avatarFile) {
        const formData = new FormData();
        formData.append('file', avatarFile);
        formData.append('uploadType', 'userAvatar');

        const { data } = await api.post('/uploads/optimize-image', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        // Note: ensure this matches the key returned from the backend (publicUrl vs publicFileUrl)
        avatarUrl = data.publicUrl; 
        setAvatarFile(null);
      }

      const { data } = await api.put('/auth/profile', {
        name,
        username,
        bio,
        socialLinks,
        email,
        ...(avatarUrl !== user.avatarUrl && { avatarUrl }),
      });

      updateUserState(data);
      toast.success("Profile saved!", { id: toastId });
    } catch (error) {
      toast.error("Failed to save profile. Please try again.", { id: toastId });
    }
  };

  const handleSocialLinkChange = (platform, value) => {
    setSocialLinks(prev => ({ ...prev, [platform]: value }));
  };

  const handleNotificationUpdate = async (key, value) => {
    const newSettings = { ...emailNotifications, [key]: value };
    setEmailNotifications(newSettings);
    
    try {
      await api.put('/user/notifications', { emailNotifications: newSettings });
      toast.success("Notification settings updated");
    } catch (error) {
      toast.error("Failed to update notification settings");
    }
  };

  const [newPassword, setNewPassword] = useState('');

  const handleChangePassword = async (e) => {
    e.preventDefault();
    // Implementation for password change
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const isPayPalConnected = !!user.paypalMerchantId;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 rounded-xl">
      <div className="container mx-auto py-8 px-4 max-w-6xl">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold text-gray-700 bg-clip-text text-transparent">
                Account Settings
              </h1>
              <p className="text-muted-foreground mt-1">Manage your profile, store, and preferences</p>
            </div>
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarImage src={avatarPreview} alt={name} />
                <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                  {user.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{user.name}</p>
                <p className="text-sm text-muted-foreground">@{user.username}</p>
              </div>
            </div>
          </div>
        </div>

        <Tabs defaultValue="profile" className="w-full">
          <div className="overflow-x-auto -mx-4 px-4 pb-1 lg:mx-0 lg:px-0 lg:pb-0">
            <TabsList className="flex justify-start w-max min-w-full lg:grid lg:grid-cols-5 h-auto p-1 bg-muted dark:bg-slate-800/50 border shadow-sm gap-1 lg:gap-0">
              <TabsTrigger value="profile" className="flex items-center gap-2 whitespace-nowrap data-[state=active]:bg-background dark:data-[state=active]:bg-slate-700 data-[state=active]:shadow-sm">
                <User className="h-4 w-4" />
                <span>Profile</span>
              </TabsTrigger>
              <TabsTrigger value="payouts" className="flex items-center gap-2 whitespace-nowrap data-[state=active]:bg-background dark:data-[state=active]:bg-slate-700 data-[state=active]:shadow-sm">
                <CreditCard className="h-4 w-4" />
                <span>Payouts</span>
              </TabsTrigger>
              <TabsTrigger value="security" className="flex items-center gap-2 whitespace-nowrap data-[state=active]:bg-background dark:data-[state=active]:bg-slate-700 data-[state=active]:shadow-sm">
                <Shield className="h-4 w-4" />
                <span>Security</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="flex items-center gap-2 whitespace-nowrap data-[state=active]:bg-background dark:data-[state=active]:bg-slate-700 data-[state=active]:shadow-sm">
                <Bell className="h-4 w-4" />
                <span>Notifications</span>
              </TabsTrigger>
              <TabsTrigger value="roblox" className="flex items-center gap-2 whitespace-nowrap data-[state=active]:bg-background dark:data-[state=active]:bg-slate-700 data-[state=active]:shadow-sm">
                <Gamepad2 className="h-4 w-4" />
                <span>Roblox</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6 mt-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="shadow-sm border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Basic Information
                  </CardTitle>
                  <CardDescription>Update your personal details and public profile information</CardDescription>
                </CardHeader>
                <CardContent>
                  
                  <form onSubmit={handleProfileUpdate} className="space-y-4">
                    <div className="flex flex-col items-center gap-4 mb-6">

                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileSelect}
                        className="hidden"
                        accept="image/png, image/jpeg" // Only allow image files
                      />
                      <button type="button" onClick={handleAvatarClick} className="rounded-full relative group">
                        <Avatar className="h-24 w-24">
                          <AvatarImage src={avatarPreview} alt={name} />
                          <AvatarFallback className="text-3xl">{name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                          <Camera className="h-8 w-8 text-white" />
                        </div>
                      </button>
                      
                      {avatarFile && (
                        <p className="text-xs text-muted-foreground">New avatar selected — will save with profile</p>
                      )}
                    </div>
                    
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="name">Display Name</Label>
                        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="username">Username</Label>
                        <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="bio">Bio</Label>
                      <Textarea 
                        id="bio" 
                        value={bio} 
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Tell us about yourself and your work..."
                        className="min-h-[100px]"
                      />
                    </div>
                    
                    <Button type="submit" className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                      Save Changes
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle>Social Links</CardTitle>
                  <CardDescription>Connect your social media profiles</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {socialPlatforms.map((platform) => (
                        <div className="space-y-2" key={platform}>
                            <Label htmlFor={platform} className="capitalize">{platform}</Label>
                            <Input
                                id={platform}
                                // This now safely gets the value or defaults to an empty string
                                value={socialLinks[platform] || ''}
                                onChange={(e) => handleSocialLinkChange(platform, e.target.value)}
                                placeholder={`Your ${platform} profile URL`}
                            />
                        </div>
                    ))}
                    <Button onClick={handleProfileUpdate} variant="outline" className="w-full">
                      Update Social Links
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Payouts Tab */}
          <TabsContent value="payouts">
          <Card>
              <CardHeader>
                  <CardTitle>Payout Method</CardTitle>
                  <CardDescription>
                      Connect your PayPal account to receive payments for your sales.
                  </CardDescription>
              </CardHeader>
              <CardContent>
                  <PayPalConnect/>
              </CardContent>
          </Card>
      </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-6 mt-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="shadow-sm border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Password & Authentication
                  </CardTitle>
                  <CardDescription>Secure your account with a strong password</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <form onSubmit={handleChangePassword} className="space-y-4">
                    <h3 className="text-lg font-semibold">Change Password</h3>
                    <div className="space-y-2">
                      <Label htmlFor="current-password">Current Password</Label>
                      <Input id="current-password" type="password" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="new-password">New Password</Label>
                      <Input id="new-password" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                      <PasswordStrengthIndicator password={newPassword} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirm-password">Confirm New Password</Label>
                      <Input id="confirm-password" type="password" required />
                    </div>
                    <Button type="submit" className="w-full">
                      Update Password
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle>Two-Factor Authentication</CardTitle>
                  <CardDescription>Add an extra layer of security to your account</CardDescription>
                </CardHeader>
                <CardContent>
                  <TwoFactorSetup isTwoFactorEnabled={settings?.twoFactor?.isVerified} onChanged={fetchSettings} />
                </CardContent>
              </Card>
            </div>

            {/* Account Danger Zone */}
            <Card className="shadow-sm border-0 bg-red-50/70 dark:bg-red-900/20 backdrop-blur-sm border-red-200 dark:border-red-800">
              <CardHeader>
                <CardTitle className="text-red-600 dark:text-red-400 flex items-center gap-2">
                  <Trash2 className="h-5 w-5" />
                  Danger Zone
                </CardTitle>
                <CardDescription className="text-red-600 dark:text-red-400">
                  Irreversible and destructive actions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="destructive" className="w-full">
                  Delete Account
                </Button>
                <p className="text-xs text-muted-foreground mt-2">
                  This will permanently delete your account and all associated data. This action cannot be undone.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6 mt-6">
            <Card className="shadow-sm border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Email Notifications
                </CardTitle>
                <CardDescription>Choose what notifications you want to receive</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {Object.entries(emailNotifications).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <div className="space-y-1">
                        <Label className="font-medium capitalize">
                          {key.replace(/([A-Z])/g, ' $1').replace(/^/, '').trim()}
                        </Label>
                        <p className="text-sm text-muted-foreground">
                          {key === 'newFollowers' && 'Get notified when someone follows you'}
                          {key === 'productUpdates' && 'Updates about your uploaded products'}
                          {key === 'salesNotifications' && 'Notifications when someone purchases your items'}
                          {key === 'marketing' && 'Promotional emails and product announcements'}
                          {key === 'weeklyDigest' && 'Weekly summary of your account activity'}
                        </p>
                      </div>
                      <Switch
                        checked={value}
                        onCheckedChange={(checked) => handleNotificationUpdate(key, checked)}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Roblox Tab */}
          <TabsContent value="roblox" className="mt-6">
            <Card className="shadow-sm border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gamepad2 className="h-5 w-5" />
                  Roblox Verification
                </CardTitle>
                <CardDescription>
                  Link your Roblox account to get a verified badge on your public profile.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RobloxVerification user={settings} fetchUser={fetchSettings} />
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>
    </div>
  );
}


export default function ProfilePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    }>
      <ProfilePageContent />
    </Suspense>
  );
}