import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import FilterSidebar from '@/components/search/FilterSidebar';
import AppliedFilters from '@/components/search/AppliedFilters';
import StoreProductGrid from '@/components/store/StoreProductGrid';
import StoreSortSelect from '@/components/store/StoreSortSelect';
import StoreSearchInput from '@/components/store/StoreSearchInput';
import MobileFilterButton from '@/components/store/MobileFilterButton';
import { assetUrl } from '@/lib/assetUrl';
import StorePageRenderer from './StorePageRenderer';

async function getStore(slug) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/stores/${slug}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getCategoryTree() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/categories/tree`, { cache: 'no-store' });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function getPageData(slug) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/stores/${slug}/page/published`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json(); // { tier, pagePublishedJson, pageDraftJson }
  } catch {
    return null;
  }
}

async function getMe(cookieHeader) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/users/me`, {
      headers: { Cookie: cookieHeader },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getProducts(slug) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/products?store=${slug}&limit=50&status=Published`,
      { cache: 'no-store' }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.products ?? data ?? [];
  } catch {
    return [];
  }
}

export default async function StorePage({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  const { slug } = resolvedParams;
  if (!slug) return notFound();

  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const [store, categoryTree, pageData, me, products] = await Promise.all([
    getStore(slug),
    getCategoryTree(),
    getPageData(slug),
    getMe(cookieHeader),
    getProducts(slug),
  ]);

  if (!store) notFound();

  const isOwner = me && store.owner?._id?.toString() === me._id?.toString();
  const isDraftPreview = resolvedSearch?.preview === 'draft' && isOwner;

  // Decide which JSON to render
  const pageJson = isDraftPreview
    ? (pageData?.pageDraftJson ?? null)
    : (pageData?.pagePublishedJson ?? null);

  const storeTier = pageData?.tier ?? 'free';

  // If there's a published/draft page, render it with Puck
  if (pageJson) {
    const metadata = {
      store,
      products,
      featuredProducts: Object.fromEntries(products.map(p => [p._id, p])),
    };
    return (
      <StorePageRenderer
        pageJson={pageJson}
        storeTier={storeTier}
        metadata={metadata}
        isDraftPreview={isDraftPreview}
        storeSlug={slug}
        isOwner={isOwner}
      />
    );
  }

  // ── Fallback: original store layout ─────────────────────────────────────
  const bannerUrl = assetUrl(store.bannerUrl) || '';
  const avatarUrl = assetUrl(store.avatarUrl) || '';

  return (
    <div className="w-full">
      {isOwner && (
        <div className="flex items-center justify-between px-4 py-2 bg-primary/10 border-b border-primary/20 text-xs">
          <span className="text-muted-foreground">Your store doesn't have a custom page yet.</span>
          <a href={`/store/${slug}/edit`}
             className="font-semibold text-primary hover:underline">
            Set up Store Page →
          </a>
        </div>
      )}

      <div className="relative w-full h-54 md:h-60 bg-muted">
        {bannerUrl && (
          <Image src={bannerUrl} alt={`${store.name} banner`} fill className="object-cover" />
        )}
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center md:flex-row md:items-end md:text-left -mt-16">
          <Avatar className="h-32 w-32 border-4 border-background ring-2 ring-muted-foreground/20 shadow-lg bg-muted shrink-0 relative z-10">
            {avatarUrl && <AvatarImage src={avatarUrl} />}
            <AvatarFallback className="text-2xl font-semibold">{store.name.substring(0, 2)}</AvatarFallback>
          </Avatar>
          <div className="mt-4 md:mt-0 md:ml-6">
            <h1 className="text-4xl font-bold">{store.name}</h1>
            <p className="text-muted-foreground">{store.description}</p>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex items-start -mx-4 sm:-mx-6 lg:-mx-8">
          <aside className="hidden md:block w-60 xl:w-64 shrink-0 sticky top-16 self-start max-h-[calc(100vh-4rem)] overflow-y-auto p-3">
            <FilterSidebar storeSlug={slug} />
          </aside>
          <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
              <div className="flex items-center gap-2 w-full md:w-auto">
                <MobileFilterButton storeSlug={slug} />
                <StoreSearchInput />
              </div>
              <StoreSortSelect />
            </div>
            <div className="mb-6">
              <AppliedFilters categoryTree={categoryTree} />
            </div>
            <StoreProductGrid storeSlug={slug} />
          </main>
        </div>
      </div>
    </div>
  );
}
