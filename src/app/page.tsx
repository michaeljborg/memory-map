import Link from "next/link";
import { listEntries, smallPhotoUrl } from "@/lib/entries";
import { requireSignIn } from "@/lib/session";
import { formatDay } from "./format";
import { Header } from "./header";
import { TitleRow } from "./title-row";

export default async function HomePage() {
  await requireSignIn();
  const list = await listEntries();

  return (
    <>
      {/* Stays in place while the dates scroll, and they fade out as they pass under it. */}
      <div className="sticky top-0 z-10 bg-linear-to-b from-lavender from-90% to-transparent">
        <Header />
        <div className="mx-auto w-full max-w-3xl px-4 pt-4">
          <TitleRow
            title="Our dates"
            action={{ href: "/entries/new", label: "New date", icon: <path d="M12 5v14M5 12h14" /> }}
          />
        </div>
      </div>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-4">
        {list.length === 0 ? (
          <p className="empty p-8">
            No dates yet. Add the first one, then upload its photos.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {list.map((entry) => (
              <li key={entry.id}>
                <Link
                  href={`/entries/${entry.id}`}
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
        )}
      </main>
    </>
  );
}
