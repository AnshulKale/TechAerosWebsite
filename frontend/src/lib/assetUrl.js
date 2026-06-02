/**
 * Normalizes any stored asset path to a safe, browser-facing /cdn/ URL.
 * The R2 public domain is stripped server-side via Next.js rewrites so it
 * never appears in the browser's network tab.
 *
 * Handles every format that may be stored in the DB:
 *  1. Full R2 URL  → "https://pub-xxx.r2.dev/stores/..."  → "/cdn/stores/..."
 *  2. /cdn/ path   → "/cdn/stores/..."                    → unchanged
 *  3. Bare path    → "stores/abc/branding/file.jpg"        → "/cdn/stores/..."
 *  4. Other URL    → "https://other.cdn.com/..."           → unchanged (pass-through)
 *  5. null / ""    → null
 *
 * @param {string|null|undefined} path - The stored asset path or URL
 * @returns {string|null}
 */
const R2_PUBLIC_URL = process.env.NEXT_PUBLIC_R2_PUBLIC_URL || '';

export const assetUrl = (path) => {
  if (!path) return null;

  // Already proxied — nothing to do
  if (path.startsWith('/cdn/')) return path;

  // Full R2 URL — strip the domain, replace with /cdn/
  if (R2_PUBLIC_URL && path.startsWith(R2_PUBLIC_URL)) {
    const key = path.slice(R2_PUBLIC_URL.length).replace(/^\//, '');
    return `/cdn/${key}`;
  }

  // Some other absolute URL (e.g. an external avatar) — pass through unchanged
  if (path.startsWith('http')) return path;

  // Bare relative path (old storeBranding format) — prefix with /cdn/
  return `/cdn/${path}`;
};
