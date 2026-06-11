'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import {
  Upload, Download, Loader2, Lock, FileCode,
  CheckCircle2, History, Shield, Zap, Eye, Package
} from 'lucide-react';
import { Button } from '@/components/ui/button';

import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
const PAYPAL_OPTIONS = {
  "client-id": process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID,
  currency: "USD",
  intent: "capture",
};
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

  const onDrop     = useCallback((e) => { e.preventDefault(); setIsDragging(false); validate(e.dataTransfer.files[0]); }, []);
  const onDragOver = useCallback((e) => { e.preventDefault(); setIsDragging(true); }, []);
  const onDragLeave= useCallback(() => setIsDragging(false), []);

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors duration-150 select-none
        ${isDragging ? 'border-primary bg-primary/5'
          : file      ? 'border-green-500/60 bg-green-50 dark:bg-green-500/5'
          : fileError ? 'border-red-400/60 bg-red-50 dark:bg-red-500/5'
          :             'border-border hover:border-muted-foreground/50 hover:bg-muted/40'}`}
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
          <p className="font-medium text-foreground">Drop your .lua or .luau file here</p>
          <p className="text-sm text-muted-foreground">Max 200 KB</p>
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function ObfuscatorPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const [credits, setCredits]   = useState({ tier1: 0 });
  const [packages, setPackages] = useState([]);
  const [loading, setLoading]   = useState(true);

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError]       = useState(null);
  const [running, setRunning]           = useState(false);
  const [runResult, setRunResult]       = useState(null);
  const [downloading, setDownloading]   = useState(false);

  const hasCredits = credits.tier1 > 0;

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
      } catch { toast.error('Failed to load obfuscator data.'); }
      finally  { setLoading(false); }
    };
    load();
  }, [isAuthenticated, authLoading]);

  const handleFile = (file, error) => { setSelectedFile(file); setFileError(error); setRunResult(null); };

  const handleRun = async () => {
    if (!selectedFile) { toast.error('Select a file first.'); return; }
    setRunning(true); setRunResult(null);
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('tier', 'tier1');
    try {
      const { data } = await api.post('/obfuscator/run', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setRunResult(data);
      setCredits(data.credits);
      setSelectedFile(null);
      toast.success('Obfuscation complete!');
      window.dispatchEvent(new Event('notificationsUpdated')); // refresh the bell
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

  // Get the single package (standard_10 or whatever the backend returns)
  const pkg = packages.find(p => p.tier1 > 0) || packages[0];

  const createOrder = async () => {
    try {
      const { data } = await api.post('/obfuscator/purchase/create', { packageId: pkg?.id });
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
        packageId: pkg?.id,
      });
      const added = res.data.tier1 - credits.tier1;
      toast.success(`${added > 0 ? added + ' uses added! ' : ''}You now have ${res.data.tier1} uses remaining.`);
      setCredits(res.data);
      window.dispatchEvent(new Event('notificationsUpdated')); // refresh the bell
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        'Payment captured but credits may be delayed — refresh the page.',
        { duration: 8000 }
      );
    }
  };

  return (
    <PayPalScriptProvider options={PAYPAL_OPTIONS}>
    <div className="container mx-auto px-4 py-12 max-w-4xl">

      {/* Header */}
      <div className="mb-10">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Script Obfuscator</h1>
            <p className="text-muted-foreground max-w-lg leading-relaxed">
              Transform your Lua and Luau scripts into hardened, unreadable code —
              without changing how they run.
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            {hasCredits && (
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-sm font-semibold text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400">
                <Zap className="h-3.5 w-3.5" />
                {credits.tier1} use{credits.tier1 !== 1 ? 's' : ''} remaining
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

      {/* What it does — feature strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10">
        {[
          { icon: Eye,     title: 'Identifier Obfuscation', desc: 'Every local variable and function is renamed to a high-entropy random string.' },
          { icon: Lock,    title: 'String Encryption',      desc: 'All string literals are encrypted at rest and decrypted at runtime — invisible to static analysis.' },
          { icon: Shield,  title: 'Junk Injection',         desc: 'Realistic-looking dead code is woven throughout, making reverse-engineering a dead end.' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Icon className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">{title}</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      {/* Run obfuscation — only when user has credits */}
      {hasCredits && (
        <div className="mb-12">
          <h2 className="text-xl font-semibold text-foreground mb-4">Run Obfuscation</h2>
          <div className="rounded-xl border bg-card p-6 space-y-5">

            <DropZone onFile={handleFile} file={selectedFile} fileError={fileError} />

            <div className="flex items-center gap-3 flex-wrap">
              <Button
                size="lg"
                onClick={handleRun}
                disabled={!selectedFile || running || !hasCredits}
                className="min-w-44"
              >
                {running
                  ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Obfuscating…</>
                  : <><Lock className="mr-2 h-4 w-4" />Obfuscate Script</>}
              </Button>
              <p className="text-xs text-muted-foreground">
                Uses 1 credit · <span className="font-medium text-foreground">{credits.tier1}</span> remaining
              </p>
            </div>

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

      {/* Pricing */}
      <div>
        <h2 className="text-xl font-semibold text-foreground mb-1">
          {hasCredits ? 'Buy More Uses' : 'Get Started'}
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          One-time purchase — uses never expire and stack when you buy again.
        </p>

        <div className="max-w-sm">
          <div className="relative rounded-xl border-2 border-primary/40 bg-card p-6 flex flex-col gap-5 shadow-sm">

            {/* Badge */}
            <div className="absolute -top-3 left-6">
              <span className="rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                Works in all script types
              </span>
            </div>

            {/* Title */}
            <div className="flex items-center gap-3 pt-1">
              <div className="rounded-lg border bg-muted p-2">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-bold text-foreground text-lg">Obfuscation Pack</h3>
                <p className="text-xs text-muted-foreground">10 script uses included</p>
              </div>
            </div>

            {/* Price */}
            <div>
              <div className="flex items-end gap-1">
                <span className="text-4xl font-extrabold text-foreground">$2</span>
                <span className="text-muted-foreground text-sm mb-1">one-time</span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">$0.20 per obfuscation</p>
            </div>

            {/* Feature list */}
            <ul className="space-y-2 text-sm">
              {[
                'Variable & function renaming',
                'String literal encryption',
                'Junk code injection',
                'Script, LocalScript & ModuleScript support',
                'Files stored for 30 days',
              ].map(f => (
                <li key={f} className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  {f}
                </li>
              ))}
            </ul>

            {/* PayPal */}
            {pkg ? (
              <div>
                <PayPalButtons
                  style={{ layout: 'vertical', height: 44, shape: 'rect', color: 'gold' }}
                  createOrder={createOrder}
                  onApprove={onApprove}
                  onError={(err) => { console.error('PayPal error:', err); toast.error('A PayPal error occurred.'); }}
                />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground text-center">Loading payment options…</p>
            )}

          </div>
        </div>

        <p className="text-xs text-muted-foreground mt-4">
          Credits are consumed on use and are non-refundable. Unused credits do not expire.
        </p>
      </div>

    </div>
    </PayPalScriptProvider>
  );
}
