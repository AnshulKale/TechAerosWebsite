import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function AnalyticsTabSkeleton() {
  return (
    <Card>
      <CardHeader>
        {/* Title Skeleton */}
        <Skeleton className="h-8 w-1/2" />
        {/* Description Skeleton */}
        <Skeleton className="h-4 w-3/4" />
      </CardHeader>
      <CardContent className="h-[400px] w-full pr-6">
        {/* Chart Skeleton */}
        <Skeleton className="h-full w-full" />
      </CardContent>
    </Card>
  )
}