import { notFound } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Search } from 'lucide-react';

// Data fetching function that runs on the server
async function getStore(slug) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/stores/${slug}`, {
      cache: 'no-store' // Use no-store for development
    });
    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    console.error("Failed to fetch store:", error);
    return null;
  }
}

export default async function StorePage({ params }) {
  const store = await getStore(params.slug);

  if (!store) {
    notFound();
  }

  // Construct the full, absolute URLs for the images
  const bannerUrl = `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${store.bannerUrl}`;
  const avatarUrl = `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${store.avatarUrl}`;

  return (
    <div className="w-full">
      {/* --- Full-Width Banner --- */}
      <div className="w-full h-52 md:h-64 bg-muted">
        {store.bannerUrl && (
          <img src={bannerUrl} alt={`${store.name} banner`} className="h-full w-full object-cover" />
        )}
      </div>

      {/* --- Main Content Container --- */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* --- Branding Section --- */}
        <div className="flex flex-col md:flex-row items-start md:items-end -mt-16">
          <Avatar className="h-32 w-32 border-4 border-background bg-background shrink-0">
            {store.avatarUrl && <AvatarImage src={avatarUrl} />}
            <AvatarFallback>{store.name.substring(0,2)}</AvatarFallback>
          </Avatar>
          <div className="mt-4 md:mt-0 md:ml-6">
            <h1 className="text-4xl font-bold">{store.name}</h1>
            <p className="text-muted-foreground">{store.description}</p>
          </div>
        </div>

        <Separator className="my-8" />

        {/* --- In-Store Search & Product Grid --- */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
          <div className="relative w-full md:w-1/2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input placeholder="Search within this store..." className="pl-10" />
          </div>
          <Select>
            <SelectTrigger className="w-full md:w-[180px]"><SelectValue placeholder="Sort by" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          <aside className="hidden md:block md:col-span-1 border-r pr-6">
            <div className="sticky top-24"><h3 className="text-lg font-semibold mb-4">Filters</h3></div>
          </aside>
          <main className="md:col-span-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
              <p>Products from "{store.name}" will be displayed here.</p>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}