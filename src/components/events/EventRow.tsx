"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatEventDate } from "@/lib/date";
import type { EventSummary } from "@/types/events";

export interface EventCardProps {
  event: EventSummary;
  onOpen: (slug: string) => void;
  onRegister?: (slug: string) => void;
}

export function EventRow({ event, onOpen, onRegister }: EventCardProps) {
  const date = formatEventDate(event.startsAt);
  const full = event.registeredCount >= event.capacity;
  const closed = event.status !== "open";
  const disabled = closed || full;

  return (
    <article className="grid gap-4 border-b border-div py-5 sm:grid-cols-[72px_1fr_auto] sm:items-center">
      <button
        type="button"
        onClick={() => onOpen(event.slug)}
        className="flex h-[72px] w-[72px] flex-col items-center justify-center rounded-lg border border-line bg-card font-mono"
        aria-label={`Open ${event.title}`}
      >
        <span className="text-xs">{date.month}</span>
        <span className="text-2xl font-bold">{date.day}</span>
      </button>
      <div className="min-w-0">
        <button type="button" onClick={() => onOpen(event.slug)} className="text-left font-semibold text-fg hover:underline">
          {event.title}
        </button>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant="outline">{event.series}</Badge>
          <Badge variant="outline">{event.audience === "vcet_only" ? "VCET Only" : "Open to all"}</Badge>
          <Badge variant={event.status === "open" ? "filled" : "outline"} mono>
            {event.status.toUpperCase()}
          </Badge>
        </div>
        <p className="mt-2 font-mono text-xs text-fg3">
          {event.registeredCount} / {event.capacity} seats
        </p>
      </div>
      <Button
        variant="secondary"
        disabled={disabled}
        onClick={() => onRegister?.(event.slug)}
      >
        {closed ? "Registration Closed" : full ? "Event Full" : "Register"}
      </Button>
    </article>
  );
}
