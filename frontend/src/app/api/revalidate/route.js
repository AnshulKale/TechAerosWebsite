import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

/**
 * POST /api/revalidate
 *
 * Called from the browser (dashboard) after any product mutation —
 * delete, publish, unpublish, or update — to immediately purge the
 * Next.js ISR cache for the affected pages.
 *
 * Body: { secret: string, paths?: string[] }
 *
 * If `paths` is omitted it defaults to ['/'] (home page).
 * The route handler runs server-side, so `revalidatePath` works here.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { secret, paths } = body;

    // Validate the shared secret so random external callers can't hammer this.
    if (!secret || secret !== process.env.NEXT_PUBLIC_REVALIDATION_SECRET) {
      return NextResponse.json({ error: 'Invalid revalidation secret.' }, { status: 401 });
    }

    // Default to home page; caller can pass extra paths if needed.
    const pathsToRevalidate = Array.isArray(paths) && paths.length > 0 ? paths : ['/'];

    for (const p of pathsToRevalidate) {
      revalidatePath(p);
    }

    return NextResponse.json({ revalidated: true, paths: pathsToRevalidate });
  } catch (err) {
    console.error('[/api/revalidate] Error:', err);
    return NextResponse.json({ error: 'Revalidation failed.' }, { status: 500 });
  }
}
