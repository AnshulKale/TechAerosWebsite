import { Skeleton } from "@/components/ui/skeleton";

export default function HomePageSkeleton() {
  return (
    <>
      {/* Skeleton for the Hero Banner */}
      <Skeleton className="w-full h-[50vh]" />

      <main className="container mx-auto px-4">
        <div className="my-12">
          {/* Skeleton for "Featured Products" title */}
          <Skeleton className="h-8 w-64 mb-6" />
          {/* Skeleton for the 3x2 Product Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex flex-col space-y-3">
                <Skeleton className="h-[225px] w-full rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-[250px]" />
                  <Skeleton className="h-4 w-[200px]" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Skeleton for the horizontal ad banner */}
        <Skeleton className="w-full h-24 my-12" />

        {/* Skeleton for a Product Carousel */}
        <div className="my-12">
          <div className="flex justify-between items-center mb-4">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-5 w-24" />
          </div>
          <div className="flex space-x-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex flex-col space-y-3">
                <Skeleton className="h-[150px] w-[250px] rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-[200px]" />
                  <Skeleton className="h-4 w-[100px]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}