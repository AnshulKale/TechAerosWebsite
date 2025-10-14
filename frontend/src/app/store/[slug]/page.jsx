import { notFound } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

// Import all the necessary reusable components with correct paths
import FilterSidebar from '@/components/search/FilterSidebar';
import AppliedFilters from '@/components/search/AppliedFilters';
import StoreProductGrid from '@/components/store/StoreProductGrid';
import StoreSortSelect from '@/components/store/StoreSortSelect';
import StoreSearchInput from '@/components/store/StoreSearchInput';

// Data fetching function that runs on the server for the store details
async function getStore(slug) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/stores/${slug}`, {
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
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories/tree`, {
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
  const bannerUrl = store.bannerUrl ? `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${store.bannerUrl}` : '';
  const avatarUrl = store.avatarUrl ? `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${store.avatarUrl}` : '';

  return (
    <div className="w-full">
      {/* --- Full-Width Banner --- */}
      <div className="w-full h-52 md:h-64 bg-muted">
        {bannerUrl && (
          <img src={bannerUrl} alt={`${store.name} banner`} className="h-full w-full object-cover" />
        )}
      </div>

      {/* --- Main Content Container --- */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* --- Branding Section --- */}
        <div className="flex flex-col md:flex-row items-start md:items-end -mt-16">
          <Avatar className="h-32 w-32 border-4 border-background bg-background shrink-0">
            {avatarUrl && <AvatarImage src={avatarUrl} />}
            <AvatarFallback>{store.name.substring(0,2)}</AvatarFallback>
          </Avatar>
          <div className="mt-4 md:mt-0 md:ml-6">
            <h1 className="text-4xl font-bold">{store.name}</h1>
            <p className="text-muted-foreground">{store.description}</p>
          </div>
        </div>

        <Separator className="my-8" />

        {/* --- Main layout grid: Sidebar on the left, content on the right --- */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          
          {/* --- SIDEBAR (Filters) --- */}
          <aside className="hidden md:block md:col-span-1">
            <FilterSidebar storeSlug={resolvedParams.slug} />
          </aside>

          {/* --- MAIN CONTENT (Search, Sort, Filters, Products) --- */}
          <main className="md:col-span-4">
            {/* --- Search and Sort Controls --- */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
              <StoreSearchInput />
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