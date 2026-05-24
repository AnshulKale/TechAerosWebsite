'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../lib/api';
import { Eye, EyeOff } from 'lucide-react';

// Shadcn UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [token, setToken] = useState('');
  const [userId, setUserId] = useState(null);
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const router = useRouter();
  const { manualLogin } = useAuth();

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/auth/login', { identifier, password });
      if (response.data.twoFactorRequired) {
        setTwoFactorRequired(true);
        setUserId(response.data.userId);
      } else {
        manualLogin(response.data);
        router.push('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleTwoFactorSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/auth/2fa/validate', { userId, token });
      manualLogin(response.data);
      router.push('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid 2FA code.');
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  return (
    <div className="flex items-center justify-center py-12">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {twoFactorRequired ? 'Two-Factor Authentication' : 'Welcome Back!'}
          </CardTitle>
          <CardDescription>
            {twoFactorRequired 
              ? 'Enter the 6-digit code from your authenticator app.'
              : 'Sign in to continue to TechAeros.'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!twoFactorRequired ? (
            <form onSubmit={handleLoginSubmit} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="identifier">Email or Username</Label>
                <Input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="you@example.com or username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2 relative">
                <div className="flex items-center">
                  <Label htmlFor="password">Password</Label>
                  <Link href="/forgot-password" className="ml-auto inline-block text-sm underline">
                    Forgot your password?
                  </Link>
                </div>
                <Input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" onClick={togglePasswordVisibility} className="absolute right-3 top-[2.3rem] text-muted-foreground">
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Signing In...' : 'Sign In'}</Button>
            </form>
          ) : (
            <form onSubmit={handleTwoFactorSubmit} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="token">6-Digit Code</Label>
                <Input id="token" type="text" value={token} onChange={(e) => setToken(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Verifying...' : 'Verify'}</Button>
            </form>
          )}
          
          {error && <p className="mt-4 text-center text-sm text-red-500">{error}</p>}

          <Separator className="my-6" />

          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline">Google</Button>
            <Button variant="outline">Facebook</Button>
            <Button variant="outline">Discord</Button>
          </div>

          <div className="mt-6 text-center text-sm">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="underline">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}