import { Skeleton } from "@/components/ui/skeleton";

export function EventRowSkeleton() {
  return (
    <div className="grid gap-4 border-b border-div py-5 sm:grid-cols-[72px_1fr_auto]" aria-hidden="true">
      <Skeleton className="h-[72px] w-[72px]" rounded="lg" />
      <div className="space-y-2">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-24" />
      </div>
      <Skeleton className="h-11 w-32" rounded="lg" />
    </div>
  );
}
