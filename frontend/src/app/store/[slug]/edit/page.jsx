import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import EditorClient from './EditorClient';

/**
 * Server Component — auth gate + data fetch for the store builder editor.
 * Fetches the store (to confirm ownership), then the draft JSON + tier.
 * If the user isn't the owner, redirects to the public store page.
 */
async function getStoreForEditor(slug, cookieHeader) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/stores/${slug}`,
      { headers: { Cookie: cookieHeader }, cache: 'no-store' }
    );
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getMe(cookieHeader) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/users/me`,
      { headers: { Cookie: cookieHeader }, cache: 'no-store' }
    );
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getDraft(storeId, cookieHeader) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/stores/${storeId}/page/draft`,
      { headers: { Cookie: cookieHeader }, cache: 'no-store' }
    );
    if (!res.ok) return { tier: 'free', pageDraftJson: null };
    return res.json();
  } catch {
    return { tier: 'free', pageDraftJson: null };
  }
}

async function getStoreProducts(storeSlug) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/products?store=${storeSlug}&limit=50&status=Published`,
      { cache: 'no-store' }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.products ?? data ?? [];
  } catch {
    return [];
  }
}

export default async function EditPage({ params }) {
  const resolvedParams = await params;
  const { slug } = resolvedParams;

  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const [store, me] = await Promise.all([
    getStoreForEditor(slug, cookieHeader),
    getMe(cookieHeader),
  ]);

  if (!store) notFound();

  // Auth check — only the store owner can access the editor
  if (!me || store.owner?._id?.toString() !== me._id?.toString()) {
    redirect(`/store/${slug}`);
  }

  const [{ tier, pageDraftJson }, products] = await Promise.all([
    getDraft(store._id, cookieHeader),
    getStoreProducts(slug),
  ]);

  return (
    <EditorClient
      store={store}
      initialDraft={pageDraftJson}
      storeTier={tier}
      initialProducts={products}
    />
  );
}
