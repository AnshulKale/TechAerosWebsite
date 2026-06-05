import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

// Import all the necessary reusable components with correct paths
import FilterSidebar from '@/components/search/FilterSidebar';
import AppliedFilters from '@/components/search/AppliedFilters';
import StoreProductGrid from '@/components/store/StoreProductGrid';
import StoreSortSelect from '@/components/store/StoreSortSelect';
import StoreSearchInput from '@/components/store/StoreSearchInput';
import MobileFilterButton from '@/components/store/MobileFilterButton';
import { assetUrl } from '@/lib/assetUrl';

// Data fetching function that runs on the server for the store details
async function getStore(slug) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/stores/${slug}`, {
      cache: 'no-store'
    });
    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    console.error("Failed to fetch store:", error);
    return null;
  }
}

// Data fetching function for the category tree, needed by AppliedFilters
async function getCategoryTree() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/categories/tree`, {
      cache: 'no-store'
    });
    if (!res.ok) return [];
    return res.json();
  } catch (error) {
    console.error("Failed to fetch category tree:", error);
    return [];
  }
}

// This is the main Server Component for the page
export default async function StorePage({ params }) {
  // --- AWAIT PARAMS FIRST ---
  // In Next.js 15+, params is a Promise that must be awaited
  const resolvedParams = await params;
  
  // Guard clause checks if slug exists after awaiting params
  if (!resolvedParams || !resolvedParams.slug) {
    // If there's no slug, we can't show a store, so we show the 404 page.
    return notFound();
  }

  // Now use the resolved slug for data fetching
  const [store, categoryTree] = await Promise.all([
    getStore(resolvedParams.slug),
    getCategoryTree()
  ]);

  if (!store) {
    notFound();
  }

  // Construct image URLs safely
  const bannerUrl = assetUrl(store.bannerUrl) || '';
  const avatarUrl = assetUrl(store.avatarUrl) || '';

  return (
    <div className="w-full">
      {/* --- Full-Width Banner --- */}
      <div className="relative w-full h-54 md:h-60 bg-muted">
        {bannerUrl && (
          <Image src={bannerUrl} alt={`${store.name} banner`} fill className="object-cover" />
        )}
      </div>

      {/* --- Main Content Container --- */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">  
        
        {/* --- Branding Section --- */}
        <div className="flex flex-col items-center text-center md:flex-row md:items-end md:text-left -mt-16">
          <Avatar className="h-32 w-32 border-4 border-background ring-2 ring-muted-foreground/20 shadow-lg bg-muted shrink-0 relative z-10">
            {avatarUrl && <AvatarImage src={avatarUrl} />}
            <AvatarFallback className="text-2xl font-semibold">{store.name.substring(0,2)}</AvatarFallback>
          </Avatar>
          <div className="mt-4 md:mt-0 md:ml-6">
            <h1 className="text-4xl font-bold">{store.name}</h1>
            <p className="text-muted-foreground">{store.description}</p>
          </div>
        </div>

        <Separator className="my-8" />

        {/* --- Main layout: sidebar hugs left, content fills right --- */}
        <div className="flex items-start -mx-4 sm:-mx-6 lg:-mx-8">

          {/* --- SIDEBAR (Filters) --- */}
          <aside className="hidden md:block w-60 xl:w-64 shrink-0 sticky top-16 self-start max-h-[calc(100vh-4rem)] overflow-y-auto p-3">
            <FilterSidebar storeSlug={resolvedParams.slug} />
          </aside>

          {/* --- MAIN CONTENT (Search, Sort, Filters, Products) --- */}
          <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8">
            {/* --- Search and Sort Controls --- */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
              <div className="flex items-center gap-2 w-full md:w-auto">
                <MobileFilterButton storeSlug={resolvedParams.slug} />
                <StoreSearchInput />
              </div>
              <StoreSortSelect />
            </div>
            
            {/* --- Applied Filters Badges --- */}
            <div className="mb-6">
              <AppliedFilters categoryTree={categoryTree} />
            </div>

            {/* --- Dynamic Product Grid --- */}
            <StoreProductGrid storeSlug={resolvedParams.slug} />

          </main>
        </div>
      </div>
    </div>
  );
}
