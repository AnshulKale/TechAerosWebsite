'use client';
import { useMemo } from 'react';
import { Render } from '@puckeditor/core';
import '@puckeditor/core/puck.css';
import { buildConfig } from '@/store-builder/config';
import { migratePageData } from '@/store-builder/lib/migrations';
import { StoreDataProvider } from '@/store-builder/lib/StoreDataContext';

/**
 * StorePageRenderer
 * Client component — wraps Puck's <Render> so it can use the 'use client'
 * directive while the parent StorePage is a Server Component.
 *
 * Store + product data flows through both StoreDataContext (used by block
 * internals) and Puck's metadata prop (used by resolveFields/resolveData).
 * Legacy zones-based data (Puck 0.18) is migrated to slots on the fly.
 */
export default function StorePageRenderer({ pageJson, storeTier, metadata, isDraftPreview, storeSlug, isOwner }) {
  const config = useMemo(() => buildConfig({ storeTier }), [storeTier]);
  const data = useMemo(() => migratePageData(pageJson, config), [pageJson, config]);

  return (
    <StoreDataProvider store={metadata?.store ?? null} products={metadata?.products ?? []}>
      <div className="w-full">
        {/* Draft preview banner */}
        {isDraftPreview && (
          <div className="flex items-center justify-between px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 text-xs">
            <span className="text-amber-400 font-medium">⚠ Draft preview — not visible to visitors</span>
            <a href={`/store/${storeSlug}/edit`} className="font-semibold text-amber-400 hover:underline">
              Back to editor →
            </a>
          </div>
        )}

        {/* Owner toolbar on published page */}
        {isOwner && !isDraftPreview && (
          <div className="flex items-center justify-end px-4 py-1.5 bg-background/80 border-b border-border text-xs backdrop-blur-sm">
            <a href={`/store/${storeSlug}/edit`} className="font-semibold text-primary hover:underline">
              Edit store page →
            </a>
          </div>
        )}

        <Render config={config} data={data} metadata={metadata ?? {}} />
      </div>
    </StoreDataProvider>
  );
}
