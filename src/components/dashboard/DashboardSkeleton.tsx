import { Card } from '../ui/Card'
import { Skeleton } from '../ui/Skeleton'

/** The dashboard's shape while its data loads: same cards, sizes and order as the real page. */
export function DashboardSkeleton() {
  return (
    <div role="status" className="space-y-4 md:space-y-6">
      <span className="sr-only">Loading your dashboard</span>

      <Card padded={false} className="p-5 sm:p-8">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-3 h-10 w-56 sm:h-14 sm:w-72" />
        <Skeleton className="mt-4 h-4 w-48" />
        <Skeleton className="mt-6 h-3 w-full rounded-full" />
        <div className="mt-3 flex items-center gap-3">
          <Skeleton className="h-7 w-28 rounded-full" />
          <Skeleton className="h-4 w-28" />
        </div>
      </Card>

      <div className="grid gap-4 md:gap-6 xl:grid-cols-3">
        <Card padded={false} className="order-2 p-4 sm:p-6 xl:order-none xl:col-span-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-6 h-[200px] w-full" />
          <Skeleton className="mt-4 h-4 w-64 max-w-full" />
        </Card>

        <Card padded={false} className="order-1 p-4 sm:p-6 xl:order-none">
          <Skeleton className="h-4 w-36" />
          <div className="mt-6 space-y-4">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-2/5" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </Card>

        <Card padded={false} className="order-3 p-4 sm:p-6 xl:order-none xl:col-span-3">
          <Skeleton className="h-4 w-28" />
          <div className="mt-6 flex items-center gap-8">
            <Skeleton className="hidden size-36 shrink-0 rounded-full sm:block" />
            <div className="flex-1 space-y-4">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
