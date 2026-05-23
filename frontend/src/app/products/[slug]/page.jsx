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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, FileText, ChevronRight } from "lucide-react";
import ReportModal from '@/components/shared/ReportModal';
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
const TechnicalDetailsGrid = ({ product }) => {
  const allApplicableAttributes = product?.subCategory?.applicableAttributes || [];
  const productAttributes = product?.attributes || {};

  if (allApplicableAttributes.length === 0) {
    return <p className="text-muted-foreground">No technical details available for this category.</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
      {allApplicableAttributes.map((attr) => (
        <div key={attr._id} className="flex justify-between border-b pb-2">
          <span className="text-muted-foreground">{attr.displayName}</span>
          <span className="font-medium text-foreground">
            {productAttributes[attr.name] ? String(productAttributes[attr.name]) : '—'}
          </span>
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">

          {/* ── Left: Media + description ── */}
          <div className="lg:col-span-2">
            <MediaGallery
              product={product}
              onImageClick={(imageIndex) => {
                setLightboxIndex(imageIndex);
                setOpenLightbox(true);
              }}
            />

            <div className="mt-12 space-y-10">
              <div>
                <div className="flex justify-between items-center border-b pb-2 mb-4">
                  <h2 className="text-2xl font-bold">Description</h2>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-amber-500 border-amber-500 hover:text-amber-400 hover:bg-amber-950 text-xs"
                    onClick={() => setIsReportModalOpen(true)}
                  >
                    Report Product
                  </Button>
                </div>
                <p className="text-muted-foreground leading-relaxed">{product.description}</p>
              </div>
              <div>
                <h2 className="text-2xl font-bold border-b pb-2 mb-4">Technical Details</h2>
                <div className="pt-4">
                  <TechnicalDetailsGrid product={product} />
                </div>
              </div>
            </div>
          </div>

          {/* ── Right: Purchase panel ── */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6">
              <div className="space-y-2">
                <h1 className="text-3xl lg:text-4xl font-bold">{product.name}</h1>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <span className="font-medium text-foreground">{product.stats?.rating || 0}</span>
                    <span>({product.stats?.reviews || 0} ratings)</span>
                  </div>
                </div>
              </div>

              <Card>
                <CardHeader><CardTitle>Purchase</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground text-lg">Price</span>
                    <span className="font-bold text-2xl">${(product.price / 100).toFixed(2)}</span>
                  </div>
                  <Button size="lg" className="w-full" onClick={() => addToCart(product)}>
                    Add to Cart
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Files Included</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {product.productFiles?.map(file => (
                    <div key={file.filePath} className="flex items-center gap-2 text-muted-foreground">
                      <FileText className="h-4 w-4" />
                      <span>{file.fileName}</span>
                      <span className="ml-auto text-xs uppercase font-mono">{file.fileName.split('.').pop()}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">License</CardTitle></CardHeader>
                <CardContent className="text-sm space-y-1">
                  <a
                    href={product.license?.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium underline hover:text-primary"
                  >
                    {product.license?.name}
                  </a>
                  <p className="text-muted-foreground text-xs">{product.license?.description}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">About The Creator</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <Avatar>
                      <AvatarImage src={product.store?.owner?.avatarUrl} />
                      <AvatarFallback>{product.store?.name?.substring(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{product.store?.name}</p>
                      <p className="text-sm text-muted-foreground">by {product.store?.owner?.name}</p>
                      <a href={`/store/${product.store?.slug}`} className="text-sm text-primary hover:underline mt-1 inline-block">
                        View Store
                      </a>
                    </div>
                  </div>
                </CardContent>
              </Card>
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
