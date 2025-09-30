import { format, formatDistanceToNow, isToday, isYesterday } from "date-fns";

export function safeFormatDate(dateInput?: string | Date, fallback = "Invalid date") {
  if (!dateInput) return fallback;

  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return fallback;

  if (isToday(date)) return format(date, "h:mm a");
  if (isYesterday(date)) return "Yesterday";
  return formatDistanceToNow(date, { addSuffix: false });
}
