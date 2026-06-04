import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { assetUrl } from '@/lib/assetUrl';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Globe, Twitter, Instagram, Youtube,
  Store, Package, Calendar, Star,
  ExternalLink, CheckCircle2
} from 'lucide-react';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const formatPrice = (cents) => cents === 0 ? 'Free' : `$${(cents / 100).toFixed(2)}`;
const formatJoined = (date) => new Date(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

const SOCIAL_CONFIG = {
  twitter:    { icon: <Twitter className="h-4 w-4" />,    label: 'Twitter' },
  instagram:  { icon: <Instagram className="h-4 w-4" />,  label: 'Instagram' },
  youtube:    { icon: <Youtube className="h-4 w-4" />,    label: 'YouTube' },
  artstation: { icon: <Globe className="h-4 w-4" />,      label: 'ArtStation' },
  behance:    { icon: <Globe className="h-4 w-4" />,      label: 'Behance' },
  roblox:     { icon: <Globe className="h-4 w-4" />,      label: 'Roblox' },
  website:    { icon: <Globe className="h-4 w-4" />,      label: 'Website' },
};

// ─── SEO metadata ─────────────────────────────────────────────────────────────

export async function generateMetadata({ params }) {
  const { username } = await params;
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/profile/${username}`, { cache: 'no-store' });
    if (!res.ok) return {};
    const profile = await res.json();
    return {
      title: `${profile.name} (@${profile.username}) — TechAeros`,
      description: profile.bio || `View ${profile.name}'s store and products on TechAeros.`,
    };
  } catch {
    return {};
  }
}

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getProfile(username) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/profile/${username}`,
      { cache: 'no-store' }
    );
    if (res.status === 404) return null;
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getStoreProducts(storeSlug) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_BASE_URL}/products?store=${storeSlug}&limit=4`,
      { cache: 'no-store' }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.products || [];
  } catch {
    return [];
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ProductCard({ product }) {
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="rounded-xl overflow-hidden border border-border bg-card hover:border-cyan-500/50 transition-all duration-200 hover:shadow-lg hover:shadow-cyan-500/5">
        <div className="relative aspect-square bg-muted overflow-hidden">
          {product.thumbnailUrl ? (
            <Image
              src={assetUrl(product.thumbnailUrl)}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-700 to-slate-800">
              <Package className="h-10 w-10 text-slate-500" />
            </div>
          )}
        </div>
        <div className="p-3">
          <p className="text-sm font-medium truncate text-foreground group-hover:text-cyan-400 transition-colors">
            {product.name}
          </p>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-sm font-bold text-cyan-500">{formatPrice(product.price)}</span>
            {product.stats?.rating > 0 && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {product.stats.rating.toFixed(1)}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

function StoreCard({ store }) {
  return (
    <div className="rounded-xl overflow-hidden border border-border bg-card hover:border-cyan-500/30 transition-all duration-200 hover:shadow-lg group">
      <div className="h-28 relative bg-gradient-to-br from-slate-700 via-slate-800 to-cyan-900/40">
        {store.bannerUrl && (
          <Image
            src={assetUrl(store.bannerUrl)}
            alt={`${store.name} banner`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      </div>
      <div className="px-4 -mt-6 relative z-10">
        <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-card bg-muted shadow-lg">
          {store.avatarUrl ? (
            <Image src={assetUrl(store.avatarUrl)} alt={store.name} width={48} height={48} className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cyan-700 to-slate-700">
              <Store className="h-5 w-5 text-white" />
            </div>
          )}
        </div>
      </div>
      <div className="pt-2 pb-4 px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-semibold text-foreground truncate group-hover:text-cyan-400 transition-colors">
              {store.name}
            </h3>
            {store.description && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{store.description}</p>
            )}
          </div>
        </div>
        <Link href={`/store/${store.slug}`} className="mt-3 block">
          <Button size="sm" variant="outline" className="w-full text-xs gap-1.5 hover:border-cyan-500 hover:text-cyan-400">
            <ExternalLink className="h-3 w-3" />
            Visit Store
          </Button>
        </Link>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function PublicProfilePage({ params }) {
  const { username } = await params;

  const profile = await getProfile(username);
  if (!profile) return notFound();

  // Fetch products for all stores in parallel (up to 4 per store, deduplicated, max 8 total)
  const allStores = profile.stores || [];
  const productArrays = await Promise.all(allStores.map(s => getStoreProducts(s.slug)));
  const seen = new Set();
  const products = productArrays.flat().filter(p => {
    if (seen.has(p._id)) return false;
    seen.add(p._id);
    return true;
  }).slice(0, 8);

  const socialEntries = profile.socialLinks
    ? Object.entries(profile.socialLinks).filter(([, url]) => url)
    : [];

  return (
    <div className="min-h-screen bg-background">

      {/* ── Hero Banner ── */}
      <div className="relative h-52 bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950 overflow-hidden">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'linear-gradient(rgba(6,182,212,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.3) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl -translate-y-1/2" />
      </div>

      {/* ── Profile Content ── */}
      <div className="max-w-5xl mx-auto px-4">

        {/* Avatar — overlaps banner */}
        <div className="relative -mt-16 mb-4">
          <Avatar className="w-28 h-28 border-4 border-background shadow-xl text-3xl">
            <AvatarImage src={profile.avatarUrl} alt={profile.name} />
            <AvatarFallback className="bg-gradient-to-br from-cyan-700 to-slate-700 text-white text-3xl font-bold">
              {profile.name?.charAt(0)?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold text-foreground">{profile.name}</h1>
              {profile.roblox?.isVerified && (
                <Badge variant="outline" className="text-xs border-cyan-500/40 text-cyan-400 gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Roblox Verified
                </Badge>
              )}
            </div>
            <p className={`text-muted-foreground ${profile.roblox?.isVerified ? 'mb-1' : 'mb-3'}`}>
              @{profile.username}
            </p>

            {/* Roblox badge */}
            {profile.roblox?.isVerified && profile.roblox.username && (
              <div className="flex items-center gap-2 mb-3">
                {profile.roblox.avatarUrl && (
                  <Image
                    src={profile.roblox.avatarUrl}
                    alt="Roblox avatar"
                    width={40}
                    height={40}
                    className="rounded object-cover"
                  />
                )}
                <a
                  href={`https://www.roblox.com/users/profile?username=${profile.roblox.username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-cyan-400 hover:underline flex items-center gap-1"
                >
                  @{profile.roblox.username} on Roblox
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            {profile.bio && (
              <p className="text-sm text-foreground/80 max-w-xl leading-relaxed mb-4">{profile.bio}</p>
            )}

            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {socialEntries.map(([platform, url]) => {
                  const config = SOCIAL_CONFIG[platform];
                  return (
                    <a key={platform} href={url} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm" className="gap-1.5 text-xs hover:border-cyan-500 hover:text-cyan-400 transition-colors">
                        {config?.icon || <Globe className="h-3.5 w-3.5" />}
                        {config?.label || platform}
                      </Button>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {profile.createdAt && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0 pt-1">
              <Calendar className="h-3.5 w-3.5" />
              Member since {formatJoined(profile.createdAt)}
            </div>
          )}
        </div>

        {/* ── Stats Row ── */}
        <div className="grid grid-cols-3 gap-3 mb-10">
          {[
            { icon: <Store className="h-5 w-5 text-cyan-500" />,   value: allStores.length,  label: allStores.length === 1 ? 'Store' : 'Stores' },
            { icon: <Package className="h-5 w-5 text-violet-400" />, value: products.length, label: products.length === 1 ? 'Published Product' : 'Published Products' },
            { icon: <Calendar className="h-5 w-5 text-amber-400" />, value: profile.createdAt ? new Date(profile.createdAt).getFullYear() : '—', label: 'Joined' },
          ].map((stat, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-4 text-center">
              <div className="flex justify-center mb-2">{stat.icon}</div>
              <div className="text-2xl font-bold text-foreground">{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* ── Stores ── */}
        {allStores.length > 0 && (
          <section className="mb-10">
            <div className="flex items-center gap-2 mb-4">
              <Store className="h-4 w-4 text-cyan-500" />
              <h2 className="text-lg font-semibold text-foreground">Stores</h2>
              <span className="text-sm text-muted-foreground">({allStores.length})</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {allStores.map(store => <StoreCard key={store._id} store={store} />)}
            </div>
          </section>
        )}

        {/* ── Latest Products ── */}
        {products.length > 0 && (
          <section className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-violet-400" />
                <h2 className="text-lg font-semibold text-foreground">Latest Products</h2>
              </div>
              {allStores.length > 0 && (
                <Link href={`/store/${allStores[0].slug}`}>
                  <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-cyan-400 gap-1">
                    Browse all <ExternalLink className="h-3 w-3" />
                  </Button>
                </Link>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {products.map(product => <ProductCard key={product._id} product={product} />)}
            </div>
          </section>
        )}

        {allStores.length === 0 && products.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">Nothing here yet</p>
            <p className="text-sm mt-1">This creator hasn&apos;t published any stores or products.</p>
          </div>
        )}

        <div className="h-12" />
      </div>
    </div>
  );
}
