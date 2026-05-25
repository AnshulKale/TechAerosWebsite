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
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Visual metadata per package — prices/credits come from server
const PKG_META = {
  basic_5: {
    icon: Zap,
    iconColor: 'text-blue-500',
    borderClass: 'border-blue-500/30 hover:border-blue-500/60',
    badgeClass: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
    tierLabel: 'Tier 1',
    tagline: 'Works in all script types (LocalScript, Script)',
  },
  pro_5: {
    icon: Shield,
    iconColor: 'text-violet-500',
    borderClass: 'border-violet-500/30 hover:border-violet-500/60',
    badgeClass: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400',
    tierLabel: 'Tier 2',
    tagline: 'Maximum protection — fully encrypted blob',
  },
  bundle: {
    icon: Star,
    iconColor: 'text-amber-500',
    borderClass: 'border-amber-500/40 hover:border-amber-500/70',
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
    tierLabel: 'Bundle',
    tagline: 'Best value — both tiers included',
    popular: true,
  },
};

const TIER_INFO = {
  tier1: {
    label: 'Tier 1',
    desc: 'Variable renaming + string encryption. Works in all Roblox script types.',
    iconColor: 'text-blue-500',
  },
  tier2: {
    label: 'Tier 2',
    desc: 'Entire script encrypted as a runtime blob via load(). Requires a server-side Script — does not work in LocalScript.',
    iconColor: 'text-violet-500',
  },
};

// ─── Credit pill ──────────────────────────────────────────────────────────────
function CreditPill({ tier, count }) {
  const cls = tier === 'tier1'
    ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20'
    : 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/10 dark:text-violet-400 dark:border-violet-500/20';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${cls}`}>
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
        'Payment captured but credits may be delayed — refresh the page.',
        { duration: 8000 }
      );
    }
  };

  return (
    <div className={`relative rounded-xl border bg-card p-6 flex flex-col gap-4 transition-colors duration-200 ${meta.borderClass}`}>
      {meta.popular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="rounded-full bg-amber-500 px-3 py-0.5 text-xs font-semibold text-black whitespace-nowrap">
            Most Popular
          </span>
        </div>
      )}

      {/* Icon + name row */}
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-lg border p-2 bg-muted">
          <Icon className={`h-5 w-5 ${meta.iconColor}`} />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-foreground">{pkg.label}</h3>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}>{meta.tierLabel}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{meta.tagline}</p>
        </div>
      </div>

      {/* Price */}
      <div>
        <span className="text-3xl font-bold text-foreground">${pkg.price}</span>
        <span className="text-muted-foreground text-sm ml-1">one-time</span>
        <p className="text-xs text-muted-foreground mt-1">
          {pkg.tier1 > 0 && pkg.tier2 > 0
            ? `${pkg.tier1} Tier 1 + ${pkg.tier2} Tier 2 uses`
            : pkg.tier1 > 0
            ? `${pkg.tier1} Tier 1 uses`
            : `${pkg.tier2} Tier 2 uses`}
        </p>
      </div>

      {/* PayPal */}
      <div className="mt-auto">
        <PayPalButtons
          style={{ layout: 'vertical', height: 40, shape: 'rect', color: 'gold' }}
          createOrder={createOrder}
          onApprove={onApprove}
          onError={(err) => { console.error('PayPal error:', err); toast.error('A PayPal error occurred.'); }}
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
    if (!/\.(lua|luau)$/i.test(f.name)) { onFile(null, 'Only .lua and .luau files are accepted.'); return; }
    if (f.size > 200 * 1024)            { onFile(null, 'File is too large — max 200 KB.'); return; }
    onFile(f, null);
  };

  const onDrop      = useCallback((e) => { e.preventDefault(); setIsDragging(false); validate(e.dataTransfer.files[0]); }, []);
  const onDragOver  = useCallback((e) => { e.preventDefault(); setIsDragging(true); }, []);
  const onDragLeave = useCallback(() => setIsDragging(false), []);

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors duration-150 select-none
        ${isDragging ? 'border-primary bg-primary/5'
          : file     ? 'border-green-500/60 bg-green-50 dark:bg-green-500/5'
          : fileError? 'border-red-400/60 bg-red-50 dark:bg-red-500/5'
          :            'border-border hover:border-muted-foreground/50 hover:bg-muted/40'}`}
    >
      <input ref={inputRef} type="file" accept=".lua,.luau" className="hidden"
        onChange={(e) => validate(e.target.files[0])} />
      {file ? (
        <div className="flex flex-col items-center gap-2">
          <FileCode className="h-8 w-8 text-green-600 dark:text-green-400" />
          <p className="font-medium text-green-700 dark:text-green-400">{file.name}</p>
          <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB — click to change</p>
        </div>
      ) : fileError ? (
        <div className="flex flex-col items-center gap-2">
          <Upload className="h-8 w-8 text-red-500" />
          <p className="text-sm text-red-600 dark:text-red-400">{fileError}</p>
          <p className="text-xs text-muted-foreground">Click to try again</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <Upload className="h-8 w-8 text-muted-foreground" />
          <p className="font-medium text-foreground">Drop your file here</p>
          <p className="text-sm text-muted-foreground">.lua and .luau only — max 200 KB</p>
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function ObfuscatorPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const [credits, setCredits]   = useState({ tier1: 0, tier2: 0 });
  const [packages, setPackages] = useState([]);
  const [loading, setLoading]   = useState(true);

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError]       = useState(null);
  const [selectedTier, setSelectedTier] = useState('tier1');
  const [running, setRunning]           = useState(false);
  const [runResult, setRunResult]       = useState(null);
  const [downloading, setDownloading]   = useState(false);

  const hasTier1 = credits.tier1 > 0;
  const hasTier2 = credits.tier2 > 0;
  const hasAny   = hasTier1 || hasTier2;
  const hasBoth  = hasTier1 && hasTier2;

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
        if (credRes.data.tier1 > 0) setSelectedTier('tier1');
        else if (credRes.data.tier2 > 0) setSelectedTier('tier2');
      } catch { toast.error('Failed to load obfuscator data.'); }
      finally  { setLoading(false); }
    };
    load();
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    if (!hasBoth) {
      if (hasTier1) setSelectedTier('tier1');
      else if (hasTier2) setSelectedTier('tier2');
    }
  }, [credits]);

  const handleFile = (file, error) => { setSelectedFile(file); setFileError(error); setRunResult(null); };

  const handleRun = async () => {
    if (!selectedFile) { toast.error('Select a file first.'); return; }
    setRunning(true); setRunResult(null);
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
    } finally { setRunning(false); }
  };

  const handleDownload = async (jobId) => {
    setDownloading(true);
    try {
      const { data } = await api.get(`/obfuscator/download/${jobId}`);
      const a = document.createElement('a');
      a.href = data.downloadUrl; a.download = data.filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    } catch (err) { toast.error(err.response?.data?.message || 'Download failed.'); }
    finally { setDownloading(false); }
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

      {/* Header */}
      <div className="mb-10">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Obfuscator</h1>
            <p className="text-muted-foreground max-w-xl leading-relaxed">
              Protect your Lua and Luau scripts. Upload a file, choose a tier, and download
              a protected version that is extremely difficult to reverse-engineer.
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            {hasAny && (
              <div className="flex flex-wrap gap-2">
                {credits.tier1 > 0 && <CreditPill tier="tier1" count={credits.tier1} />}
                {credits.tier2 > 0 && <CreditPill tier="tier2" count={credits.tier2} />}
              </div>
            )}
            <Button variant="outline" size="sm" asChild>
              <Link href="/obfuscator/history">
                <History className="h-4 w-4 mr-2" /> History
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Upload section — only shown when user has credits */}
      {hasAny && (
        <div className="mb-12">
          <h2 className="text-xl font-semibold text-foreground mb-4">Run Obfuscation</h2>
          <div className="rounded-xl border bg-card p-6 space-y-5">

            {/* Tier selector row */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Protection Tier</label>
                {hasBoth ? (
                  <Select value={selectedTier} onValueChange={setSelectedTier}>
                    <SelectTrigger className="w-full sm:w-72">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tier1">
                        <span className="flex items-center gap-2">
                          <Zap className="h-3.5 w-3.5 text-blue-500" />
                          Tier 1 — Variable renaming + string encryption
                        </span>
                      </SelectItem>
                      <SelectItem value="tier2">
                        <span className="flex items-center gap-2">
                          <Shield className="h-3.5 w-3.5 text-violet-500" />
                          Tier 2 — Fully encrypted runtime blob
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium
                    ${selectedTier === 'tier1'
                      ? 'border-blue-200 text-blue-700 bg-blue-50 dark:border-blue-500/30 dark:text-blue-400 dark:bg-blue-500/5'
                      : 'border-violet-200 text-violet-700 bg-violet-50 dark:border-violet-500/30 dark:text-violet-400 dark:bg-violet-500/5'}`}>
                    {selectedTier === 'tier1'
                      ? <><Zap className="h-3.5 w-3.5" /> Tier 1</>
                      : <><Shield className="h-3.5 w-3.5" /> Tier 2</>}
                  </div>
                )}
                <p className="text-xs text-muted-foreground mt-1.5">{TIER_INFO[selectedTier].desc}</p>
              </div>
              <p className="text-sm text-muted-foreground sm:text-right shrink-0">
                <span className="font-semibold text-foreground">{credits[selectedTier]}</span>{' '}
                credit{credits[selectedTier] !== 1 ? 's' : ''} remaining
              </p>
            </div>

            {/* Tier 2 notice */}
            {selectedTier === 'tier2' && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/5 dark:text-amber-400">
                <Info className="h-4 w-4 mt-0.5 shrink-0" />
                <span>
                  Tier 2 uses <code className="font-mono text-xs bg-amber-100 dark:bg-amber-500/10 px-1 rounded">load()</code> — only works in server-side <strong>Script</strong> objects on Roblox.
                  Use Tier 1 for <strong>LocalScript</strong> or <strong>ModuleScript</strong>.
                </span>
              </div>
            )}

            <DropZone onFile={handleFile} file={selectedFile} fileError={fileError} />

            {/* Run button */}
            <div className="flex items-center gap-3 flex-wrap">
              <Button
                size="lg"
                onClick={handleRun}
                disabled={!selectedFile || running || credits[selectedTier] < 1}
                className="min-w-40"
              >
                {running
                  ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Obfuscating…</>
                  : <><Lock className="mr-2 h-4 w-4" />Run Obfuscation</>}
              </Button>
              {credits[selectedTier] < 1 && (
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  No {TIER_INFO[selectedTier].label} credits — buy below ↓
                </p>
              )}
            </div>

            {/* Success result */}
            {runResult && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-green-300 bg-green-50 px-4 py-3 dark:border-green-500/30 dark:bg-green-500/5">
                <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span className="text-sm font-medium">{runResult.filename} is ready</span>
                </div>
                <Button
                  size="sm" variant="outline"
                  className="shrink-0 border-green-300 text-green-700 hover:bg-green-100 dark:border-green-500/30 dark:text-green-400 dark:hover:bg-green-500/10"
                  disabled={downloading}
                  onClick={() => handleDownload(runResult.jobId)}
                >
                  {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <><Download className="h-3.5 w-3.5 mr-1.5" />Download</>}
                </Button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Pricing section — always visible */}
      <div>
        <h2 className="text-xl font-semibold text-foreground mb-1">
          {hasAny ? 'Buy More Credits' : 'Choose a Plan'}
        </h2>
        <p className="text-sm text-muted-foreground mb-5">
          One-time purchase — credits never expire and stack when you buy again.
        </p>

        {/* Tier explainer */}
        <div className="grid sm:grid-cols-2 gap-3 mb-6">
          {['tier1', 'tier2'].map(t => (
            <div key={t} className={`rounded-lg border p-4 text-sm
              ${t === 'tier1'
                ? 'border-blue-200 bg-blue-50 dark:border-blue-500/20 dark:bg-blue-500/5'
                : 'border-violet-200 bg-violet-50 dark:border-violet-500/20 dark:bg-violet-500/5'}`}>
              <div className={`flex items-center gap-2 font-semibold mb-1 ${TIER_INFO[t].iconColor}`}>
                {t === 'tier1' ? <Zap className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
                {TIER_INFO[t].label}
              </div>
              <p className="text-muted-foreground text-xs leading-relaxed">{TIER_INFO[t].desc}</p>
            </div>
          ))}
        </div>

        {/* Package cards */}
        <div className="grid sm:grid-cols-3 gap-5">
          {packages.map(pkg => (
            <PricingCard key={pkg.id} pkg={pkg} onPurchaseSuccess={setCredits} />
          ))}
        </div>

        <p className="text-xs text-muted-foreground mt-4 text-center">
          Credits are consumed on use and are non-refundable. Unused credits do not expire.
        </p>
      </div>

    </div>
  );
}
