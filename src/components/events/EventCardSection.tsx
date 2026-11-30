import * as React from "react";
import { EventCard, type EventCardProps } from "./EventCard";
import { EventCardSkeleton } from "./EventCardSkeleton";

const demoEvents: EventCardProps[] = [
  {
    slug: "demo-upcoming",
    title: "Upcoming Workshop",
    summary: "A practical workshop introducing students to emerging technologies.",
    startsAt: "2026-12-10T09:00:00+05:30",
    venue: "Seminar Hall",
    status: "upcoming",
  },
  {
    slug: "demo-registration-open",
    title: "Registration Open",
    summary: "Registration is currently open for this technical event.",
    startsAt: "2026-12-12T10:00:00+05:30",
    venue: "Main Auditorium",
    status: "registration_open",
    capacity: 60,
    registered: 42,
  },
  {
    slug: "demo-registration-closed",
    title: "Registration Closed",
    summary: "The registration period for this event has ended.",
    startsAt: "2026-12-14T11:00:00+05:30",
    venue: "Computer Science Block",
    status: "registration_closed",
  },
  {
    slug: "demo-ongoing",
    title: "CoRE Annual Tech Summit",
    summary: "A flagship event featuring technical sessions and activities.",
    startsAt: "2026-12-16T09:30:00+05:30",
    venue: "Main Auditorium",
    status: "ongoing",
    flagship: true,
  },
  {
    slug: "demo-completed",
    title: "Completed Event",
    summary: "This event has successfully concluded.",
    startsAt: "2026-11-20T10:00:00+05:30",
    venue: "Innovation Lab",
    status: "completed",
  },
  {
    slug: "demo-full-capacity",
    title: "Full Capacity Event",
    summary: "All available seats have been registered.",
    startsAt: "2026-12-18T10:00:00+05:30",
    venue: "Seminar Hall",
    status: "registration_open",
    capacity: 50,
    registered: 50,
  },
  {
    slug: "demo-no-capacity",
    title: "Event Without Capacity",
    summary: "This event has no fixed attendee limit.",
    startsAt: "2026-12-19T10:00:00+05:30",
    venue: "Open Auditorium",
    status: "registration_open",
  },
  {
    slug: "demo-long-title",
    title:
      "A Comprehensive Technical Workshop on Artificial Intelligence, Machine Learning and Modern Web Development",
    summary: "A demonstration of how EventCard handles longer event titles.",
    startsAt: "2026-12-20T10:00:00+05:30",
    venue: "Technology Centre",
    status: "registration_open",
    flagship: true,
    capacity: 200,
    registered: 125,
  },
];

export function EventCardSection() {
  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Event Cards</h2>
        <p className="mt-2 text-sm text-text-muted">
          Event statuses, special cases, and loading state.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {demoEvents.map((event) => (
          <EventCard key={event.slug} {...event} />
        ))}

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-text-muted">
            Loading Skeleton
          </h3>
          <EventCardSkeleton />
        </div>
      </div>
    </section>
  );
}
