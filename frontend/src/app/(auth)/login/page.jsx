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

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // 2FA step
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [token, setToken] = useState('');
  const [userId, setUserId] = useState(null);

  // Email verification OTP step (unverified account tries to log in)
  const [emailVerificationRequired, setEmailVerificationRequired] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [otp, setOtp] = useState('');

  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const { manualLogin } = useAuth();

  // ── Step 1: Login ──────────────────────────────────────────────────────────
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/auth/login', { identifier, password });
      if (data.emailVerificationRequired) {
        setVerificationEmail(data.email);
        setEmailVerificationRequired(true);
      } else if (data.twoFactorRequired) {
        setTwoFactorRequired(true);
        setUserId(data.userId);
      } else {
        manualLogin(data);
        router.push('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  // ── 2FA submit ─────────────────────────────────────────────────────────────
  const handleTwoFactorSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/auth/2fa/validate', { userId, token });
      manualLogin(data);
      router.push('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid 2FA code.');
    } finally {
      setLoading(false);
    }
  };

  // ── Email OTP submit (unverified account) ─────────────────────────────────
  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/auth/verify-email', { email: verificationEmail, otp });
      manualLogin(data);
      router.push('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  // ── Determine card title + description ────────────────────────────────────
  const cardTitle = twoFactorRequired
    ? 'Two-Factor Authentication'
    : emailVerificationRequired
      ? 'Verify your email'
      : 'Welcome Back!';

  const cardDesc = twoFactorRequired
    ? 'Enter the 6-digit code from your authenticator app.'
    : emailVerificationRequired
      ? `We sent a new code to ${verificationEmail}. Enter it below to finish signing in.`
      : 'Sign in to continue to TechAeros.';

  return (
    <div className="flex items-center justify-center py-12">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{cardTitle}</CardTitle>
          <CardDescription>{cardDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          {!twoFactorRequired && !emailVerificationRequired && (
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
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-[2.3rem] text-muted-foreground">
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Signing In...' : 'Sign In'}</Button>
            </form>
          )}

          {twoFactorRequired && (
            <form onSubmit={handleTwoFactorSubmit} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="token">6-Digit Code</Label>
                <Input id="token" type="text" value={token} onChange={(e) => setToken(e.target.value)} required autoFocus />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Verifying...' : 'Verify'}</Button>
            </form>
          )}

          {emailVerificationRequired && (
            <form onSubmit={handleOtpSubmit} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="otp">Verification Code</Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  required
                  autoFocus
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading || otp.length !== 6}>
                {loading ? 'Verifying...' : 'Verify & Sign In'}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Didn&apos;t get the email? Check your spam folder. The code expires in 15 minutes.
              </p>
            </form>
          )}

          {error && <p className="mt-4 text-center text-sm text-red-500">{error}</p>}

          {!twoFactorRequired && !emailVerificationRequired && (
            <div className="mt-6 text-center text-sm">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="underline">Sign up</Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
