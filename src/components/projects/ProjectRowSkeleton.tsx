import { Skeleton } from "@/components/ui/skeleton";

export function ProjectRowSkeleton() {
  return (
    <div
      className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-b border-div py-4 sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:gap-x-5"
      aria-hidden="true"
    >
      <Skeleton className="aspect-video w-full rounded-sm" />
      <div className="min-w-0">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="mt-2 h-4 w-full" />
        <div className="mt-2 flex gap-1.5">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      </div>
      <div className="col-start-2 flex min-w-0 items-center justify-between gap-2 sm:col-start-3 sm:flex-col sm:items-end">
        <Skeleton className="h-7 w-24 rounded-full" />
        <div className="flex gap-2">
          <Skeleton className="h-11 w-20 rounded-lg" />
          <Skeleton className="h-11 w-11 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
