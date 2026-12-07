import { Skeleton } from "@/components/ui/skeleton";

export function FeaturedProjectCardSkeleton() {
  return (
    <div className="grid overflow-hidden rounded-xl border border-line bg-card lg:grid-cols-2" aria-hidden="true">
      <div className="p-4 pb-0 lg:p-5 lg:pr-0">
        <Skeleton className="aspect-video w-full rounded-lg" />
      </div>
      <div className="flex min-w-0 flex-col p-5 lg:p-6">
        <Skeleton className="h-7 w-24 rounded-full" />
        <Skeleton className="mt-4 h-8 w-3/4" />
        <div className="mt-3 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <Skeleton className="h-10 w-10 shrink-0" rounded="full" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="mt-4 flex gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-12 rounded-full" />
        </div>
        <div className="mt-5 flex gap-2">
          <Skeleton className="h-11 w-28 rounded-lg" />
          <Skeleton className="h-11 w-11 rounded-lg" />
          <Skeleton className="h-11 w-24 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
