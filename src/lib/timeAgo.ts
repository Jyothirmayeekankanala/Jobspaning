const rtf = new Intl.RelativeTimeFormat("en", { numeric: "always" });

// shortcut: API dates have no time zone, so they parse as browser local time (correct in Sweden).
export function timeAgo(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const minutes = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 60000));
  if (minutes < 60) return rtf.format(-minutes, "minute");
  if (minutes < 60 * 24) return rtf.format(-Math.floor(minutes / 60), "hour");
  if (minutes < 60 * 24 * 7) return rtf.format(-Math.floor(minutes / (60 * 24)), "day");
  return iso.slice(0, 10);
}
