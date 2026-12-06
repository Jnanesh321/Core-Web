import { ScheduleTimeline } from "@/components/events/ScheduleTimeline";
import { ScheduleTimelineSkeleton } from "@/components/events/ScheduleTimelineSkeleton";
import type { ScheduleItem } from "@/types/events";

const oneItem: ScheduleItem[] = [
  {
    id: "single-session",
    startsAt: "2026-12-12T10:00:00+05:30",
    title: "Opening session",
    description: "Welcome and introduction to the event.",
    location: "Main Seminar Hall",
  },
];

const multiDayItems: ScheduleItem[] = [
  {
    id: "day-one-a",
    startsAt: "2026-12-12T09:00:00+05:30",
    endsAt: "2026-12-12T09:30:00+05:30",
    title: "Registration and welcome",
    location: "Main Entrance",
  },
  {
    id: "day-one-b",
    startsAt: "2026-12-12T10:00:00+05:30",
    endsAt: "2026-12-12T11:00:00+05:30",
    title: "Opening keynote",
    description: "An introduction to the event theme and schedule.",
    location: "Auditorium",
  },
  {
    id: "day-one-c",
    startsAt: "2026-12-12T11:30:00+05:30",
    title: "Tea break (no end time supplied)",
    location: "Student Lounge",
  },
  {
    id: "day-one-d",
    startsAt: "2026-12-12T12:00:00+05:30",
    title:
      "A deliberately very long session title to verify that the timeline wraps naturally on narrow screens without causing horizontal scrolling",
    description:
      "This description is also intentionally longer so that wrapping and spacing can be checked in both light and dark themes.",
  },
  {
    id: "day-two-a",
    startsAt: "2026-12-13T09:30:00+05:30",
    endsAt: "2026-12-13T10:30:00+05:30",
    title: "Hands-on workshop",
    location: "Computer Lab 1",
  },
  {
    id: "day-two-b",
    startsAt: "2026-12-13T11:00:00+05:30",
    title: "Team activity",
    description: "Collaborative group activity.",
  },
  {
    id: "day-two-c",
    startsAt: "2026-12-13T13:00:00+05:30",
    title: "Lunch break",
    location: "Cafeteria",
  },
  {
    id: "day-two-d",
    startsAt: "2026-12-13T14:00:00+05:30",
    title: "Project presentations",
  },
  {
    id: "day-three-a",
    startsAt: "2026-12-14T09:00:00+05:30",
    title: "Final presentations",
  },
  {
    id: "day-three-b",
    startsAt: "2026-12-14T11:00:00+05:30",
    title: "Evaluation and feedback",
  },
  {
    id: "day-three-c",
    startsAt: "2026-12-14T13:00:00+05:30",
    title: "Closing ceremony",
    location: "Auditorium",
  },
  {
    id: "day-three-d",
    startsAt: "2026-12-14T14:00:00+05:30",
    title: "Departure",
  },
];

function DemoPanel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4 rounded-xl border border-line-strong bg-card p-5">
      <h3 className="text-lg font-medium text-fg">{title}</h3>
      {children}
    </div>
  );
}

export function ScheduleTimelineSection() {
  return (
    <section className="space-y-6" id="schedule-timeline">
      <div>
        <h2 className="text-xl font-semibold text-fg">ScheduleTimeline</h2>
        <p className="mt-1 text-sm text-fg3">
          Grouped by day, sorted by start time, and formatted in IST. Resize
          the viewport to 360px to check the stacked mobile layout.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <DemoPanel title="Empty state (0 items)">
          <ScheduleTimeline items={[]} />
        </DemoPanel>

        <DemoPanel title="Single item (1 item)">
          <ScheduleTimeline items={oneItem} />
        </DemoPanel>

        <div className="xl:col-span-2">
          <DemoPanel title="Multiple days (12 items across 3 days)">
            <ScheduleTimeline items={multiDayItems} />
          </DemoPanel>
        </div>

        <div className="xl:col-span-2">
          <DemoPanel title="Loading skeleton (4 rows)">
            <ScheduleTimelineSkeleton />
          </DemoPanel>
        </div>
      </div>
    </section>
  );
}

export default ScheduleTimelineSection;
