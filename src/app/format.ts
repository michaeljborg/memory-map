/** "2026-12-15" -> "Tue, Dec 15, 2026" without time-zone shifts. */
export function formatDay(dateOn: string | null): string | null {
  if (!dateOn) return null;
  const [y, m, d] = dateOn.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
