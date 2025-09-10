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
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import TwoFactorSetup from '@/components/TwoFactorSetup';
import api from '@/lib/api';
import { toast } from 'sonner';
import ConnectPayPalButton from '@/components/ConnectPayPalButton';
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
} from 'lucide-react';

export default function ProfilePage() {
  const { user, setUser, isAuthenticated, loading, updateUserState, fetchUser} = useAuth();
  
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
    const merchantId = searchParams.get('merchantIdInPayPal');

    if (merchantId && !hasFinalized.current) {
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
          router.replace('/account-settings', { scroll: false }); 

        } catch (error) {
          toast.error("Failed to connect PayPal account. Please try again.", { id: toastId });
        }
      };

      finalizeConnection(merchantId);
    }
  }, [searchParams, router, setUser]);

  // Initialize form data
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
    if (user) {
      setName(user.name || '');
      setUsername(user.username || '');
      setBio(user.bio || '');
      setEmail(user.email || '');
      
      // Initialize with user data or defaults
      setSocialLinks(user.socialLinks || {
        twitter: '',
        instagram: '',
        youtube: '',
        artstation: '',
        behance: ''
      });
      
      setEmailNotifications(user.emailNotifications || {
        newFollowers: true,
        productUpdates: true,
        salesNotifications: true,
        marketing: false,
        weeklyDigest: true
      });

      setAvatarPreview(user.avatarUrl || null);
    }
  }, [user, isAuthenticated, loading, router]);
  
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
    const toastId = toast.loading("Updating profile...");
    
    try {
      const { data } = await api.put('/auth/profile', {
        name,
        username,
        bio,
        socialLinks,
        email,
      });
      
      updateUserState(data); 
      toast.success("Profile updated successfully!", { id: toastId });
    } catch (error) {
      toast.error("Failed to update profile. Please try again.", { id: toastId });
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

  const handleChangePassword = async (e) => {
    e.preventDefault();
    // Implementation for password change
  };

  const handleAvatarUpload = async () => {
    // 1. Handle edge case: no new file selected
    if (!avatarFile) {
      toast.info("No new image was selected.");
      return;
    }

    const toastId = toast.loading("Uploading avatar...");

    try {
      // 2. Get a secure upload URL from the backend
      const { data: urlData } = await api.post('/uploads/generate-url', {
        fileType: avatarFile.name.split('.').pop(),
        contentType: avatarFile.type,
        uploadType: 'userAvatar' // This tells the backend how to structure the folder path
      });

      // 3. Upload the image file directly to Cloudflare R2
      await fetch(urlData.uploadUrl, {
        method: 'PUT',
        body: avatarFile,
        headers: {
          'Content-Type': avatarFile.type,
        },
      });

      await api.put('/auth/profile', { avatarUrl: urlData.publicFileUrl });

      
      await fetchUser(); 

      setAvatarFile(null);
      toast.success("Avatar updated successfully!", { id: toastId });

    } catch (error) {
      console.error("Avatar upload failed:", error);
      toast.error("Failed to upload avatar. Please try again.", { id: toastId });
    }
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
          <TabsList className="grid w-full grid-cols-1 lg:grid-cols-5 h-auto p-1 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm border shadow-sm">
            <TabsTrigger value="profile" className="flex items-center gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700">
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="payouts" className="flex items-center gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700">
              <CreditCard className="h-4 w-4" />
              <span className="hidden sm:inline">Payouts</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Security</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="privacy" className="flex items-center gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700">
              <Eye className="h-4 w-4" />
              <span className="hidden sm:inline">Privacy</span>
            </TabsTrigger>
          </TabsList>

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
                      
                      {/* --- UPLOAD BUTTON --- */}
                      <Button type="button" variant="outline" size="sm" onClick={handleAvatarUpload}>
                        Save Avatar
                      </Button>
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
          <TabsContent value="payouts" className="space-y-6 mt-6">
            <Card className="shadow-sm border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Payout Method
                </CardTitle>
                <CardDescription>
                  Connect your PayPal account to receive payments for your sales.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isPayPalConnected ? (
                  <div className="space-y-4">
                    <div className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-green-800 dark:text-green-300 flex items-center gap-2">
                            <DollarSign className="h-5 w-5" />
                            PayPal Account Connected
                          </p>
                          <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                            Your PayPal Merchant ID is securely saved and verified.
                          </p>
                          {user.paypalEmail && (
                            <p className="text-sm text-muted-foreground mt-2">
                              Connected to: {user.paypalEmail}
                            </p>
                          )}
                        </div>
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          Active
                        </Badge>
                      </div>
                    </div>
                    
                    <Button variant="outline" className="w-full">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Manage PayPal Settings
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                      <p className="text-yellow-800 dark:text-yellow-300 font-medium">No Payout Method Connected</p>
                      <p className="text-yellow-600 dark:text-yellow-400 text-sm mt-1">
                        Connect PayPal to start receiving payments from your sales
                      </p>
                    </div>
                    <ConnectPayPalButton />
                  </div>
                )}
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
                      <Input id="new-password" type="password" required />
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
                  <TwoFactorSetup isTwoFactorEnabled={user.twoFactor?.isVerified} />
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

          {/* Privacy Tab */}
          <TabsContent value="privacy" className="space-y-6 mt-6">

            {/* Data & Privacy */}
            <Card className="shadow-sm border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="h-5 w-5" />
                  Data & Privacy
                </CardTitle>
                <CardDescription>Manage your personal data and privacy preferences</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Button variant="outline" className="h-auto p-4 flex-col items-start">
                    <div className="font-medium">Download Your Data</div>
                    <div className="text-sm text-muted-foreground mt-1">Get a copy of all your account data</div>
                  </Button>
                  <Button variant="outline" className="h-auto p-4 flex-col items-start">
                    <div className="font-medium">Privacy Policy</div>
                    <div className="text-sm text-muted-foreground mt-1">Review our privacy practices</div>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}