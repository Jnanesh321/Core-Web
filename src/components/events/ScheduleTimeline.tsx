import { CalendarClock, MapPin } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import {
  formatScheduleDayLabel,
  formatScheduleTime,
  getScheduleDayKey,
} from "@/lib/date";
import type { ScheduleItem } from "@/types/events";

export interface ScheduleTimelineProps {
  items: ScheduleItem[];
  timeZone?: string;
}

interface ScheduleDayGroup {
  key: string;
  label: string;
  items: ScheduleItem[];
}

function groupScheduleItems(
  items: ScheduleItem[],
  timeZone: string
): ScheduleDayGroup[] {
  const sortedItems = [...items].sort((a, b) => {
    const aTime = new Date(a.startsAt).getTime();
    const bTime = new Date(b.startsAt).getTime();

    // Invalid dates are kept at the end instead of disrupting valid items.
    const safeATime = Number.isNaN(aTime) ? Number.POSITIVE_INFINITY : aTime;
    const safeBTime = Number.isNaN(bTime) ? Number.POSITIVE_INFINITY : bTime;

    return safeATime - safeBTime;
  });

  const groups = new Map<string, ScheduleDayGroup>();

  for (const item of sortedItems) {
    const key = getScheduleDayKey(item.startsAt, timeZone);
    const existing = groups.get(key);

    if (existing) {
      existing.items.push(item);
      continue;
    }

    groups.set(key, {
      key,
      label: formatScheduleDayLabel(item.startsAt, timeZone),
      items: [item],
    });
  }

  return Array.from(groups.values());
}

function formatTimeRange(
  item: ScheduleItem,
  timeZone: string
): string {
  const start = formatScheduleTime(item.startsAt, timeZone);

  if (!item.endsAt) {
    return `${start} IST`;
  }

  const end = formatScheduleTime(item.endsAt, timeZone);

  if (
    start === "Time to be announced" ||
    end === "Time to be announced"
  ) {
    return start;
  }

  return `${start} – ${end} IST`;
}

export function ScheduleTimeline({
  items,
  timeZone = "Asia/Kolkata",
}: ScheduleTimelineProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={CalendarClock}
        title="Schedule will be announced soon."
      />
    );
  }

  const dayGroups = groupScheduleItems(items, timeZone);

  return (
    <div className="space-y-8">
      {dayGroups.map((group) => (
        <section
          key={group.key}
          aria-labelledby={`schedule-day-${group.key}`}
          className="space-y-4"
        >
          <h3
            id={`schedule-day-${group.key}`}
            className="text-base font-semibold text-fg"
          >
            {group.label}
          </h3>

          <ol className="relative space-y-0 before:absolute before:bottom-3 before:left-[5px] before:top-3 before:w-px before:bg-[var(--div)]">
            {group.items.map((item) => (
              <li
                key={item.id}
                className="relative min-w-0 pb-6 pl-7 last:pb-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 h-3 w-3 rounded-full bg-[var(--text)]"
                />

                <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-start sm:gap-6">
                  <time
                    dateTime={item.startsAt}
                    className="shrink-0 font-mono text-xs leading-6 text-fg3 sm:w-36"
                  >
                    {formatTimeRange(item, timeZone)}
                  </time>

                  <div className="min-w-0 flex-1">
                    <h4 className="break-words text-sm font-semibold leading-6 text-fg">
                      {item.title}
                    </h4>

                    {item.description && (
                      <p className="mt-1 break-words text-sm leading-6 text-fg2">
                        {item.description}
                      </p>
                    )}

                    {item.location && (
                      <p className="mt-2 flex min-w-0 items-start gap-2 text-sm leading-5 text-fg3">
                        <MapPin
                          className="mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">
                          {item.location}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

export default ScheduleTimeline;
