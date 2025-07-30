import { notFound } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Heart, Share2 } from "lucide-react";

// This is our data fetching function
async function getProduct(slug) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/products/${slug}`, {
      cache: 'no-store', // Use 'no-store' for development to always get fresh data
    });

    if (!res.ok) {
      return null; // Handle not found or other errors
    }
    return res.json();
  } catch (error) {
    console.error("Failed to fetch product:", error);
    return null;
  }
}

// This is now an async Server Component
export default async function ProductPage({ params }) {
  const { slug } = params;
  const product = await getProduct(slug);

  // If no product is found, show the 404 page
  if (!product) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
        
        {/* --- Left Column: Images & Details --- */}
        <div className="lg:col-span-2">
          <Carousel className="w-full rounded-lg overflow-hidden border">
            <CarouselContent>
              {/* Use real image paths from the database */}
              {product.images && product.images.map((img, index) => (
                <CarouselItem key={index}>
                  <div className="aspect-video bg-muted flex items-center justify-center">
                    {/* In production, you'd use your R2 public URL */}
                    <img src={`https://0d82d0939782c66b67307a15b3e83883.r2.cloudflarestorage.com/${img}`} alt={`${product.name} image ${index + 1}`} className="w-full h-full object-cover" />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-4" />
            <CarouselNext className="right-4" />
          </Carousel>

          <div className="mt-12 space-y-10">
            <div>
              <h2 className="text-2xl font-bold border-b pb-2 mb-4">Description</h2>
              <p className="text-muted-foreground leading-relaxed">{product.description}</p>
            </div>
            <div>
              <h2 className="text-2xl font-bold border-b pb-2 mb-4">Technical Details</h2>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground pt-4">
                {/* Dynamically list attributes from the database */}
                {product.attributes && Object.entries(product.attributes).map(([key, value]) => (
                  <li key={key}><strong>{key}:</strong> {String(value)}</li>
                ))}
              </ul>
            </div>
            {/* ... (Reviews section can be added later) ... */}
          </div>
        </div>
        
        {/* --- Right Column: Purchase Panel --- */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 space-y-6 lg:border-l lg:pl-8">
            <h1 className="text-3xl lg:text-4xl font-bold">{product.name}</h1>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-center text-4xl font-bold text-primary">
                  {product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button size="lg" className="w-full text-lg">Buy Now</Button>
                <Button size="lg" variant="secondary" className="w-full text-lg">Add to Cart</Button>
                <div className="flex items-center space-x-2">
                  <Checkbox id="terms" required />
                  <label htmlFor="terms" className="text-xs text-muted-foreground">
                    I agree to the <a href="/terms" className="underline">Terms and Conditions</a>.
                  </label>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <Avatar>
                    <AvatarImage src={product.store?.owner?.avatarUrl} />
                    <AvatarFallback>{product.store?.owner?.name.substring(0,2)}</AvatarFallback>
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
  );
}