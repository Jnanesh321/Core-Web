import type { LucideIcon } from "lucide-react";
import { Skeleton } from "./skeleton";

export interface StatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  suffix?: string;
  loading?: boolean;
}

const numberFormatter = new Intl.NumberFormat("en-IN");

export function StatCard({
  label,
  value,
  icon: Icon,
  suffix = "",
  loading = false,
}: StatCardProps) {
  const formattedValue = `${numberFormatter.format(value)}${suffix}`;

  return (
    <div className="rounded-xl border border-line bg-surface-1 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {loading ? (
            <>
              <Skeleton rounded="md" className="h-8 w-24" />
              <Skeleton rounded="sm" className="mt-2 h-4 w-20" />
            </>
          ) : (
            <>
              <p className="truncate text-2xl font-bold leading-tight text-fg-high">
                {formattedValue}
              </p>
              <p className="mt-1 truncate text-xs font-medium text-fg-muted">
                {label}
              </p>
            </>
          )}
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2">
          <Icon className="h-5 w-5 text-brand-cyan" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}