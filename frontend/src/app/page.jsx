import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import ProductCarousel from '@/components/product/ProductCarousel';
import ProductGrid from '@/components/product/ProductGrid';
import FeatureShowcase from '@/components/home/FeatureShowcase';
import { assetUrl } from '@/lib/assetUrl';
import { Sparkles, ShieldCheck, Zap, ArrowRight, Star } from 'lucide-react';

export const metadata = {
  title: 'TechAeros — The Marketplace for Roblox Creators',
  description: 'Discover premium scripts, 3D models, audio, VFX, and animations crafted by talented Roblox creators.',
};

// ─── Data fetching ─────────────────────────────────────────────────────────────

async function fetchProducts() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/products?limit=12`, {
      next: { revalidate: 30 }, // safety net — on-demand revalidation fires first on any mutation
    });
    if (!res.ok) return { products: [] };
    return res.json();
  } catch { return { products: [] }; }
}

async function fetchCategories() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/categories`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    return res.json();
  } catch { return []; }
}

async function fetchStores() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/stores?limit=6`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : (data.stores ?? []);
  } catch { return []; }
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const [productsResponse, categoriesResponse, stores] = await Promise.all([
    fetchProducts(),
    fetchCategories(),
    fetchStores(),
  ]);

  const products = productsResponse.products ?? [];
  const allCategories = Array.isArray(categoriesResponse) ? categoriesResponse : [];

  // Only top-level categories — no subcategories in the pill strip
  const categories = allCategories.filter(cat => !cat.parent && !cat.parentId);

  const groupedProducts = {};
  allCategories.forEach(category => {
    const inCat = products.filter(p => p.category?.name === category.name);
    if (inCat.length > 0) groupedProducts[category.name] = inCat;
  });

  return (
    <>
      {/* ── Hero — dark branded ───────────────────────────────────────────── */}
      <section className="relative overflow-hidden" style={{ background: '#0F0E1A' }}>
        {/* Clean radial glows — same visual language as the feature section below */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(ellipse 90% 60% at 50% -5%, rgba(33,157,251,0.30) 0%, transparent 68%)' }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(ellipse 50% 40% at 80% 110%, rgba(139,92,246,0.10) 0%, transparent 70%)' }}
        />

        <div className="relative container mx-auto px-4 py-20 md:py-28 text-center">
          <div className="flex items-center justify-center gap-3 mb-8">
            <Image src="/TechAerosLogo.webp" alt="TechAeros logo" width={52} height={52} className="rounded-xl" />
            <span className="text-xl font-bold tracking-tight" style={{ color: 'rgba(255,255,255,0.88)' }}>TechAeros</span>
          </div>

          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold mb-6 tracking-wide uppercase"
            style={{ background: 'rgba(33,157,251,0.15)', border: '1px solid rgba(33,157,251,0.4)', color: '#7dd3fc' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Roblox Creator Marketplace
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold leading-tight tracking-tight mb-5 text-white">
            Premium Assets for
            <br />
            <span className="text-[#219dfb]">Roblox Developers</span>
          </h1>

          <p className="text-base sm:text-lg max-w-2xl mx-auto mb-10 leading-relaxed" style={{ color: 'rgba(255,255,255,0.52)' }}>
            Scripts, 3D models, audio, animations, and visual effects -
            crafted by talented creators. Build better games, faster.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" className="min-w-44 gap-2 text-base font-semibold" asChild>
              <Link href="/products">Browse Assets <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            {/* outline button — explicit transparent bg so it doesn't inherit the light page background */}
            <Button
              size="lg"
              variant="outline"
              className="min-w-44 text-base font-semibold text-white hover:text-white hover:bg-white/10"
              style={{ borderColor: 'rgba(255,255,255,0.25)', background: 'transparent' }}
              asChild
            >
              <Link href="/dashboard">Start Selling</Link>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 mt-12 text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>
            {[
              { icon: ShieldCheck, label: 'PayPal Protected' },
              { icon: Zap,         label: 'Instant Download' },
              { icon: Star,        label: 'Community Verified' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 text-[#219dfb]" />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── What TechAeros offers — store builder, marketplace, obfuscator ── */}
      <FeatureShowcase />

      {/* ── Category pills + product grid ─────────────────────────────────── */}
      <section className="bg-background">
        <div className="container mx-auto px-4 pt-10 pb-14">

          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8">
              <Link
                href="/products"
                className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground"
              >
                All
              </Link>
              {categories.map(cat => (
                <Link
                  key={cat.slug}
                  href={`/products?category=${cat.slug}`}
                  className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-medium bg-card border border-border text-foreground hover:border-primary/50 hover:text-primary transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">Latest drops</h2>
              <p className="text-sm text-muted-foreground mt-1">Fresh assets from our creators</p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/products" className="gap-1.5">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          <ProductGrid products={products} />
        </div>
      </section>

      {/* ── Top Creators ─────────────────────────────────────────────────── */}
      {stores.length > 0 && (
        <section className="bg-card border-y border-border">
          <div className="container mx-auto px-4 py-12">
            <div className="mb-8">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">Top creators</h2>
              <p className="text-sm text-muted-foreground mt-1">The people building TechAeros</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {stores.slice(0, 6).map(store => {
                const owner = store.owner;
                const avatarSrc = owner?.avatarUrl ? assetUrl(owner.avatarUrl) : null;
                const displayName = owner?.name || owner?.username || store.name;
                return (
                  <Link
                    key={store._id}
                    href={`/store/${store.slug}`}
                    className="group flex flex-col items-center text-center p-4 rounded-xl border border-border bg-background hover:border-primary/40 hover:shadow-md transition-all duration-200 shadow-sm gap-3"
                  >
                    <div className="relative w-16 h-16 rounded-full overflow-hidden bg-primary/10 shrink-0 ring-2 ring-transparent group-hover:ring-primary/30 transition-all">
                      {avatarSrc ? (
                        <Image src={avatarSrc} alt={displayName} fill className="object-cover" sizes="64px" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-xl font-extrabold text-primary/40">
                            {displayName?.[0]?.toUpperCase()}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 w-full">
                      <p className="text-sm font-semibold text-foreground truncate">{displayName}</p>
                      <p className="text-xs text-muted-foreground truncate">{store.name}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── Top Stores ───────────────────────────────────────────────────── */}
      {stores.length > 0 && (
        <section className="bg-background">
          <div className="container mx-auto px-4 py-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-foreground">Top stores</h2>
                <p className="text-sm text-muted-foreground mt-1">Browse assets by creator store</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {stores.slice(0, 6).map(store => {
                const bannerUrl = store.bannerUrl ? assetUrl(store.bannerUrl) : null;
                return (
                  <Link
                    key={store._id}
                    href={`/store/${store.slug}`}
                    className="group bg-card rounded-xl border border-border overflow-hidden hover:border-primary/40 hover:shadow-md transition-all duration-200 shadow-sm"
                  >
                    <div className="aspect-[3/1] bg-muted relative overflow-hidden">
                      {bannerUrl ? (
                        <Image
                          src={bannerUrl}
                          alt={store.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                          sizes="(max-width: 768px) 100vw, 33vw"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-primary/[0.06]">
                          <span className="text-4xl font-extrabold text-primary/20">
                            {store.name?.[0]?.toUpperCase()}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="font-semibold text-foreground truncate">{store.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">by {store.owner?.name || store.owner?.username}</p>
                      {store.productCount > 0 && (
                        <p className="text-xs font-medium text-primary mt-2">
                          {store.productCount} product{store.productCount !== 1 ? 's' : ''}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── Category carousels ────────────────────────────────────────────── */}
      {Object.keys(groupedProducts).length > 0 && (
        <section className="bg-card border-t border-border">
          <div className="container mx-auto px-4 py-12">
            {Object.entries(groupedProducts).map(([categoryName, categoryProducts]) => (
              <ProductCarousel key={categoryName} categoryName={categoryName} products={categoryProducts} />
            ))}
          </div>
        </section>
      )}

      {/* ── Seller CTA — mirrors the hero ────────────────────────────────── */}
      <section className="relative overflow-hidden" style={{ background: '#0F0E1A' }}>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(ellipse 80% 60% at 50% 110%, rgba(33,157,251,0.22) 0%, transparent 65%)' }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.38]"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(33,157,251,0.5) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative container mx-auto px-4 py-20 text-center">
          <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4">
            Ready to sell your assets?
          </h2>
          <p className="max-w-lg mx-auto mb-8 text-base leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>
            Join TechAeros as a creator. Set your own prices, keep the majority of every sale,
            and reach thousands of Roblox developers.
          </p>
          <Button size="lg" className="min-w-44 gap-2 font-semibold" asChild>
            <Link href="/dashboard">Create Your Store <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </>
  );
}
