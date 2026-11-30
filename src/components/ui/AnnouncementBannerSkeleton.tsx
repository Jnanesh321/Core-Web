
import { Skeleton } from "@/components/ui/skeleton";

export function AnnouncementBannerSkeleton() {
  return (
    <div
      aria-label="Loading announcements"
      role="status"
      className="w-full"
    >
      <Skeleton className="h-12 w-full rounded-none" />
    </div>
  );
}
