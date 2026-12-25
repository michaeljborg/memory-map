import Link from "next/link";
import { listEntries, listPhotos, photoUrl } from "@/lib/entries";
import { requireSignIn } from "@/lib/session";
import { Header } from "../header";
import { DatePath, type PathDate, type PathPhoto } from "./date-path";
import { mockDates } from "./mock-dates";

async function loadDates(): Promise<PathDate[]> {
  const [list, allPhotos] = await Promise.all([listEntries(), listPhotos()]);
  const photosByEntry = new Map<string, PathPhoto[]>();
  for (const { entryId, blobPathname, caption } of allPhotos) {
    const photos = photosByEntry.get(entryId) ?? [];
    photos.push({ url: photoUrl(blobPathname), caption });
    photosByEntry.set(entryId, photos);
  }
  return list.map((entry) => ({
    id: entry.id,
    title: entry.title,
    placeName: entry.placeName,
    dateOn: entry.dateOn,
    description: entry.description,
    photoCount: entry.photoCount,
    photos: photosByEntry.get(entry.id) ?? [],
    href: `/entries/${entry.id}`,
  }));
}

/**
 * Our dates as a winding trail, newest at the top. /path?mock=1 shows sample dates instead.
 * /path?open=<id> starts with that date open, as after adding it.
 */
export default async function PathPage({ searchParams }: PageProps<"/path">) {
  await requireSignIn();
  const { mock, open } = await searchParams;
  const isMock = mock === "1";
  const dates = isMock ? mockDates : await loadDates();

  return (
    <>
      <Header current="path" />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h1 className="title">Our path</h1>
          <div className="flex items-center gap-4">
            {dates.length > 0 && (
              <a href="#path-end" className="text-sm font-semibold text-muted hover:text-ink">
                First date ↓
              </a>
            )}
            <Link href={isMock ? "/path" : "/path?mock=1"} className="btn-outline btn-small">
              {isMock ? "Our dates" : "Sample dates"}
            </Link>
          </div>
        </div>

        {isMock && (
          <p className="mb-5 notice">
            Showing sample dates, not our real ones.
          </p>
        )}

        {dates.length === 0 ? (
          <p className="empty p-8">
            No dates yet.{" "}
            <Link href="/entries/new" className="underline">
              Add the first one
            </Link>{" "}
            or{" "}
            <Link href="/path?mock=1" className="underline">
              see the path with sample dates
            </Link>
            .
          </p>
        ) : (
          <DatePath
            key={isMock ? "mock" : "real"}
            dates={dates}
            initialId={dates.find(({ id }) => id === open)?.id}
          />
        )}
      </main>
    </>
  );
}
