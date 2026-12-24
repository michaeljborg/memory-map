"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useState } from "react";
import { MAX_POLAROIDS } from "@/lib/polaroids";
import { formatDay } from "../../format";
import { createEntry, type FormState } from "../actions";
import { EntryForm } from "../entry-form";
import { type PhotoInfo, readPhotoInfo, uploadPhotos } from "../photo-upload";

type PickedPhoto = { id: string; file: File; previewUrl: string; info: PhotoInfo };

/** The earliest day any of the photos was taken, as "YYYY-MM-DD". */
function firstDay(photos: PickedPhoto[]): string | null {
  const times = photos.flatMap(({ info }) => info.takenAt ?? []).sort();
  return times[0]?.slice(0, 10) ?? null;
}

export function NewEntryForm() {
  const router = useRouter();
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [reading, setReading] = useState(false);
  const [uploaded, setUploaded] = useState<number | null>(null);
  const saving = uploaded !== null;
  const day = firstDay(photos);

  async function pick(files: File[]) {
    if (files.length === 0) return;
    setReading(true);
    const picked = await Promise.all(
      files.map(async (file) => ({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        info: await readPhotoInfo(file),
      })),
    );
    setPhotos((current) => [...current, ...picked]);
    setReading(false);
  }

  function remove(photo: PickedPhoto) {
    URL.revokeObjectURL(photo.previewUrl);
    setPhotos((current) => current.filter(({ id }) => id !== photo.id));
  }

  async function save(state: FormState, formData: FormData): Promise<FormState> {
    let entryId: string;
    try {
      const created = await createEntry(state, formData);
      if (!created?.id) return created;
      entryId = created.id;
    } catch (error) {
      unstable_rethrow(error); // e.g. signed out: let Next.js go to the login page
      return { error: "Couldn't save the date. Check your connection and try again." };
    }

    setUploaded(0);
    const { failed } = await uploadPhotos(
      entryId,
      photos.map(({ file }) => file),
      (_index, { state }) => {
        if (state === "done") setUploaded((count) => (count ?? 0) + 1);
      },
    );
    // The date exists now, so any failed photos are retried from its own page.
    // With more photos than polaroids, it opens ready to pick them.
    const query = new URLSearchParams();
    if (failed > 0) query.set("failed", String(failed));
    if (photos.length - failed > MAX_POLAROIDS) query.set("choose", "1");
    router.push(`/entries/${entryId}${query.size > 0 ? `?${query}#photos` : ""}`);
    return undefined;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-dashed border-stone-400 bg-white p-4">
        <label
          className={`btn-secondary focus-within:ring-2 focus-within:ring-rose-400 ${
            saving || reading ? "opacity-60" : "cursor-pointer"
          }`}
        >
          {reading ? "Reading photos…" : photos.length > 0 ? "Add more photos" : "Add photos"}
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={saving || reading}
            className="sr-only"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = ""; // so the same photo can be picked again after removing it
              pick(files);
            }}
          />
        </label>
        <p className="mt-2 text-sm text-stone-600">
          {photos.length === 0
            ? "Optional. If your photos know when they were taken, we'll fill in the day for you."
            : [
                `${photos.length} ${photos.length === 1 ? "photo" : "photos"}`,
                day ? `taken ${formatDay(day)}` : "no day found",
                photos.some(({ info }) => info.latitude !== null) ? "location found" : "no location found",
              ].join(" · ")}
        </p>

        {photos.length > MAX_POLAROIDS && (
          <p className="mt-1 text-sm text-stone-600">
            After saving, you&apos;ll pick which {MAX_POLAROIDS} show as polaroids.
          </p>
        )}

        {photos.length > 0 && (
          <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {photos.map((photo) => (
              <li key={photo.id} className="relative aspect-square overflow-hidden rounded-lg bg-stone-200">
                {/* The name shows through for formats the browser can't display, such as HEIC in Chrome. */}
                <span className="absolute inset-0 p-1 text-xs break-all text-stone-600">
                  {photo.file.name}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image */}
                <img
                  src={photo.previewUrl}
                  alt=""
                  decoding="async"
                  onError={(event) => {
                    event.currentTarget.hidden = true;
                  }}
                  className="relative h-full w-full object-cover"
                />
                {!saving && (
                  <button
                    type="button"
                    onClick={() => remove(photo)}
                    aria-label={`Remove ${photo.file.name}`}
                    className="absolute top-1 right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-sm text-white hover:bg-black/80"
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <EntryForm
        action={save}
        suggestedDay={day}
        disabled={reading}
        submitLabel="Create date"
        pendingLabel={
          saving && photos.length > 0 ? `Uploading photos… ${uploaded} of ${photos.length}` : undefined
        }
      />
    </div>
  );
}
