'use client';

import { useState } from 'react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  CheckCircle2, RefreshCw, Unlink, Copy, AlertTriangle,
  Gamepad2, Loader2, ExternalLink,
} from 'lucide-react';

// ─── Tiny copy-to-clipboard helper ───────────────────────────────────────────
function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button type="button" variant="outline" size="sm" onClick={handleCopy} className="shrink-0">
      <Copy className="h-3.5 w-3.5 mr-1.5" />
      {copied ? 'Copied!' : 'Copy'}
    </Button>
  );
}

// ─── STATE 1 — Not linked, idle ───────────────────────────────────────────────
function IdleState({ onStart }) {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    if (!username.trim()) return;
    setLoading(true);
    try {
      await onStart(username.trim());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 p-4 rounded-lg bg-muted/50 border">
        <Gamepad2 className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
        <div className="text-sm text-muted-foreground space-y-1">
          <p>Linking your Roblox account adds a <span className="font-medium text-foreground">Verified</span> badge to your public profile and lets buyers trust that you're a real Roblox creator.</p>
          <p>Each Roblox account can only be linked to <span className="font-medium text-foreground">one</span> TechAeros account.</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="roblox-username">Your Roblox Username</Label>
        <div className="flex gap-2">
          <Input
            id="roblox-username"
            placeholder="e.g. Builderman"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleStart()}
          />
          <Button onClick={handleStart} disabled={loading || !username.trim()} className="shrink-0">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Start Verification'}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Enter your exact Roblox username (case-insensitive).
        </p>
      </div>
    </div>
  );
}

// ─── STATE 2 — Pending verification ──────────────────────────────────────────
function PendingState({ roblox, onConfirm, onRegenerate, onCancel }) {
  const [confirming, setConfirming] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const handleConfirm = async () => {
    setConfirming(true);
    try { await onConfirm(); } finally { setConfirming(false); }
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try { await onRegenerate(); } finally { setRegenerating(false); }
  };

  const expiresIn = roblox.verificationCodeExpires
    ? Math.max(0, Math.round((new Date(roblox.verificationCodeExpires) - Date.now()) / 60000))
    : 10;

  return (
    <div className="space-y-5">

      {/* Roblox account preview */}
      <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50 border">
        {roblox.avatarUrl ? (
          <img src={roblox.avatarUrl} alt="Roblox avatar" className="w-14 h-14 rounded-xl object-cover border" />
        ) : (
          <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center">
            <Gamepad2 className="h-6 w-6 text-muted-foreground" />
          </div>
        )}
        <div>
          <p className="font-semibold">{roblox.pendingUsername}</p>
          <p className="text-xs text-muted-foreground">Roblox account to verify</p>
          <a
            href={`https://www.roblox.com/users/${roblox.robloxId}/profile`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-primary hover:underline inline-flex items-center gap-1 mt-0.5"
          >
            View on Roblox <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      </div>

      {/* Step instructions */}
      <div className="space-y-3">
        <p className="text-sm font-medium">Follow these steps to verify:</p>

        <div className="space-y-3 text-sm">
          <div className="flex gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold mt-0.5">1</span>
            <div>
              <p>Copy the verification code below:</p>
              <div className="flex items-center gap-2 mt-2 p-2.5 rounded-md bg-muted border font-mono text-sm break-all">
                <span className="flex-1 select-all">{roblox.verificationCode}</span>
                <CopyButton text={roblox.verificationCode} />
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold mt-0.5">2</span>
            <div>
              <p>
                Go to your{' '}
                <a href="https://www.roblox.com/my/account#!/info" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-0.5">
                  Roblox profile settings <ExternalLink className="h-3 w-3" />
                </a>
                {' '}and paste the code anywhere in your <strong>About / Bio</strong> section. Save your profile.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold mt-0.5">3</span>
            <p>Come back here and click <strong>Verify Now</strong>. You can remove the code from your bio afterwards.</p>
          </div>
        </div>
      </div>

      {/* Expiry notice */}
      <div className="flex items-start gap-2 p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        <p>This code expires in ~{expiresIn} min. If it expires, generate a new one — the old code is instantly invalidated.</p>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleConfirm} disabled={confirming} className="flex-1">
          {confirming
            ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Checking bio…</>
            : '✓ Verify Now'
          }
        </Button>
        <Button
          variant="outline"
          onClick={handleRegenerate}
          disabled={regenerating}
          title="Get a fresh code if you want a different one — the current code is immediately invalidated"
        >
          {regenerating
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : <><RefreshCw className="h-3.5 w-3.5 mr-1.5" />New Code</>
          }
        </Button>
        <Button variant="ghost" onClick={onCancel} className="text-muted-foreground">
          Cancel
        </Button>
      </div>
    </div>
  );
}

// ─── STATE 3 — Verified ───────────────────────────────────────────────────────
function VerifiedState({ roblox, onUnlink }) {
  const [unlinking, setUnlinking] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleUnlink = async () => {
    setUnlinking(true);
    try { await onUnlink(); } finally { setUnlinking(false); setShowConfirm(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
        {roblox.avatarUrl ? (
          <img src={roblox.avatarUrl} alt="Roblox avatar" className="w-14 h-14 rounded-xl object-cover border" />
        ) : (
          <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center">
            <Gamepad2 className="h-6 w-6" />
          </div>
        )}
        <div>
          <div className="flex items-center gap-2">
            <p className="font-semibold">{roblox.username}</p>
            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 text-xs">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Verified
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">Roblox account linked</p>
          <a
            href={`https://www.roblox.com/users/${roblox.robloxId}/profile`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-primary hover:underline inline-flex items-center gap-1 mt-0.5"
          >
            View on Roblox <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      </div>

      <Separator />

      <div className="space-y-2">
        <p className="text-sm font-medium text-destructive">Danger Zone</p>
        {!showConfirm ? (
          <Button variant="outline" size="sm" onClick={() => setShowConfirm(true)} className="text-destructive border-destructive/40 hover:bg-destructive/10">
            <Unlink className="h-3.5 w-3.5 mr-1.5" />
            Unlink Roblox Account
          </Button>
        ) : (
          <div className="p-3 rounded-md border border-destructive/40 space-y-3">
            <p className="text-xs text-muted-foreground">
              Are you sure? Your verified status will be removed. You can re-link the same or a different Roblox account afterwards.
              A record of this link will be kept for security purposes.
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setShowConfirm(false)} className="flex-1">Cancel</Button>
              <Button size="sm" variant="destructive" onClick={handleUnlink} disabled={unlinking} className="flex-1">
                {unlinking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Yes, Unlink'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main component (used in account settings tab) ───────────────────────────
export default function RobloxVerification({ user, fetchUser }) {
  const roblox = user?.roblox;

  // Determine which state to show
  const isVerified = roblox?.isVerified;
  const isPending  = !isVerified && roblox?.verificationCode && roblox?.robloxId;

  const handleStart = async (robloxUsername) => {
    try {
      await api.post('/roblox/start', { robloxUsername });
      await fetchUser();
      toast.success('Verification started! Follow the steps below.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start verification.');
    }
  };

  const handleConfirm = async () => {
    try {
      const { data } = await api.post('/roblox/confirm');
      await fetchUser();
      toast.success(data.message || 'Roblox account verified!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed.');
    }
  };

  const handleRegenerate = async () => {
    try {
      const { data } = await api.post('/roblox/regenerate');
      await fetchUser();
      toast.success('New code generated. The old code is now invalid.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not regenerate code.');
    }
  };

  const handleCancel = async () => {
    // Cancel clears the pending state by starting a fresh unlink-like reset
    // We can do this by just calling fetchUser — or clear via a lightweight reset.
    // Simplest: reload user so the UI reflects any stale state.
    await fetchUser();
  };

  const handleUnlink = async () => {
    try {
      const { data } = await api.delete('/roblox/unlink');
      await fetchUser();
      toast.success(data.message || 'Roblox account unlinked.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not unlink account.');
    }
  };

  return (
    <div>
      {isVerified ? (
        <VerifiedState roblox={roblox} onUnlink={handleUnlink} />
      ) : isPending ? (
        <PendingState
          roblox={roblox}
          onConfirm={handleConfirm}
          onRegenerate={handleRegenerate}
          onCancel={handleCancel}
        />
      ) : (
        <IdleState onStart={handleStart} />
      )}
    </div>
  );
}
