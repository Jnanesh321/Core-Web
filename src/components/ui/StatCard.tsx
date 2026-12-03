import type { LucideIcon } from "lucide-react";
import { Skeleton } from "./skeleton";

export interface StatCardProps {
  label: string;
  value: number;
  icon?: LucideIcon;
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
    <div className="min-w-0 rounded-lg border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {loading ? (
            <>
              <Skeleton rounded="md" className="h-8 w-24" />
              <Skeleton rounded="sm" className="mt-2 h-4 w-20" />
            </>
          ) : (
            <>
              <p className="break-all font-mono text-2xl font-bold leading-tight text-fg">
                {formattedValue}
              </p>
              <p className="mt-1 break-words text-xs font-medium text-fg3">
                {label}
              </p>
            </>
          )}
        </div>

        {Icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line">
            <Icon className="h-5 w-5 text-fg3" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}