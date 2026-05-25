'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { PayPalButtons } from '@paypal/react-paypal-js';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import {
  Upload, Download, Loader2, Zap, Shield, Star,
  FileCode, CheckCircle2, History, Lock, Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export const metadata = { title: 'Obfuscator | TechAeros' };

// Visual metadata per package — prices / credits come from the server
const PKG_META = {
  basic_5: {
    icon: Zap,
    color: 'text-blue-400',
    border: 'border-blue-500/30',
    glow: 'hover:border-blue-500/60',
    badge: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    tierLabel: 'Tier 1',
    tagline: 'For LocalScripts and simple tools',
  },
  pro_5: {
    icon: Shield,
    color: 'text-violet-400',
    border: 'border-violet-500/30',
    glow: 'hover:border-violet-500/60',
    badge: 'bg-violet-500/10 text-violet-400 border border-violet-500/20',
    tierLabel: 'Tier 2',
    tagline: 'Maximum protection — encrypted blob',
  },
  bundle: {
    icon: Star,
    color: 'text-amber-400',
    border: 'border-amber-500/30',
    glow: 'hover:border-amber-500/60',
    badge: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    tierLabel: 'Bundle',
    tagline: 'Best value — both tiers included',
    popular: true,
  },
};

const TIER_INFO = {
  tier1: {
    label: 'Tier 1',
    desc: 'Variable renaming + string encryption. Works in all script types.',
    color: 'text-blue-400',
  },
  tier2: {
    label: 'Tier 2',
    desc: 'Full encrypted wrapper using load(). Requires a server-side Script.',
    color: 'text-violet-400',
  },
};

// ─── Credit pill ──────────────────────────────────────────────────────────────
function CreditPill({ tier, count }) {
  const colors = tier === 'tier1'
    ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
    : 'bg-violet-500/10 text-violet-400 border-violet-500/20';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${colors}`}>
      {tier === 'tier1' ? <Zap className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}
      {count} × {TIER_INFO[tier].label}
    </span>
  );
}

// ─── Pricing card ─────────────────────────────────────────────────────────────
function PricingCard({ pkg, onPurchaseSuccess }) {
  const meta = PKG_META[pkg.id] || {};
  const Icon = meta.icon || Zap;

  const createOrder = async () => {
    try {
      const { data } = await api.post('/obfuscator/purchase/create', { packageId: pkg.id });
      return data.paypalOrderId;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not initiate purchase.');
      throw err;
    }
  };

  const onApprove = async (data) => {
    try {
      const res = await api.post('/obfuscator/purchase/capture', {
        paypalOrderId: data.orderID,
        packageId: pkg.id,
      });
      toast.success(`Credits added! You now have ${res.data.tier1} Tier 1 and ${res.data.tier2} Tier 2 credits.`);
      onPurchaseSuccess(res.data);
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        'Payment recorded but credits may be delayed — refresh the page.',
        { duration: 8000 }
      );
    }
  };

  return (
    <div className={`relative rounded-xl border ${meta.border} ${meta.glow} bg-card p-6 flex flex-col gap-5 transition-colors duration-200`}>
      {meta.popular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="rounded-full bg-amber-500 px-3 py-0.5 text-xs font-semibold text-black">
            Most Popular
          </span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 rounded-lg bg-card p-2 border ${meta.border}`}>
          <Icon className={`h-5 w-5 ${meta.color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-white">{pkg.label}</h3>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${meta.badge}`}>{meta.tierLabel}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{meta.tagline}</p>
        </div>
      </div>

      {/* Price */}
      <div>
        <span className="text-3xl font-bold text-white">${pkg.price}</span>
        <span className="text-muted-foreground text-sm ml-1">one-time</span>
        <p className="text-xs text-muted-foreground mt-1">
          {pkg.tier1 > 0 && pkg.tier2 > 0
            ? `${pkg.tier1} Tier 1 uses + ${pkg.tier2} Tier 2 uses`
            : pkg.tier1 > 0
            ? `${pkg.tier1} Tier 1 uses`
            : `${pkg.tier2} Tier 2 uses`}
        </p>
      </div>

      {/* PayPal button */}
      <div className="mt-auto">
        <PayPalButtons
          style={{ layout: 'vertical', height: 40, shape: 'rect', color: 'gold' }}
          createOrder={createOrder}
          onApprove={onApprove}
          onError={(err) => {
            console.error('PayPal error:', err);
            toast.error('A PayPal error occurred.');
          }}
        />
      </div>
    </div>
  );
}

// ─── Drop zone ────────────────────────────────────────────────────────────────
function DropZone({ onFile, file, fileError }) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const validate = (f) => {
    if (!f) return;
    if (!/\.(lua|luau)$/i.test(f.name)) {
      onFile(null, 'Only .lua and .luau files are accepted.');
      return;
    }
    if (f.size > 200 * 1024) {
      onFile(null, 'File is too large (max 200 KB).');
      return;
    }
    onFile(f, null);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    validate(e.dataTransfer.files[0]);
  }, []);

  const onDragOver = useCallback((e) => { e.preventDefault(); setIsDragging(true); }, []);
  const onDragLeave = useCallback(() => setIsDragging(false), []);

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors duration-150 select-none
          ${isDragging
            ? 'border-primary bg-primary/5'
            : file
            ? 'border-green-500/50 bg-green-500/5'
            : fileError
            ? 'border-red-500/50 bg-red-500/5'
            : 'border-muted-foreground/30 hover:border-muted-foreground/60 hover:bg-muted/30'
          }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".lua,.luau"
          className="hidden"
          onChange={(e) => validate(e.target.files[0])}
        />
        {file ? (
          <div className="flex flex-col items-center gap-2">
            <FileCode className="h-8 w-8 text-green-400" />
            <p className="font-medium text-green-400">{file.name}</p>
            <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB — click to change</p>
          </div>
        ) : fileError ? (
          <div className="flex flex-col items-center gap-2">
            <Upload className="h-8 w-8 text-red-400" />
            <p className="text-sm text-red-400">{fileError}</p>
            <p className="text-xs text-muted-foreground">Click to try again</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Upload className="h-8 w-8 text-muted-foreground" />
            <p className="font-medium">Drop your file here</p>
            <p className="text-sm text-muted-foreground">or click to browse — .lua and .luau only, max 200 KB</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function ObfuscatorPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const [credits, setCredits]       = useState({ tier1: 0, tier2: 0 });
  const [packages, setPackages]     = useState([]);
  const [loading, setLoading]       = useState(true);

  const [selectedFile, setSelectedFile]   = useState(null);
  const [fileError, setFileError]         = useState(null);
  const [selectedTier, setSelectedTier]   = useState('tier1');
  const [running, setRunning]             = useState(false);
  const [runResult, setRunResult]         = useState(null);
  const [downloading, setDownloading]     = useState(false);

  const hasTier1    = credits.tier1 > 0;
  const hasTier2    = credits.tier2 > 0;
  const hasAny      = hasTier1 || hasTier2;
  const hasBoth     = hasTier1 && hasTier2;

  // Load credits and packages
  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) { router.push('/login'); return; }

    const load = async () => {
      try {
        const [credRes, pkgRes] = await Promise.all([
          api.get('/obfuscator/credits'),
          api.get('/obfuscator/packages'),
        ]);
        setCredits(credRes.data);
        setPackages(pkgRes.data);

        // Auto-set tier based on what the user has
        if (credRes.data.tier1 > 0) setSelectedTier('tier1');
        else if (credRes.data.tier2 > 0) setSelectedTier('tier2');
      } catch (err) {
        toast.error('Failed to load obfuscator data.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAuthenticated, authLoading]);

  // When credits change (after purchase), fix tier selection if needed
  useEffect(() => {
    if (!hasBoth) {
      if (hasTier1) setSelectedTier('tier1');
      else if (hasTier2) setSelectedTier('tier2');
    }
  }, [credits]);

  const handleFile = (file, error) => {
    setSelectedFile(file);
    setFileError(error);
    setRunResult(null);
  };

  const handleRun = async () => {
    if (!selectedFile) { toast.error('Please select a file first.'); return; }
    if (!hasAny) { toast.error('You have no credits.'); return; }

    setRunning(true);
    setRunResult(null);

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('tier', selectedTier);

    try {
      const { data } = await api.post('/obfuscator/run', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setRunResult(data);
      setCredits(data.credits);
      setSelectedFile(null);
      toast.success('Obfuscation complete!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Obfuscation failed. Your credit has been refunded.');
    } finally {
      setRunning(false);
    }
  };

  const handleDownload = async (jobId, filename) => {
    setDownloading(true);
    try {
      const { data } = await api.get(`/obfuscator/download/${jobId}`);
      // Trigger download via hidden link
      const a = document.createElement('a');
      a.href = data.downloadUrl;
      a.download = data.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="mb-10">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold mb-2">Obfuscator</h1>
            <p className="text-muted-foreground max-w-xl leading-relaxed">
              Protect your Lua and Luau scripts from being read or reversed. Upload your file,
              choose a protection tier, and download your obfuscated script.
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-2">
            {hasAny && (
              <div className="flex flex-wrap gap-2">
                {credits.tier1 > 0 && <CreditPill tier="tier1" count={credits.tier1} />}
                {credits.tier2 > 0 && <CreditPill tier="tier2" count={credits.tier2} />}
              </div>
            )}
            <Button variant="outline" size="sm" asChild>
              <Link href="/obfuscator/history">
                <History className="h-4 w-4 mr-2" />
                History
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* ── Upload section (only if user has credits) ───────────────────────── */}
      {hasAny && (
        <div className="mb-12">
          <h2 className="text-xl font-semibold mb-4">Run Obfuscation</h2>

          <div className="rounded-xl border bg-card p-6 space-y-5">
            {/* Tier selector */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1">
                <label className="text-sm font-medium mb-1.5 block">Protection Tier</label>
                {hasBoth ? (
                  <Select value={selectedTier} onValueChange={setSelectedTier}>
                    <SelectTrigger className="w-full sm:w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tier1">
                        <span className="flex items-center gap-2">
                          <Zap className="h-3.5 w-3.5 text-blue-400" />
                          Tier 1 — Variable renaming + string encryption
                        </span>
                      </SelectItem>
                      <SelectItem value="tier2">
                        <span className="flex items-center gap-2">
                          <Shield className="h-3.5 w-3.5 text-violet-400" />
                          Tier 2 — Full encrypted load() wrapper
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm
                    ${selectedTier === 'tier1'
                      ? 'border-blue-500/30 text-blue-400'
                      : 'border-violet-500/30 text-violet-400'}`}>
                    {selectedTier === 'tier1'
                      ? <><Zap className="h-3.5 w-3.5" /> Tier 1</>
                      : <><Shield className="h-3.5 w-3.5" /> Tier 2</>}
                  </div>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  {TIER_INFO[selectedTier].desc}
                </p>
              </div>

              {/* Credits remaining for selected tier */}
              <div className="text-sm text-muted-foreground sm:text-right">
                <span className="font-medium text-foreground">{credits[selectedTier]}</span> credit{credits[selectedTier] !== 1 ? 's' : ''} remaining
              </div>
            </div>

            {/* Tier 2 notice */}
            {selectedTier === 'tier2' && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-amber-400">
                <Info className="h-4 w-4 mt-0.5 shrink-0" />
                <span>
                  Tier 2 uses <code className="font-mono text-xs">load()</code> — this only works in server-side <strong>Script</strong> contexts on Roblox, not in LocalScripts.
                  Use Tier 1 for client-side scripts.
                </span>
              </div>
            )}

            {/* Drop zone */}
            <DropZone onFile={handleFile} file={selectedFile} fileError={fileError} />

            {/* Run button */}
            <div className="flex items-center gap-3">
              <Button
                size="lg"
                onClick={handleRun}
                disabled={!selectedFile || running || credits[selectedTier] < 1}
                className="min-w-36"
              >
                {running
                  ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Obfuscating…</>
                  : <><Lock className="mr-2 h-4 w-4" />Run Obfuscation</>}
              </Button>
              {credits[selectedTier] < 1 && (
                <p className="text-sm text-amber-400">No {TIER_INFO[selectedTier].label} credits — buy below.</p>
              )}
            </div>

            {/* Result */}
            {runResult && (
              <div className="flex items-center justify-between rounded-lg border border-green-500/30 bg-green-500/5 px-4 py-3">
                <div className="flex items-center gap-2 text-green-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span className="text-sm font-medium">{runResult.filename} — ready to download</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-green-500/30 text-green-400 hover:bg-green-500/10 ml-3 shrink-0"
                  disabled={downloading}
                  onClick={() => handleDownload(runResult.jobId, runResult.filename)}
                >
                  {downloading
                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    : <><Download className="h-3.5 w-3.5 mr-1.5" />Download</>}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Pricing section ──────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">
            {hasAny ? 'Buy More Credits' : 'Get Started'}
          </h2>
          {!hasAny && (
            <p className="text-sm text-muted-foreground">Credits stack — buy multiple times.</p>
          )}
        </div>

        {/* Tier explanation */}
        <div className="grid sm:grid-cols-2 gap-3 mb-6">
          {['tier1', 'tier2'].map(tier => (
            <div key={tier} className={`rounded-lg border p-4 text-sm
              ${tier === 'tier1' ? 'border-blue-500/20 bg-blue-500/5' : 'border-violet-500/20 bg-violet-500/5'}`}>
              <div className={`flex items-center gap-2 font-medium mb-1 ${TIER_INFO[tier].color}`}>
                {tier === 'tier1' ? <Zap className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
                {TIER_INFO[tier].label}
              </div>
              <p className="text-muted-foreground text-xs leading-relaxed">{TIER_INFO[tier].desc}</p>
            </div>
          ))}
        </div>

        {/* Package cards */}
        <div className="grid sm:grid-cols-3 gap-5">
          {packages.map(pkg => (
            <PricingCard
              key={pkg.id}
              pkg={pkg}
              onPurchaseSuccess={(newCredits) => setCredits(newCredits)}
            />
          ))}
        </div>

        <p className="text-xs text-muted-foreground mt-4 text-center">
          Credits are non-refundable once used. Unused credits do not expire.
          Purchases stack — buying twice adds to your existing balance.
        </p>
      </div>

    </div>
  );
}
