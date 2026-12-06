export interface FormattedEventDate {
  month: string;
  day: string;
  time: string;
}

const DEFAULT_TIME_ZONE = "Asia/Kolkata";

export function formatEventDate(dateString: string): FormattedEventDate {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return {
      month: "TBA",
      day: "--",
      time: "Time to be announced",
    };
  }

  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: DEFAULT_TIME_ZONE,
    month: "short",
    day: "2-digit",
  }).formatToParts(date);

  const month =
    parts.find((part) => part.type === "month")?.value ?? "";
  const day =
    parts.find((part) => part.type === "day")?.value ?? "";

  const time = new Intl.DateTimeFormat("en-IN", {
    timeZone: DEFAULT_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return {
    month: month.toUpperCase(),
    day,
    time,
  };
}

/**
 * Returns a stable YYYY-MM-DD key for grouping schedule items by day.
 * The key is calculated in the supplied timezone (IST by default).
 */
export function getScheduleDayKey(
  dateString: string,
  timeZone = DEFAULT_TIME_ZONE
): string {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "invalid";
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const getPart = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
}

/**
 * Formats a day heading such as "Sat, 24 Oct" in the supplied timezone.
 */
export function formatScheduleDayLabel(
  dateString: string,
  timeZone = DEFAULT_TIME_ZONE
): string {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Date to be announced";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone,
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(date);
}

/**
 * Formats a schedule time in the supplied timezone.
 */
export function formatScheduleTime(
  dateString: string,
  timeZone = DEFAULT_TIME_ZONE
): string {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Time to be announced";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}
