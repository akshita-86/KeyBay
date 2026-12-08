export function formatSentDayAndTime(isoTimestamp: string): {
  day: string;
  time: string;
} {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return { day: "—", time: "—" };
  }
  const day = date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const time = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  return { day, time };
}
