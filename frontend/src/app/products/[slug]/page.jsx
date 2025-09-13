'use client';

import { useState, useEffect, useRef } from 'react';
import { notFound, useParams } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import api from '@/lib/api';
import { getVisitorId } from '@/lib/visitorId';

// Component Imports
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart, Share2, Star, FileText } from "lucide-react";
import ReportModal from '@/components/shared/ReportModal';
import ProductPageSkeleton from '@/components/skeletons/ProductPageSkeleton';

// This is a server-side compatible data fetching function
async function getProduct(slug) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/products/${slug}`, {
      next: { revalidate: 3600 }
    });
    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    console.error("Failed to fetch product:", error);
    return null;
  }
}

// --- CORRECTED COMPONENT ---
const TechnicalDetailsGrid = ({ product }) => {
  // Get all possible attributes for this product's category
  const allApplicableAttributes = product?.subCategory?.applicableAttributes || [];
  // Get the attributes that are actually saved on the product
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
            {/* Look up the value from the product's attributes map, or show '—' if not found */}
            {productAttributes[attr.name] ? String(productAttributes[attr.name]) : '—'}
          </span>
        </div>
      ))}
    </div>
  );
};
// --- END CORRECTED COMPONENT ---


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
          api.post(`/products/${productData._id}/view`, { 
              storeId: productData.store?._id,
              visitorId: visitorId 
            })
            .catch(err => console.error("Failed to log view on client:", err));
          viewLoggedRef.current = true;
        }
      } else {
        notFound();
      }
      setLoading(false);
    };

    loadProduct();
  }, [slug]);

  if (loading || !product) {
    return <ProductPageSkeleton />;
  }

  const lightboxSlides = product.images?.map(img => ({
    src: `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${img}`
  }));

  const licenseInfo = {
    'Standard': 'For use in personal or commercial projects, not for resale.',
    'Extended': 'Includes rights for resale and merchandising.'
  };

  return (
    <>
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
          
          <div className="lg:col-span-2">
            <Carousel className="w-full rounded-lg overflow-hidden border">
              <CarouselContent>
                {product.images && product.images.map((imgPath, index) => (
                  <CarouselItem key={index}>
                    <button 
                      type="button" 
                      className="w-full h-full"
                      onClick={() => {
                        setLightboxIndex(index);
                        setOpenLightbox(true);
                      }}
                    >
                      <div className="aspect-[16/9] bg-muted flex items-center justify-center">
                        <img 
                          src={`${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${imgPath}`} 
                          alt={`${product.name} image ${index + 1}`} 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                    </button>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="left-4" />
              <CarouselNext className="right-4" />
            </Carousel>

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
                <CardHeader>
                  <CardTitle>Purchase</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                   <div className="flex justify-between items-center">
                      <span className="text-muted-foreground text-lg">Price</span>
                      <span className="font-bold text-2xl">${(product.price / 100).toFixed(2)}</span>
                    </div>
                  <Button size="lg" className="w-full" onClick={() => addToCart(product)}>Add to Cart</Button>
                </CardContent>
              </Card>
              
              <Card>
                  <CardHeader>
                      <CardTitle className="text-base">Files Included</CardTitle>
                  </CardHeader>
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
                <CardHeader>
                  <CardTitle className="text-base">License</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-1">
                  {/* Use the populated license object */}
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
                 <CardHeader>
                    <CardTitle className="text-base">About The Creator</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <Avatar>
                      <AvatarImage src={product.store?.owner?.avatarUrl} />
                      <AvatarFallback>{product.store?.name?.substring(0,2)}</AvatarFallback>
                    </Avatar>
                  
                    <div>
                      <p className="font-semibold">{product.store?.name}</p>
                      <p className="text-sm text-muted-foreground">by {product.store?.owner?.name}</p>
                      <a href={`/store/${product.store?.slug}`} className="text-sm text-primary hover:underline mt-1 inline-block">View Store</a>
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