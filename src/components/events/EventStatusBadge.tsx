import * as React from "react";

﻿import { Badge, type BadgeVariant } from "@/components/ui/badge";

export type EventStatus =
  | "upcoming"
  | "registration_open"
  | "registration_closed"
  | "ongoing"
  | "completed";

const statusConfig: Record<
  EventStatus,
  { label: string; variant: BadgeVariant }
> = {
  upcoming: { label: "Upcoming", variant: "outline" },
  registration_open: { label: "Registration Open", variant: "filled" },
  registration_closed: {
    label: "Registration Closed",
    variant: "outline",
  },
  ongoing: { label: "Ongoing", variant: "filled" },
  completed: { label: "Completed", variant: "outline" },
};

interface EventStatusBadgeProps {
  status: EventStatus;
  className?: string;
}

export function EventStatusBadge({
  status,
  className,
}: EventStatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}
