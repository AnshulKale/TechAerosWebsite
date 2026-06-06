/**
 * revalidatePages — client-side helper
 *
 * Fires a POST to /api/revalidate and returns immediately.
 * It is intentionally fire-and-forget: we never block the UI waiting
 * for cache purge, and a failure is only logged — the 30-second ISR
 * safety net on the home page will clean up in the worst case.
 *
 * @param {string[]} paths  Next.js paths to revalidate. Defaults to ['/'].
 */
export async function revalidatePages(paths = ['/']) {
  const secret = process.env.NEXT_PUBLIC_REVALIDATION_SECRET;

  if (!secret) {
    console.warn('[revalidate] NEXT_PUBLIC_REVALIDATION_SECRET is not set — skipping revalidation.');
    return;
  }

  try {
    const res = await fetch('/api/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, paths }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.warn('[revalidate] Server responded with error:', res.status, text);
    }
  } catch (err) {
    // Network failure, Next.js not running, etc. — not fatal.
    console.warn('[revalidate] Failed to reach /api/revalidate:', err.message);
  }
}
