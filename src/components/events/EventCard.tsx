
"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Clock3,
  MapPin,
  Users,
  ArrowRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  EventStatusBadge,
  type EventStatus,
} from "./EventStatusBadge";
import { formatEventDate } from "@/lib/date";

export interface EventCardProps {
  slug: string;
  title: string;
  summary: string;
  startsAt: string;
  venue: string;
  status: EventStatus;
  flagship?: boolean;
  capacity?: number;
  registered?: number;
  bannerUrl?: string;
  onRegister?: (slug: string) => void;
}

export function EventCard({
  slug,
  title,
  summary,
  startsAt,
  venue,
  status,
  flagship = false,
  capacity,
  registered = 0,
  bannerUrl,
  onRegister,
}: EventCardProps) {
  const date = formatEventDate(startsAt);

  const attendeeCount = Math.max(0, registered);

  const isFull =
    capacity !== undefined && attendeeCount >= capacity;

  const canRegister =
    status === "registration_open" && !isFull;

  const eventUrl = `/events/${slug}`;

  return (
    <article
      className={[
        "group flex h-full flex-col overflow-hidden rounded-xl",
        "border bg-surface-1 transition-all duration-200",
        "hover:scale-[1.02] hover:bg-surface-2",
        flagship ? "border-brand-violet" : "border-border",
      ].join(" ")}
    >
      {bannerUrl && (
        <Image
          src={bannerUrl}
          alt={`${title} banner`}
          width={1200}
          height={176}
          unoptimized
          className="h-44 w-full object-cover"
        />
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex shrink-0 flex-col items-center justify-center rounded-lg bg-surface-2 px-3 py-2">
            <span className="text-xs font-semibold tracking-wide text-text-muted">
              {date.month}
            </span>

            <span className="text-2xl font-bold text-text-high">
              {date.day}
            </span>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {flagship && (
              <Badge variant="violet">Flagship</Badge>
            )}

            <EventStatusBadge status={status} />
          </div>
        </div>

        <div className="mt-4">
          <h3 className="line-clamp-2 text-lg font-semibold text-text-high">
            <Link
              href={eventUrl}
              className="transition-colors hover:text-brand-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              {title}
            </Link>
          </h3>

          <p className="mt-2 line-clamp-3 text-sm leading-6 text-text-body">
            {summary}
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-3 text-sm text-text-muted">
          <div className="flex items-center gap-2">
            <MapPin
              className="h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">
              {venue}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Clock3
              className="h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              {date.time}
              {date.time === "Time to be announced" ? "" : " IST"}
            </span>
          </div>

          {capacity !== undefined && (
            <div className="flex items-center gap-2">
              <Users
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />

              <span>
                {attendeeCount} / {capacity}
              </span>

              {isFull && (
                <Badge variant="danger">Full</Badge>
              )}
            </div>
          )}
        </div>

        <div className="mt-auto pt-6">
          {canRegister ? (
            onRegister ? (
              <Button
                size="md"
                className="w-full"
                onClick={() => onRegister(slug)}
              >
                Register
                <ArrowRight
                  className="h-4 w-4"
                  aria-hidden="true"
                />
              </Button>
            ) : (
              <Button
                asChild
                size="md"
                className="w-full"
              >
                <Link href={eventUrl}>
                  Register
                  <ArrowRight
                    className="h-4 w-4"
                    aria-hidden="true"
                  />
                </Link>
              </Button>
            )
          ) : (
            <Button
              asChild
              variant="secondary"
              size="md"
              className="w-full"
            >
              <Link href={eventUrl}>
                View details
                <ArrowRight
                  className="h-4 w-4"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
