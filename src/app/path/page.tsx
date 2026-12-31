import Link from "next/link";
import { listEntries, listPhotos, photoUrl, smallPhotoUrl } from "@/lib/entries";
import { getPathLook } from "@/lib/path-look";
import { countPolaroids } from "@/lib/polaroids";
import { requirePathAccess } from "@/lib/session";
import { Header } from "../header";
import { TitleRow } from "../title-row";
import { DatePath, type PathDate, type PathPhoto } from "./date-path";

async function loadDates(): Promise<PathDate[]> {
  const [list, allPhotos] = await Promise.all([listEntries(), listPhotos()]);
  const photosByEntry = new Map<string, PathPhoto[]>();
  for (const { entryId, blobPathname, caption } of allPhotos) {
    const photos = photosByEntry.get(entryId) ?? [];
    photos.push({ url: photoUrl(blobPathname), smallUrl: smallPhotoUrl(blobPathname), caption });
    photosByEntry.set(entryId, photos);
  }
  return list.map((entry) => ({
    id: entry.id,
    title: entry.title,
    placeName: entry.placeName,
    dateOn: entry.dateOn,
    description: entry.description,
    photoCount: entry.photoCount,
    polaroidCount: countPolaroids(entry.photoCount, entry.polaroidCount),
    photos: photosByEntry.get(entry.id) ?? [],
    href: `/entries/${entry.id}`,
  }));
}

/**
 * Our dates as a winding trail, newest at the top.
 * /path?open=<id> starts with that date open, as after adding it.
 */
export default async function PathPage({ searchParams }: PageProps<"/path">) {
  await requirePathAccess();
  const { open } = await searchParams;
  const [dates, look] = await Promise.all([loadDates(), getPathLook()]);

  return (
    <>
      <Header current="path" />
      {/* The seasons behind the path are as wide as the window, scrollbar included. */}
      <div className="flex-1 overflow-x-clip">
        <main className="mx-auto w-full max-w-3xl p-4">
          <TitleRow
            title="Our path"
            action={
              dates.length > 0
                ? { href: "#path-end", label: "First date", icon: <path d="M12 5v14M6 13l6 6 6-6" /> }
                : undefined
            }
          />

          {dates.length === 0 ? (
            <p className="empty p-8">
              No dates yet.{" "}
              <Link href="/entries/new" className="underline">
                Add the first one
              </Link>
              .
            </p>
          ) : (
            <DatePath dates={dates} look={look} initialId={dates.find(({ id }) => id === open)?.id} />
          )}
        </main>
      </div>
    </>
  );
}
