import Link from "next/link";
import { type listEntries, smallPhotoUrl } from "@/lib/entries";
import { formatDay } from "./format";

/** Dates as cards that open them. */
export function DateList({
  entries,
  from,
}: {
  entries: Awaited<ReturnType<typeof listEntries>>;
  /** Set for the list of dates without a location, so a date's back button returns there. */
  from?: "no-location";
}) {
  const query = from ? `?from=${from}` : "";

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {entries.map((entry) => (
        <li key={entry.id}>
          <Link
            href={`/entries/${entry.id}${query}`}
            className="card flex items-center gap-3.5 p-3 transition-transform duration-200 ease-spring hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transition-none"
          >
            <div className="h-20 w-20 shrink-0">
              {entry.coverPathname ? (
                // eslint-disable-next-line @next/next/no-img-element -- private photos are served by our own route
                <img
                  src={smallPhotoUrl(entry.coverPathname)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full rounded-2xl bg-ink/10 object-cover"
                />
              ) : (
                <span className="empty flex h-full items-center justify-center rounded-2xl text-xs">
                  None yet
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{entry.title}</p>
              {entry.placeName && (
                <p className="truncate text-sm text-muted">{entry.placeName}</p>
              )}
              <p className="text-sm text-muted">
                {formatDay(entry.dateOn) ?? "No day yet"} · {entry.photoCount}{" "}
                {entry.photoCount === 1 ? "photo" : "photos"}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
