import Link from "next/link";
import { notFound } from "next/navigation";
import { getEntry, photoUrl, smallPhotoUrl } from "@/lib/entries";
import { formatLocation } from "@/lib/location";
import { countPolaroids } from "@/lib/polaroids";
import { requireSignIn } from "@/lib/session";
import { Header } from "../../header";
import { LineIcon } from "../../line-icon";
import { DeleteEntryButton } from "./delete-entry-button";
import { EntryEditor } from "./entry-editor";

export default async function EntryPage({ params, searchParams }: PageProps<"/entries/[id]">) {
  await requireSignIn();
  const { id } = await params;
  const data = await getEntry(id);
  if (!data) notFound();
  const { entry, photos } = data;
  // Set by the new-date form: how many of its photos didn't upload, and whether its polaroid
  // picks weren't saved, so they need picking again.
  const query = await searchParams;
  const isFromNoLocation = query.from === "no-location";
  const failed = Number(query.failed) || 0;
  const notice =
    [
      failed > 0 &&
        `${failed === 1 ? "1 photo" : `${failed} photos`} didn't upload. The date is saved, so just add what's missing here.`,
      query.choose === "1" && "Your favourites weren't saved. Star them again here.",
    ]
      .filter(Boolean)
      .join(" ") || null;

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 p-4">
        {/* A long title wraps beside the button, which stays level with its first line. */}
        <div className="flex items-start justify-between gap-3">
          <h1 className="title min-w-0 break-words">{entry.title}</h1>
          <Link
            href={isFromNoLocation ? "/no-location" : "/"}
            className="btn-secondary btn-small w-32 [&>svg]:stroke-[2.8]"
          >
            <LineIcon>
              <path d="M19 12H5.5M11.5 5.5 5 12l6.5 6.5" />
            </LineIcon>
            {isFromNoLocation ? "Go back" : "All dates"}
          </Link>
        </div>

        <EntryEditor
          entryId={entry.id}
          title={entry.title}
          values={{
            title: entry.title,
            placeName: entry.placeName,
            location: formatLocation(entry.latitude, entry.longitude),
            dateOn: entry.dateOn,
            description: entry.description,
          }}
          initialPhotos={photos.map((photo) => ({
            id: photo.id,
            url: photoUrl(photo.blobPathname),
            smallUrl: smallPhotoUrl(photo.blobPathname),
            filename: photo.originalFilename,
            caption: photo.caption ?? "",
          }))}
          initialPolaroids={photos
            .slice(0, countPolaroids(photos.length, entry.polaroidCount))
            .map(({ id }) => id)}
          notice={notice}
        />

        <section className="border-t-2 border-ink/10 pt-4">
          <DeleteEntryButton entryId={entry.id} photoCount={photos.length} />
        </section>
      </main>
    </>
  );
}
