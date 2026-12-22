import { Card } from '../ui/Card'
import { Skeleton } from '../ui/Skeleton'

/** The Insights page's shape while its data loads: same cards and order as the real page. */
export function InsightsSkeleton() {
  return (
    <div role="status" className="space-y-4 md:space-y-6">
      <span className="sr-only">Loading insights</span>

      <div className="grid grid-cols-2 gap-4 md:gap-6 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Card key={i} padded={false} className="p-4 sm:p-6">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="mt-3 h-6 w-28 max-w-full" />
            <Skeleton className="mt-3 h-3.5 w-24 max-w-full" />
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:gap-6 xl:grid-cols-3">
        <Card padded={false} className="p-4 sm:p-6">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-6 h-6 w-40" />
          <Skeleton className="mt-4 h-3 w-full rounded-full" />
          <Skeleton className="mt-3 h-7 w-28 rounded-full" />
        </Card>
        <Card padded={false} className="p-4 sm:p-6 xl:col-span-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-6 h-[240px] w-full" />
        </Card>
      </div>
    </div>
  )
}
