"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { EventSummary } from "@/types/events";
import { formatEventDate } from "@/lib/date";

export function EventPosterCard({
  event,
  onOpen,
  onRegister,
}: {
  event: EventSummary;
  onOpen: (slug: string) => void;
  onRegister?: (slug: string) => void;
}) {
  const date = formatEventDate(event.startsAt);
  const full = event.registeredCount >= event.capacity;
  const closed = event.status !== "open";

  return (
    <article className="overflow-hidden rounded-lg border border-line bg-card">
      <button type="button" onClick={() => onOpen(event.slug)} className="block aspect-video w-full border-b border-line bg-bg2 text-fg3">
        {event.posterUrl ? (
          <span className="relative block h-full w-full">
            <Image
              src={event.posterUrl}
              alt={`${event.title} poster`}
              fill
              sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </span>
        ) : "Photo here: event poster"}
      </button>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 break-words font-semibold text-fg">{event.title}</h3>
          <Badge variant={event.status === "open" ? "filled" : "outline"} mono>{event.status.toUpperCase()}</Badge>
        </div>
        <p className="mt-2 text-sm text-fg2">{date.month} {date.day} · {date.time} · {event.venue}</p>
        {event.team && <p className="text-sm text-fg3">{event.team}</p>}
        <p className="mt-3 font-mono text-xs text-fg3">{event.registeredCount} / {event.capacity} seats</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => onOpen(event.slug)}>Schedule & rules</Button>
          <Button variant="primary" disabled={closed || full} onClick={() => onRegister?.(event.slug)}>
            {closed ? "Registration Closed" : full ? "Event Full" : "Register"}
          </Button>
        </div>
      </div>
    </article>
  );
}
