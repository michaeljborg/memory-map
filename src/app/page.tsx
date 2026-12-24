import Link from "next/link";
import { listEntries, photoUrl } from "@/lib/entries";
import { requireSignIn } from "@/lib/session";
import { formatDay } from "./format";
import { Header } from "./header";

export default async function HomePage() {
  await requireSignIn();
  const list = await listEntries();

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold">Our dates</h1>
          <Link href="/entries/new" className="btn-primary">
            + New date
          </Link>
        </div>

        {list.length === 0 ? (
          <p className="rounded-lg border border-dashed border-stone-400 p-8 text-center text-stone-600">
            No dates yet. Add the first one, then upload its photos.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {list.map((entry) => (
              <li key={entry.id}>
                <Link
                  href={`/entries/${entry.id}`}
                  className="flex gap-3 rounded-xl border border-stone-200 bg-white p-3 hover:border-rose-300"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                    {entry.coverPathname && (
                      // eslint-disable-next-line @next/next/no-img-element -- private photos are served by our own route
                      <img
                        src={photoUrl(entry.coverPathname)}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{entry.title}</p>
                    {entry.placeName && (
                      <p className="truncate text-sm text-stone-600">{entry.placeName}</p>
                    )}
                    <p className="text-sm text-stone-500">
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
