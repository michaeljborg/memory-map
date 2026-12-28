import Link from "next/link";
import { notFound } from "next/navigation";
import { getEntry, photoUrl, smallPhotoUrl } from "@/lib/entries";
import { countPolaroids } from "@/lib/polaroids";
import { requireSignIn } from "@/lib/session";
import { Header } from "../../header";
import { updateEntry } from "../actions";
import { EntryForm } from "../entry-form";
import { DeleteEntryButton } from "./delete-entry-button";
import { PhotoGrid } from "./photo-grid";
import { PhotoUploader } from "./photo-uploader";

export default async function EntryPage({ params, searchParams }: PageProps<"/entries/[id]">) {
  await requireSignIn();
  const { id } = await params;
  const data = await getEntry(id);
  if (!data) notFound();
  const { entry, photos } = data;
  // Set by the new-date form: how many of its photos didn't upload, and whether its polaroid
  // picks weren't saved, so they need picking again.
  const query = await searchParams;
  const failed = Number(query.failed) || 0;
  const startChoosing = query.choose === "1" && photos.length > 1;

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 p-4">
        <div>
          {/* A long title wraps beside the button, which stays level with its first line. */}
          <div className="mb-2 flex items-start justify-between gap-3">
            <h1 className="title min-w-0 break-words">{entry.title}</h1>
            <Link href="/" className="btn-secondary btn-small w-32">
              ← All dates
            </Link>
          </div>
          {entry.latitude != null && entry.longitude != null && (
            <p className="text-xs text-muted">
              📍 Map position {entry.latitude.toFixed(5)}, {entry.longitude.toFixed(5)} (from photo GPS)
            </p>
          )}
        </div>

        <section>
          {/* Remount when the stored day changes (e.g. filled from photos) so the form shows it. */}
          <EntryForm
            key={entry.dateOn ?? "no-day"}
            action={updateEntry.bind(null, entry.id)}
            values={{
              title: entry.title,
              placeName: entry.placeName,
              dateOn: entry.dateOn,
              description: entry.description,
            }}
            submitLabel="Save details"
          />
        </section>

        <section id="photos" className="scroll-mt-4 space-y-3">
          <h2 className="title text-2xl">
            Photos{" "}
            <span className="font-display text-xl font-semibold text-muted">{photos.length}</span>
          </h2>
          {failed > 0 && (
            <p className="notice">
              {failed === 1 ? "1 photo" : `${failed} photos`} didn&apos;t upload. The date is saved,
              so just add what&apos;s missing here.
            </p>
          )}
          {startChoosing && (
            <p className="notice">Your favourites weren&apos;t saved. Choose them again below.</p>
          )}
          <PhotoUploader entryId={entry.id} />
          {photos.length > 0 && (
            <PhotoGrid
              entryId={entry.id}
              title={entry.title}
              polaroidCount={countPolaroids(photos.length, entry.polaroidCount)}
              startChoosing={startChoosing}
              photos={photos.map((photo) => ({
                id: photo.id,
                url: photoUrl(photo.blobPathname),
                smallUrl: smallPhotoUrl(photo.blobPathname),
                caption: photo.caption,
                takenAt: photo.takenAt,
                hasLocation: photo.latitude != null && photo.longitude != null,
                originalFilename: photo.originalFilename,
              }))}
            />
          )}
        </section>

        <section className="border-t-2 border-ink/10 pt-4">
          <DeleteEntryButton entryId={entry.id} photoCount={photos.length} />
        </section>
      </main>
    </>
  );
}
