import * as React from "react";

﻿import { Skeleton } from "@/components/ui/skeleton";

export function EventCardSkeleton() {
  return (
    <article
      aria-label="Loading event"
      aria-busy="true"
      className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface-1 p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-16 w-14" rounded="lg" />

        <div className="flex gap-2">
          <Skeleton className="h-7 w-20" rounded="full" />
          <Skeleton className="h-7 w-28" rounded="full" />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>

      <div className="mt-5 space-y-3">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
      </div>

      <div className="mt-auto pt-6">
        <Skeleton className="h-11 w-full" rounded="lg" />
      </div>
    </article>
  );
}
