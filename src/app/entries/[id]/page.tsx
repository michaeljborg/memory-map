import Link from "next/link";
import { notFound } from "next/navigation";
import { getEntry, photoUrl } from "@/lib/entries";
import { MAX_POLAROIDS } from "@/lib/polaroids";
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
  // Set by the new-date form: how many of its photos didn't upload, and whether to pick polaroids.
  const query = await searchParams;
  const failed = Number(query.failed) || 0;
  const startChoosing = query.choose === "1" && photos.length > MAX_POLAROIDS;

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 p-4">
        <div>
          <Link href="/" className="text-sm text-stone-600 hover:text-stone-800">
            ← All dates
          </Link>
          <h1 className="mt-1 text-xl font-semibold">{entry.title}</h1>
          {entry.latitude != null && entry.longitude != null && (
            <p className="text-xs text-stone-600">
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
          <h2 className="text-lg font-semibold">
            Photos <span className="text-stone-600">({photos.length})</span>
          </h2>
          {failed > 0 && (
            <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900">
              {failed === 1 ? "1 photo" : `${failed} photos`} didn&apos;t upload. The date is saved,
              so just add what&apos;s missing here.
            </p>
          )}
          <PhotoUploader entryId={entry.id} />
          {photos.length > 0 && (
            <PhotoGrid
              entryId={entry.id}
              startChoosing={startChoosing}
              photos={photos.map((photo) => ({
                id: photo.id,
                src: photoUrl(photo.blobPathname),
                caption: photo.caption,
                takenAt: photo.takenAt,
                hasLocation: photo.latitude != null && photo.longitude != null,
                originalFilename: photo.originalFilename,
              }))}
            />
          )}
        </section>

        <section className="border-t border-violet-300 pt-4">
          <DeleteEntryButton entryId={entry.id} photoCount={photos.length} />
        </section>
      </main>
    </>
  );
}
