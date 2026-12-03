import { Skeleton } from "@/components/ui/skeleton";

export function EventPosterCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-card" aria-hidden="true">
      <Skeleton className="aspect-video w-full" rounded="sm" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-11 w-32" rounded="lg" />
      </div>
    </div>
  );
}
