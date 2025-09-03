'use client';

import { useState, useEffect, useRef } from 'react';
import { notFound, useParams } from 'next/navigation';
import api from '@/lib/api';
import ProductPageSkeleton from '@/components/skeletons/ProductPageSkeleton';
import { getVisitorId } from '@/lib/visitorId'; // 1. Import the visitorId utility

// Component Imports
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart, Share2, Star } from "lucide-react";
import ReportModal from '@/components/ReportModal'; // Import the new modal component
import { useToast } from "@/hooks/use-toast"; // This is the correct path


// This is a server-side compatible data fetching function
async function getProduct(slug) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/products/${slug}`, {
      // Using cache revalidation for better performance
      next: { revalidate: 3600 } // Revalidate every hour
    });
    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    console.error("Failed to fetch product:", error);
    return null;
  }
}

export default function ProductPage() {
  const params = useParams();
  const { slug } = params;
  
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openLightbox, setOpenLightbox] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false); // State for the report modal

  // useRef to prevent logging the same view multiple times if the component re-renders
  const viewLoggedRef = useRef(false);

  useEffect(() => {
    const loadProduct = async () => {
      if (!slug) return;
      
      setLoading(true);
      const productData = await getProduct(slug);
      
      if (productData) {
        setProduct(productData);

        // --- THIS IS THE FIX ---
        // Log the view event only once per page load
        if (!viewLoggedRef.current) {
          const visitorId = getVisitorId(); // 2. Get the unique visitor ID
          
          // 3. Send the 'view' event with the visitorId to the backend
          api.post(`/products/${productData._id}/view`, { 
              storeId: productData.store?._id,
              visitorId: visitorId 
            })
            .catch(err => console.error("Failed to log view on client:", err));
          
          viewLoggedRef.current = true; // Mark view as logged for this session
        }
      } else {
        notFound();
      }
      
      setLoading(false);
    };

    if (slug) {
        loadProduct();
    }
  }, [slug]);

  if (loading || !product) {
    // A simple skeleton loader can be placed here
    return <ProductPageSkeleton />;
  }

  const lightboxSlides = product.images?.map(img => ({
    src: `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${img}`
  }));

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
                      <div className="aspect-video bg-muted flex items-center justify-center">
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
                  {/* This button now opens the modal */}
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
                <ul className="list-disc list-inside space-y-1 text-muted-foreground pt-4">
                  {product.attributes && Object.entries(product.attributes).map(([key, value]) => (
                    <li key={key}><strong>{key.replace(/_/g, ' ')}:</strong> {String(value)}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6 lg:border-l lg:pl-8">
              <div className="space-y-2">
                <h1 className="text-3xl lg:text-4xl font-bold">{product.name}</h1>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <span className="font-medium text-foreground">{product.stats?.rating}</span>
                    <span>({product.stats?.reviews} ratings)</span>
                  </div>
                  <span>by <a href="#" className="font-medium text-primary hover:underline">{product.store?.owner?.name}</a></span>
                </div>
              </div>
              
              <Card>
                <CardHeader><CardTitle>Order Summary</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                   <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Price</span>
                      <span>${(product.price / 100).toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-4">
                      <Button size="lg">Buy Now</Button>
                      <Button size="lg" variant="secondary">Add to Cart</Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6 text-sm">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Version</span>
                      <span className="font-medium">{product.technicalDetails?.version}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">License</span>
                      <a href="/licenses" className="font-medium underline hover:text-primary">{product.technicalDetails?.license}</a>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <Avatar>
                      <AvatarImage src={product.store?.owner?.avatarUrl} />
                      <AvatarFallback>{product.store?.owner?.name?.substring(0,2)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{product.store?.owner?.name}</p>
                      <a href={`/store/${product.store?.slug}`} className="text-sm text-primary hover:underline">View Store</a>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-center gap-2">
                <Button variant="outline" size="icon"><Heart className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon"><Share2 className="h-4 w-4" /></Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add the modal component here, it will be invisible until isOpen is true */}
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

