import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function ProductPageSkeleton() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
        
        {/* Left Column */}
        <div className="lg:col-span-2">
          {/* Image Carousel Skeleton */}
          <Skeleton className="aspect-video w-full rounded-lg" />

          <div className="mt-12 space-y-10">
            {/* Description Skeleton */}
            <div>
              <Skeleton className="h-8 w-1/3 mb-4" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            </div>
            {/* Details Skeleton */}
            <div>
              <Skeleton className="h-8 w-1/4 mb-4" />
              <div className="space-y-2 pt-4">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          </div>
        </div>
        
        {/* Right Column */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 space-y-6 lg:border-l lg:pl-8">
            <div className="space-y-2">
              {/* Title Skeleton */}
              <Skeleton className="h-10 w-full" />
              {/* Subtitle/Ratings Skeleton */}
              <Skeleton className="h-5 w-3/4" />
            </div>
            
            {/* Order Card Skeleton */}
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-1/2" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <Skeleton className="h-5 w-1/4" />
                  <Skeleton className="h-5 w-1/5" />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-4">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                </div>
              </CardContent>
            </Card>

            {/* Creator Card Skeleton */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}