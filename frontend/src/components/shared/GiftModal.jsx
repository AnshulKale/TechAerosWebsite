'use client';

import { useState, useEffect, useRef } from 'react';
import api from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import Image from 'next/image';
import { assetUrl } from '@/lib/assetUrl';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Gift, Search, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// ── States: 'search' → 'confirm' → 'done' ───────────────────────────────────

export default function GiftModal({ open, onOpenChange, orderId, productName, thumbnailUrl, onGifted }) {
  const [stage, setStage]           = useState('search');
  const [query, setQuery]           = useState('');
  const [results, setResults]       = useState([]);
  const [searching, setSearching]   = useState(false);
  const [selected, setSelected]     = useState(null); // { _id, username, name, avatarUrl }
  const [submitting, setSubmitting] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const inputRef    = useRef(null);
  const dropdownRef = useRef(null);
  const debouncedQ  = useDebounce(query, 300);

  // Reset everything when modal opens/closes
  useEffect(() => {
    if (open) {
      setStage('search');
      setQuery('');
      setResults([]);
      setSelected(null);
      setSubmitting(false);
      setDropdownOpen(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  // User search
  useEffect(() => {
    if (!debouncedQ || debouncedQ.length < 2) { setResults([]); setDropdownOpen(false); return; }
    if (selected) return; // don't re-search after selection
    let cancelled = false;
    setSearching(true);
    api.get(`/users/search?q=${encodeURIComponent(debouncedQ)}`)
      .then(res => { if (!cancelled) { setResults(res.data); setDropdownOpen(res.data.length > 0); } })
      .catch(() => {})
      .finally(() => { if (!cancelled) setSearching(false); });
    return () => { cancelled = true; };
  }, [debouncedQ, selected]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selectUser = (user) => {
    setSelected(user);
    setQuery(user.username);
    setDropdownOpen(false);
    setResults([]);
  };

  const clearSelection = () => {
    setSelected(null);
    setQuery('');
    setResults([]);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleGift = async () => {
    setSubmitting(true);
    try {
      await api.post(`/orders/${orderId}/gift`, { recipientId: selected._id });
      setStage('done');
      onGifted?.(orderId, selected.username);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gift failed. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">

        {/* ── Search stage ── */}
        {stage === 'search' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Gift className="h-4 w-4 text-primary" />
                Gift a product
              </DialogTitle>
            </DialogHeader>

            {/* Product preview */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
              <div className="relative h-10 w-10 rounded-md overflow-hidden flex-shrink-0 bg-muted">
                {thumbnailUrl && (
                  <Image src={assetUrl(thumbnailUrl)} alt={productName} fill className="object-cover" />
                )}
              </div>
              <p className="text-sm font-medium truncate">{productName}</p>
            </div>

            {/* User search */}
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">Search by username or name</p>
              <div className="relative" ref={dropdownRef}>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                  <Input
                    ref={inputRef}
                    placeholder="Type a username…"
                    value={query}
                    onChange={e => { setQuery(e.target.value); if (selected) setSelected(null); }}
                    onFocus={() => results.length > 0 && setDropdownOpen(true)}
                    className="pl-9 pr-9"
                  />
                  {searching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-muted-foreground" />
                  )}
                </div>

                {/* Dropdown results */}
                {dropdownOpen && results.length > 0 && (
                  <div className="absolute z-50 mt-1 w-full rounded-md border border-border bg-popover shadow-md overflow-hidden">
                    {results.map(user => (
                      <button
                        key={user._id}
                        type="button"
                        onMouseDown={e => { e.preventDefault(); selectUser(user); }}
                        className="flex items-center gap-3 w-full px-3 py-2 text-sm hover:bg-muted/60 transition-colors text-left"
                      >
                        <Avatar className="h-7 w-7 flex-shrink-0">
                          <AvatarImage src={user.avatarUrl} />
                          <AvatarFallback className="text-xs">{user.username?.slice(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium truncate">@{user.username}</p>
                          {user.name && user.name !== user.username && (
                            <p className="text-xs text-muted-foreground truncate">{user.name}</p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected user chip */}
              {selected && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-primary/10 border border-primary/20">
                  <Avatar className="h-6 w-6 flex-shrink-0">
                    <AvatarImage src={selected.avatarUrl} />
                    <AvatarFallback className="text-xs">{selected.username?.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium flex-1">@{selected.username}</span>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Change
                  </button>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                className="flex-1"
                disabled={!selected}
                onClick={() => setStage('confirm')}
              >
                <Gift className="mr-2 h-3.5 w-3.5" />
                Gift
              </Button>
            </div>
          </>
        )}

        {/* ── Confirm stage ── */}
        {stage === 'confirm' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Confirm gift
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                You're about to gift <span className="font-semibold text-foreground">{productName}</span> to{' '}
                <span className="font-semibold text-foreground">@{selected?.username}</span>.
              </p>
              <div className="rounded-md bg-amber-500/10 border border-amber-500/20 px-3 py-2.5">
                <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                  This can't be undone. The item will remain in your library greyed out, and{' '}
                  @{selected?.username} will receive a copy in their purchases.
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => setStage('search')} disabled={submitting}>
                Back
              </Button>
              <Button className="flex-1" onClick={handleGift} disabled={submitting}>
                {submitting
                  ? <><Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />Gifting…</>
                  : <><Gift className="mr-2 h-3.5 w-3.5" />Confirm gift</>
                }
              </Button>
            </div>
          </>
        )}

        {/* ── Done stage ── */}
        {stage === 'done' && (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            <div>
              <p className="font-semibold text-lg">Gift sent!</p>
              <p className="text-sm text-muted-foreground mt-1">
                <span className="font-medium text-foreground">@{selected?.username}</span> can now download {productName}.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        )}

      </DialogContent>
    </Dialog>
  );
}
