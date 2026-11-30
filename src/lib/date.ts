export interface FormattedEventDate {
  month: string;
  day: string;
  time: string;
}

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
    timeZone: "Asia/Kolkata",
    month: "short",
    day: "2-digit",
  }).formatToParts(date);

  const month =
    parts.find((part) => part.type === "month")?.value ?? "";
  const day =
    parts.find((part) => part.type === "day")?.value ?? "";

  const time = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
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
