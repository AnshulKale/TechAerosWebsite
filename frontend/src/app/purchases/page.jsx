'use client';

import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { assetUrl } from '@/lib/assetUrl';
import { Download, Loader2, ShoppingBag, ExternalLink, FileText, ChevronDown, Gift } from 'lucide-react';
import GiftModal from '@/components/shared/GiftModal';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// ─── Status badge ──────────────────────────────────────────────────────────────
const STATUS = {
  completed: { label: 'Completed', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  pending:   { label: 'Pending',   className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' },
  failed:    { label: 'Failed',    className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
};

function StatusBadge({ status }) {
  const cfg = STATUS[status] || { label: status, className: 'bg-gray-100 text-gray-600' };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

// ─── License badge ─────────────────────────────────────────────────────────────
const LICENSE_META = {
  standard:   { label: 'Standard',   className: 'bg-sky-500/10 text-sky-400 border border-sky-500/20' },
  commercial: { label: 'Commercial', className: 'bg-amber-500/10 text-amber-400 border border-amber-500/20' },
  developer:  { label: 'Developer',  className: 'bg-primary/10 text-primary border border-primary/20' },
  custom:     { label: 'Custom',     className: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' },
};

function LicenseBadge({ licenseType, licenseCustomText }) {
  const meta = LICENSE_META[licenseType] || LICENSE_META.standard;
  const isCustom = licenseType === 'custom' && licenseCustomText;

  if (isCustom) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold cursor-pointer hover:opacity-80 transition-opacity ${meta.className}`}>
            {meta.label} <ChevronDown className="h-3 w-3" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-80 text-sm" align="start">
          <p className="font-semibold mb-2 flex items-center gap-1.5">
            <FileText className="h-4 w-4" /> Custom License Terms
          </p>
          <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed text-xs">{licenseCustomText}</p>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <a
      href="/license"
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold hover:opacity-80 transition-opacity ${meta.className}`}
    >
      {meta.label}
    </a>
  );
}

// ─── Skeleton rows ─────────────────────────────────────────────────────────────
function TableSkeleton() {
  return Array.from({ length: 4 }).map((_, i) => (
    <TableRow key={i}>
      <TableCell><div className="flex items-center gap-3"><Skeleton className="h-12 w-12 rounded-md flex-shrink-0" /><Skeleton className="h-4 w-36" /></div></TableCell>
      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
      <TableCell><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
      <TableCell><Skeleton className="h-5 w-22 rounded-full" /></TableCell>
      <TableCell><Skeleton className="h-8 w-28 rounded-md" /></TableCell>
    </TableRow>
  ));
}

// ─── Main page ─────────────────────────────────────────────────────────────────
export default function PurchasesPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const [rows, setRows]         = useState([]); // flat: one row per order_item
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [downloading, setDownloading] = useState({}); // { [mongo_product_id]: true }
  const [giftModal, setGiftModal] = useState(null); // { orderId, productName, thumbnailUrl }

  const CACHE_KEY = 'purchases_cache';
  const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  // Extracted so handleDownload can call it directly after a download,
  // ensuring has_downloaded is always read from the server, not local state.
  const fetchPurchases = useCallback(async (bustCache = false) => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      // ── Try cache first (skip if busting) ───────────────────────────────────
      if (!bustCache) {
        try {
          const raw = sessionStorage.getItem(CACHE_KEY);
          if (raw) {
            const { ts, data } = JSON.parse(raw);
            if (Date.now() - ts < CACHE_TTL) {
              setRows(data);
              setLoading(false);
              return;
            }
          }
        } catch { /* ignore corrupt cache */ }
      }

      // ── Fetch fresh ──────────────────────────────────────────────────────────
      const { data: orders } = await api.get('/orders/myorders');

      const uniqueIds = [...new Set(
        orders.flatMap(o => o.items.map(item => item.mongo_product_id).filter(Boolean))
      )];

      let metaMap = {};
      if (uniqueIds.length > 0) {
        const { data: metas } = await api.post('/products/metadata', { ids: uniqueIds });
        metas.forEach(m => { metaMap[m._id] = m; });
      }

      const flat = orders.flatMap(order =>
        order.items.map(item => ({
          orderId:            order.order_id,
          orderDate:          order.created_at,
          orderStatus:        order.order_status,
          isGifted:           order.is_gifted           || false,
          giftedToUsername:   order.gifted_to_username  || null,
          isGift:             order.is_gift              || false,
          giftedFromUsername: order.gifted_from_username || null,
          // 'admin-gift' orders get a special "TechAeros Gift" badge instead of "Gift from @user"
          isAdminGift:        order.payment_provider === 'admin-gift',
          itemName:           item.name,
          itemPrice:          item.price,
          productId:          item.mongo_product_id,
          storeId:            item.mongo_store_id,
          productSlug:        metaMap[item.mongo_product_id]?.slug,
          thumbnailUrl:       metaMap[item.mongo_product_id]?.thumbnailUrl,
          storeName:          metaMap[item.mongo_product_id]?.store?.name,
          storeSlug:          metaMap[item.mongo_product_id]?.store?.slug,
          licenseType:        item.license_type         || 'standard',
          licenseCustomText:  item.license_custom_text  || '',
          // Source of truth is the DB — never trust local state for this flag
          hasDownloaded:      item.has_downloaded       || false,
        }))
      );

      setRows(flat);

      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: flat }));
      } catch { /* ignore if storage is full */ }

    } catch (err) {
      console.error(err);
      setError('Could not load your purchases.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) { router.push('/login'); return; }
    fetchPurchases();
  }, [isAuthenticated, authLoading, fetchPurchases]);

  // ─── Gift handler ────────────────────────────────────────────────────────────
  const handleGifted = (orderId, recipientUsername) => {
    setRows(prev => prev.map(r =>
      r.orderId === orderId
        ? { ...r, isGifted: true, giftedToUsername: recipientUsername }
        : r
    ));
    try { sessionStorage.removeItem('purchases_cache'); } catch { /* ignore */ }
  };

  // ─── Download confirm state (shown before first download) ────────────────────
  const [downloadConfirm, setDownloadConfirm] = useState(null); // { productId, productName, orderId }

  const handleDownloadWithWarning = (row) => {
    if (!row.hasDownloaded) {
      setDownloadConfirm({ productId: row.productId, productName: row.itemName, orderId: row.orderId });
    } else {
      handleDownload(row.productId, row.itemName);
    }
  };

  const confirmDownload = () => {
    if (!downloadConfirm) return;
    const { productId, productName, orderId } = downloadConfirm;
    setDownloadConfirm(null);
    handleDownload(productId, productName, orderId);
  };

  // ─── Download handler ────────────────────────────────────────────────────────
  const handleDownload = async (productId, productName, orderId) => {
    setDownloading(prev => ({ ...prev, [productId]: true }));
    try {
      const { data } = await api.get(`/products/${productId}/download-files`);
      if (!data.files || data.files.length === 0) {
        toast.info('No downloadable files found for this product.');
        return;
      }
      // Use hidden iframes to trigger downloads.
      // Why: R2 pre-signed URLs are cross-origin, so the browser ignores the `download`
      // attribute on <a> tags. Iframes load the URL directly — the server's
      // Content-Disposition: attachment header triggers the save dialog regardless of origin.
      for (const file of data.files) {
        const iframe = document.createElement('iframe');
        iframe.style.cssText = 'display:none;width:0;height:0;border:0;position:fixed;left:-9999px;';
        iframe.src = file.downloadUrl;
        document.body.appendChild(iframe);
        // Stagger so browser doesn't treat rapid iframes as a popup storm
        await new Promise(r => setTimeout(r, 1000));
        document.body.removeChild(iframe);
      }
      toast.success(`Downloading ${data.files.length} file${data.files.length > 1 ? 's' : ''} from "${productName}"`);
      // Refetch from server so has_downloaded reflects the DB, not local state.
      // This is what makes the gift button permanently disappear after download.
      try { sessionStorage.removeItem(CACHE_KEY); } catch { /* ignore */ }
      await fetchPurchases(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Download failed.');
    } finally {
      setDownloading(prev => ({ ...prev, [productId]: false }));
    }
  };

  // ─── Render ──────────────────────────────────────────────────────────────────
  // No early null return during authLoading — the table's own `loading` state (true by default)
  // renders TableSkeleton automatically. This lets SSR produce a meaningful skeleton
  // instead of blank content between header and footer.
  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <ShoppingBag className="h-7 w-7" />
          My Purchases
        </h1>
        <p className="text-muted-foreground mt-1">
          Every product you've bought. Click Download to get your files.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order History</CardTitle>
          <CardDescription>
            {!loading && !error && `${rows.length} item${rows.length !== 1 ? 's' : ''} purchased`}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Product</TableHead>
                <TableHead>Store</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>License</TableHead>
                <TableHead className="pr-6 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>

              {/* Loading state */}
              {loading && <TableSkeleton />}

              {/* Error state */}
              {!loading && error && (
                <TableRow>
                  <TableCell colSpan={7} className="py-16 text-center text-destructive">{error}</TableCell>
                </TableRow>
              )}

              {/* Empty state */}
              {!loading && !error && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-16 text-center">
                    <ShoppingBag className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                    <p className="font-semibold">No purchases yet</p>
                    <p className="text-sm text-muted-foreground mb-4">When you buy a product it will appear here.</p>
                    <Button asChild size="sm"><Link href="/products">Browse Products</Link></Button>
                  </TableCell>
                </TableRow>
              )}

              {/* Data rows */}
              {!loading && !error && rows.map((row) => (
                <TableRow
                  key={`${row.orderId}-${row.productId}`}
                  className={row.isGifted ? 'opacity-50' : ''}
                >

                  {/* Product column */}
                  <TableCell className="pl-6">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-12 flex-shrink-0 rounded-md overflow-hidden bg-muted">
                        {row.thumbnailUrl ? (
                          <Image
                            src={assetUrl(row.thumbnailUrl) || '/placeholder-image.svg'}
                            alt={row.itemName}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-muted" />
                        )}
                      </div>
                      <div className="min-w-0">
                        {row.productSlug ? (
                          <Link
                            href={`/products/${row.productSlug}`}
                            className="font-medium hover:underline truncate flex items-center gap-1 max-w-[200px]"
                          >
                            {row.itemName}
                            <ExternalLink className="h-3 w-3 flex-shrink-0 text-muted-foreground" />
                          </Link>
                        ) : (
                          <span className="font-medium truncate block max-w-[200px]">{row.itemName}</span>
                        )}
                        <p className="text-xs text-muted-foreground">Order #{row.orderId}</p>
                      </div>
                    </div>
                  </TableCell>

                  {/* Store column */}
                  <TableCell>
                    {row.storeSlug ? (
                      <Link href={`/store/${row.storeSlug}`} className="text-sm hover:underline text-muted-foreground hover:text-foreground">
                        {row.storeName || '—'}
                      </Link>
                    ) : (
                      <span className="text-sm text-muted-foreground">{row.storeName || '—'}</span>
                    )}
                  </TableCell>

                  {/* Date column */}
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {new Date(row.orderDate).toLocaleDateString('en-US', {
                      year: 'numeric', month: 'short', day: 'numeric'
                    })}
                  </TableCell>

                  {/* Price column */}
                  <TableCell className="font-medium">
                    ${Number(row.itemPrice).toFixed(2)}
                  </TableCell>

                  {/* Status column */}
                  <TableCell>
                    <StatusBadge status={row.orderStatus} />
                  </TableCell>

                  {/* License snapshot column */}
                  <TableCell>
                    <LicenseBadge licenseType={row.licenseType} licenseCustomText={row.licenseCustomText} />
                  </TableCell>

                  {/* Actions column */}
                  <TableCell className="pr-6 text-right">
                    {/* Gifted-away badge */}
                    {row.isGifted && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Gift className="h-3 w-3" />
                        Gifted to @{row.giftedToUsername}
                      </span>
                    )}

                    {/* Received-as-gift badge — admin gifts get a special branded tag */}
                    {!row.isGifted && row.isGift && (
                      row.isAdminGift ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                          <Gift className="h-3 w-3" />
                          TechAeros Gift
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-primary">
                          <Gift className="h-3 w-3" />
                          Gift from @{row.giftedFromUsername}
                        </span>
                      )
                    )}

                    {/* Normal completed row: Download + Gift */}
                    {!row.isGifted && row.orderStatus === 'completed' && row.productId && (
                      <div className="flex items-center justify-end gap-2">
                        {/* Gift button — only available before first download */}
                        <div title={row.hasDownloaded ? 'Already downloaded — gifting unavailable' : 'Gift this product'}>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-8 px-2 ${!row.hasDownloaded ? 'text-muted-foreground hover:text-foreground' : 'text-muted-foreground/40 cursor-not-allowed'}`}
                            disabled={row.hasDownloaded}
                            onClick={() => setGiftModal({ orderId: row.orderId, productName: row.itemName, thumbnailUrl: row.thumbnailUrl })}
                          >
                            <Gift className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!!downloading[row.productId]}
                          onClick={() => handleDownloadWithWarning(row)}
                        >
                          {downloading[row.productId] ? (
                            <><Loader2 className="mr-2 h-3 w-3 animate-spin" />Preparing…</>
                          ) : (
                            <><Download className="mr-2 h-3 w-3" />Download</>
                          )}
                        </Button>
                      </div>
                    )}

                    {/* Non-completed, non-gifted */}
                    {!row.isGifted && row.orderStatus !== 'completed' && (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>

                </TableRow>
              ))}

            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Download confirmation modal (shown before first-ever download) */}
      {downloadConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-background border border-border rounded-xl shadow-xl p-6 max-w-sm w-full mx-4 space-y-4">
            <div className="flex items-center gap-2">
              <Download className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-base">Download &amp; Gifting</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Once you download <span className="font-medium text-foreground">{downloadConfirm.productName}</span>, you will <span className="font-medium text-foreground">permanently lose</span> the ability to gift it.
            </p>
            <div className="rounded-md bg-amber-500/10 border border-amber-500/20 px-3 py-2.5">
              <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                This can't be undone — gift the product instead if you want to transfer it to someone else.
              </p>
            </div>
            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => setDownloadConfirm(null)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={confirmDownload}>
                <Download className="mr-2 h-3.5 w-3.5" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Gift modal */}
      <GiftModal
        open={!!giftModal}
        onOpenChange={(v) => { if (!v) setGiftModal(null); }}
        orderId={giftModal?.orderId}
        productName={giftModal?.productName}
        thumbnailUrl={giftModal?.thumbnailUrl}
        onGifted={handleGifted}
      />
    </div>
  );
}
