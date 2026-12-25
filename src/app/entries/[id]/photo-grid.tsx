"use client";

import { useState, useTransition } from "react";
import { MAX_POLAROIDS } from "@/lib/polaroids";
import { setPolaroids } from "../actions";
import { PhotoCard } from "./photo-card";

export type GridPhoto = {
  id: string;
  src: string;
  caption: string | null;
  takenAt: string | null;
  hasLocation: boolean;
  originalFilename: string | null;
};

/** All of a date's photos, with a mode for picking which ones are its polaroids. */
export function PhotoGrid({
  entryId,
  photos,
  startChoosing,
}: {
  entryId: string;
  photos: GridPhoto[];
  startChoosing: boolean;
}) {
  const [choosing, setChoosing] = useState(startChoosing);

  if (choosing) {
    return <PolaroidPicker entryId={entryId} photos={photos} onDone={() => setChoosing(false)} />;
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {photos.length > MAX_POLAROIDS
            ? `${MAX_POLAROIDS} of these show as polaroids on your path.`
            : "These show as polaroids on your path."}
        </p>
        {photos.length > 1 && (
          <button type="button" onClick={() => setChoosing(true)} className="btn-secondary btn-small">
            Choose polaroids
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo, i) => (
          <PhotoCard
            key={photo.id}
            {...photo}
            badge={i === 0 ? "Cover" : i < MAX_POLAROIDS ? `Polaroid ${i + 1}` : null}
          />
        ))}
      </div>
    </>
  );
}

function PolaroidPicker({
  entryId,
  photos,
  onDone,
}: {
  entryId: string;
  photos: GridPhoto[];
  onDone: () => void;
}) {
  const [picked, setPicked] = useState(() => photos.slice(0, MAX_POLAROIDS).map(({ id }) => id));
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const wanted = Math.min(MAX_POLAROIDS, photos.length);
  const isFull = picked.length >= wanted;

  function toggle(id: string) {
    setPicked((current) =>
      current.includes(id) ? current.filter((other) => other !== id) : [...current, id],
    );
  }

  function save() {
    setError(null);
    startSaving(async () => {
      try {
        const result = await setPolaroids(entryId, picked);
        if (result.error) setError(result.error);
        else onDone();
      } catch {
        setError("Couldn't save. Check your connection and try again.");
      }
    });
  }

  return (
    <>
      <p className="text-sm text-muted">
        Tap photos to pick them, in the order you want. Number 1 is the cover.
        {isFull && photos.length > wanted && " To swap one, tap it to unpick it first."}
      </p>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {photos.map((photo, i) => {
          const place = picked.indexOf(photo.id) + 1;
          return (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => toggle(photo.id)}
                disabled={saving || (isFull && place === 0)}
                aria-pressed={place > 0}
                aria-label={`${photo.caption || photo.originalFilename || `Photo ${i + 1}`}${
                  place > 0 ? `, picked as number ${place}` : ""
                }`}
                className={`relative block aspect-square w-full cursor-pointer overflow-hidden rounded-2xl bg-ink/10 disabled:cursor-default ${
                  place > 0 ? "ring-4 ring-coral" : isFull ? "opacity-50" : ""
                }`}
              >
                {/* The name shows through for formats the browser can't display, such as HEIC in Chrome. */}
                <span className="absolute inset-0 p-1 text-left text-xs break-all text-muted">
                  {photo.originalFilename}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element -- private photos are served by our own route */}
                <img
                  src={photo.src}
                  alt=""
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.hidden = true;
                  }}
                  className="relative h-full w-full object-cover"
                />
                {place > 0 && (
                  <span className="absolute top-1.5 left-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-coral font-display font-semibold text-white">
                    {place}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-card p-3 pb-4 shadow-lg shadow-ink/20">
        <p aria-live="polite" className={`text-sm ${error ? "text-coral-dark" : "text-muted"}`}>
          {error ??
            `${picked.length} of ${wanted} picked${
              picked.length > 0 && !isFull ? ". The next photos fill the rest." : ""
            }`}
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={onDone} disabled={saving} className="btn-outline btn-small">
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || picked.length === 0}
            aria-busy={saving}
            className="btn-primary btn-small"
          >
            {saving ? "Saving…" : "Save polaroids"}
          </button>
        </div>
      </div>
    </>
  );
}
