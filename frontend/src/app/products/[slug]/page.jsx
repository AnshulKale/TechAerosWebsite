'use client';

import { useState, useEffect, useRef } from 'react';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import api from '@/lib/api';
import { getVisitorId } from '@/lib/visitorId';

// Component Imports
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, FileText, ChevronRight, Eye, ShoppingBag, Zap } from "lucide-react";
import { useRouter } from 'next/navigation';
import ReportModal from '@/components/shared/ReportModal';
import ReviewSection from '@/components/product/ReviewSection';
import ProductPageSkeleton from '@/components/skeletons/ProductPageSkeleton';
import { assetUrl } from '@/lib/assetUrl';

// --- Helpers ---
const getYouTubeId = (url) => {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([\w-]{11})/);
  return match ? match[1] : null;
};

// --- Media Gallery ---
// Videos (YouTube) always come first, then images.
// Clicking an image opens the lightbox. Clicking a video plays inline.
const MediaGallery = ({ product, onImageClick }) => {
  const videoItems = (product.youtubeUrls || [])
    .map(url => ({ type: 'youtube', url, ytId: getYouTubeId(url) }))
    .filter(v => v.ytId); // skip malformed URLs

  const imageItems = (product.images || []).map((img, i) => ({
    type: 'image',
    url: assetUrl(img),
    imageIndex: i,
  }));

  const mediaItems = [...videoItems, ...imageItems];
  const [activeIndex, setActiveIndex] = useState(0);

  if (mediaItems.length === 0) return null;

  const active = mediaItems[activeIndex];

  return (
    <div className="space-y-3">
      {/* ── Main display ── */}
      <div className="w-full aspect-video rounded-xl overflow-hidden bg-muted border">
        {active.type === 'youtube' ? (
          <iframe
            key={active.url}
            src={`https://www.youtube.com/embed/${active.ytId}`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="Product video"
          />
        ) : (
          <button
            type="button"
            className="w-full h-full block"
            onClick={() => onImageClick(active.imageIndex)}
            aria-label="Open image fullscreen"
          >
            <img
              src={active.url}
              alt={`${product.name} preview`}
              className="w-full h-full object-cover"
            />
          </button>
        )}
      </div>

      {/* ── Thumbnail strip ── */}
      {mediaItems.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {mediaItems.map((item, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActiveIndex(i)}
              className={`relative flex-shrink-0 w-[88px] aspect-video rounded-md overflow-hidden border-2 transition-all duration-150 ${
                activeIndex === i
                  ? 'border-primary ring-1 ring-primary ring-offset-1'
                  : 'border-border opacity-70 hover:opacity-100 hover:border-muted-foreground'
              }`}
            >
              {item.type === 'youtube' ? (
                <>
                  <img
                    src={`https://img.youtube.com/vi/${item.ytId}/mqdefault.jpg`}
                    alt="Video thumbnail"
                    className="w-full h-full object-cover"
                  />
                  {/* Play icon overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <div className="w-6 h-6 rounded-full bg-white/90 flex items-center justify-center shadow">
                      <svg className="w-3 h-3 text-black ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                </>
              ) : (
                <img
                  src={item.url}
                  alt={`Thumbnail ${i + 1}`}
                  className="w-full h-full object-cover"
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// --- Technical Details ---
// Renders the raw stored value for a single attribute based on its type.
function AttributeValue({ attr, value }) {
  // Boolean fields: stored as true/false (or string "true"/"false" from Map serialization)
  if (attr.type === 'Boolean') {
    const isTrue = value === true || value === 'true';
    const isSet  = value !== undefined && value !== null && value !== '';
    if (!isSet) return <span className="text-muted-foreground/50 text-sm">—</span>;
    return isTrue
      ? <span className="text-green-500 text-sm font-medium">Yes</span>
      : <span className="text-muted-foreground/60 text-sm font-medium">No</span>;
  }
  // Everything else: just show the value, or a dash if empty
  const display = value !== undefined && value !== null && value !== '' ? String(value) : null;
  if (!display) return <span className="text-muted-foreground/50 text-sm">—</span>;
  return <span className="text-sm font-medium text-foreground">{display}</span>;
}

const TechnicalDetailsList = ({ product }) => {
  const allApplicableAttributes = product?.subCategory?.applicableAttributes || [];
  const productAttributes = product?.attributes || {};

  if (allApplicableAttributes.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        No technical details available for this category.
      </p>
    );
  }

  return (
    <div className="divide-y divide-border">
      {allApplicableAttributes.map((attr) => (
        <div key={attr._id} className="flex items-center justify-between py-3 gap-4">
          <span className="text-sm text-muted-foreground">{attr.displayName}</span>
          <AttributeValue attr={attr} value={productAttributes[attr.name]} />
        </div>
      ))}
    </div>
  );
};

// --- Fetch ---
async function getProduct(slug) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${slug}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    console.error('Failed to fetch product:', error);
    return null;
  }
}

// --- Page ---
export default function ProductPage() {
  const params = useParams();
  const { slug } = params;

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openLightbox, setOpenLightbox] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const { addToCart } = useCart();
  const router = useRouter();
  const viewLoggedRef = useRef(false);

  useEffect(() => {
    const loadProduct = async () => {
      if (!slug) return;
      setLoading(true);
      const productData = await getProduct(slug);
      if (productData) {
        setProduct(productData);
        if (!viewLoggedRef.current) {
          const visitorId = getVisitorId();
          api
            .post(`products/${productData._id}/view`, {
              storeId: productData.store?._id,
              visitorId,
            })
            .catch(err => console.error('Failed to log view on client:', err));
          viewLoggedRef.current = true;
        }
      } else {
        notFound();
      }
      setLoading(false);
    };
    loadProduct();
  }, [slug]);

  if (loading || !product) return <ProductPageSkeleton />;

  // Lightbox only handles images (not YouTube)
  const lightboxSlides = (product.images || []).map(img => ({
    src: assetUrl(img),
  }));

  return (
    <>
      <div className="container mx-auto px-4 py-8">

        {/* ── Breadcrumb ── */}
        <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-6 flex-wrap">
          <Link href="/products" className="hover:text-foreground transition-colors">All Products</Link>
          {product.category && (
            <>
              <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
              <Link
                href={`/products?category=${product.category.slug}`}
                className="hover:text-foreground transition-colors"
              >
                {product.category.name}
              </Link>
            </>
          )}
          {product.subCategory && (
            <>
              <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
              <Link
                href={`/products?category=${product.subCategory.slug}`}
                className="hover:text-foreground transition-colors"
              >
                {product.subCategory.name}
              </Link>
            </>
          )}
          <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="text-foreground font-medium truncate max-w-[200px]">{product.name}</span>
        </nav>

        {/*
          Grid layout strategy:
          - Mobile (1 col): HTML order = Gallery → Purchase panel → Tabs+Reviews
          - Desktop (3 col): Gallery (col 1-2, row 1) | Purchase (col 3, rows 1-2) | Tabs+Reviews (col 1-2, row 2)
          We achieve this by placing the purchase div second in the HTML (so it flows
          after gallery on mobile) and using explicit lg:row/col placement on desktop.
        */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">

          {/* ── Gallery — row 1, cols 1-2 on desktop; first on mobile ── */}
          <div className="lg:col-span-2 lg:col-start-1 lg:row-start-1">
            <MediaGallery
              product={product}
              onImageClick={(imageIndex) => {
                setLightboxIndex(imageIndex);
                setOpenLightbox(true);
              }}
            />
          </div>

          {/* ── Purchase panel — right col, spans both rows on desktop; second on mobile ── */}
          <div className="lg:col-start-3 lg:row-start-1 lg:row-span-2">
            <div className="lg:sticky lg:top-24 space-y-4">

              {/* Product title + stats */}
              <div className="space-y-2">
                <h1 className="text-2xl lg:text-4xl font-bold">{product.name}</h1>
                <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                  {product.stats?.reviews > 0 ? (
                    <div className="flex items-center gap-1">
                      {[1,2,3,4,5].map(i => (
                        <Star key={i} className={`w-4 h-4 ${i <= Math.round(product.stats.rating) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`} />
                      ))}
                      <span className="font-medium text-foreground ml-1">{product.stats.rating.toFixed(1)}</span>
                      <span>({product.stats.reviews} reviews)</span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-sm">No reviews yet</span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                  <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{product.stats?.viewCount || 0} views</span>
                  <span className="flex items-center gap-1"><ShoppingBag className="w-3.5 h-3.5" />{product.stats?.sales || 0} sales</span>
                </div>
              </div>

              {/* Purchase card */}
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-muted-foreground text-sm">Price</span>
                    <span className="font-bold text-2xl lg:text-3xl">
                      {product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button size="lg" className="flex-1 gap-2" variant="default" onClick={() => { addToCart(product); router.push('/cart'); }}>
                      <Zap className="w-4 h-4" />Buy Now
                    </Button>
                    <Button size="lg" className="flex-1" variant="outline" onClick={() => addToCart(product)}>
                      Add to Cart
                    </Button>
                  </div>
                  {product.productFiles?.length > 0 && (
                    <div className="border-t pt-3 space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Files Included</p>
                      {product.productFiles.map(file => (
                        <div key={file.filePath} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <FileText className="h-3.5 w-3.5 flex-shrink-0" />
                          <span className="truncate">{file.fileName}</span>
                          <span className="ml-auto text-xs uppercase font-mono bg-muted px-1.5 py-0.5 rounded">{file.fileName.split('.').pop()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {product.license?.tier && (
                    <div className="border-t pt-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">License</p>
                      {product.license.tier === 'custom' ? (
                        <>
                          <p className="text-sm font-medium">Custom License</p>
                          {product.license.customText ? (
                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-4 whitespace-pre-wrap">
                              {product.license.customText}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        <>
                          <a href="/license" target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:text-primary hover:underline">
                            {{
                              standard:   'Standard License',
                              commercial: 'Commercial License',
                              developer:  'Developer License',
                            }[product.license.tier] ?? 'Standard License'}
                          </a>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            <a href="/license" target="_blank" rel="noopener noreferrer" className="hover:underline">
                              View full license terms →
                            </a>
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* About the Creator */}
              <Card>
                <CardContent className="pt-6">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">About The Creator</p>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={product.store?.owner?.avatarUrl} />
                      <AvatarFallback className="text-base">{product.store?.name?.substring(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{product.store?.name}</p>
                      <p className="text-sm text-muted-foreground truncate">by {product.store?.owner?.name}</p>
                      <Link href={`/store/${product.store?.slug}`} className="text-sm text-primary hover:underline mt-0.5 inline-block">
                        View Store →
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>

            </div>
          </div>

          {/* ── Tabs + Reviews — row 2, cols 1-2 on desktop; third on mobile ── */}
          <div className="lg:col-span-2 lg:col-start-1 lg:row-start-2">
            <div className="space-y-10">

              {/* Tabs: Description / Technical Details / Files */}
              <Tabs defaultValue="description">
                <div className="flex items-center justify-between mb-1">
                  <TabsList className="h-auto p-0 bg-transparent border-b rounded-none w-full justify-start gap-0">
                    <TabsTrigger value="description" className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 pb-2 pt-1 text-sm font-medium">
                      Description
                    </TabsTrigger>
                    <TabsTrigger value="details" className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 pb-2 pt-1 text-sm font-medium">
                      Technical Details
                    </TabsTrigger>
                    <TabsTrigger value="files" className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 pb-2 pt-1 text-sm font-medium">
                      Files
                    </TabsTrigger>
                  </TabsList>
                  <Button variant="ghost" size="sm" className="text-amber-500 hover:text-amber-400 hover:bg-amber-950/20 text-xs flex-shrink-0" onClick={() => setIsReportModalOpen(true)}>
                    Report
                  </Button>
                </div>
                <TabsContent value="description" className="mt-6">
                  <div className="prose-content text-muted-foreground text-sm" dangerouslySetInnerHTML={{ __html: product.description }} />
                </TabsContent>
                <TabsContent value="details" className="mt-4">
                  <TechnicalDetailsList product={product} />
                </TabsContent>
                <TabsContent value="files" className="mt-4">
                  {product.productFiles?.length > 0 ? (
                    <div className="divide-y divide-border">
                      {product.productFiles.map(file => (
                        <div key={file.filePath} className="flex items-center gap-3 py-3">
                          <FileText className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                          <span className="text-sm flex-1 truncate">{file.fileName}</span>
                          <span className="text-xs font-mono uppercase bg-muted px-2 py-0.5 rounded text-muted-foreground">{file.fileName.split('.').pop()}</span>
                          {file.version && file.version !== '1.0' && <span className="text-xs text-muted-foreground">v{file.version}</span>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground py-4">No files listed for this product.</p>
                  )}
                </TabsContent>
              </Tabs>

              {/* Reviews — always below tabs */}
              <ReviewSection productId={product._id} />

            </div>
          </div>

        </div>
      </div>

      <ReportModal
        isOpen={isReportModalOpen}
        onOpenChange={setIsReportModalOpen}
        product={product}
      />

      <Lightbox
        open={openLightbox}
        close={() => setOpenLightbox(false)}
        slides={lightboxSlides}
        index={lightboxIndex}
      />
    </>
  );
}
