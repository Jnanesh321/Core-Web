export type EventStatus = "open" | "closed" | "completed";

export interface ScheduleItem {
  id: string;
  startsAt: string;
  endsAt?: string;
  title: string;
  description?: string;
  location?: string;
}

export interface EventSummary {
  slug: string;
  title: string;
  series: string;
  audience: "vcet_only" | "open_to_all";
  startsAt: string;
  venue: string;
  team?: string;
  posterUrl?: string;
  capacity: number;
  registeredCount: number;
  status: EventStatus;
}
