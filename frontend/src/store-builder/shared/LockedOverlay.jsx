'use client';
import { Lock } from 'lucide-react';
import { blockRequiredTier } from '../lib/tierGates';

/**
 * LockedOverlay
 * Renders over a block on the canvas when the block's required tier
 * exceeds the store's current tier. Also used in the palette label.
 */
export default function LockedOverlay({ blockType }) {
  const required = blockRequiredTier(blockType);
  const label = required.charAt(0).toUpperCase() + required.slice(1);

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded
                    bg-black/60 backdrop-blur-[2px] pointer-events-none">
      <div className="flex items-center gap-1.5 bg-background/90 text-foreground rounded-full px-3 py-1.5 shadow-lg text-xs font-semibold">
        <Lock className="h-3.5 w-3.5 text-amber-400" />
        <span>{label} plan required</span>
      </div>
      <p className="text-[11px] text-white/70 max-w-[200px] text-center leading-snug">
        You can place this block but it won't be publishable until you upgrade.
      </p>
    </div>
  );
}
