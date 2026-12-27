"use client";

import { useState, useTransition } from "react";
import { MAX_POLAROIDS } from "@/lib/polaroids";
import { setPolaroids } from "../actions";
import { PhotoViewer } from "../../photo-viewer";
import { pickedStatus, PolaroidChoices } from "../polaroid-choices";
import { PhotoCard } from "./photo-card";

export type GridPhoto = {
  id: string;
  url: string;
  smallUrl: string;
  caption: string | null;
  takenAt: string | null;
  hasLocation: boolean;
  originalFilename: string | null;
};

/**
 * All of a date's photos, with a mode for picking which ones are its polaroids. Tapping one enlarges
 * it on this page: a link to the photo would leave no way back when opened from the home screen.
 */
export function PhotoGrid({
  entryId,
  title,
  photos,
  polaroidCount,
  startChoosing,
}: {
  entryId: string;
  title: string;
  photos: GridPhoto[];
  /** How many of the first photos are its polaroids. */
  polaroidCount: number;
  startChoosing: boolean;
}) {
  const [choosing, setChoosing] = useState(startChoosing);
  const [enlarged, setEnlarged] = useState<{ index: number; rect: DOMRect } | null>(null);

  if (choosing) {
    return (
      <PolaroidPicker
        entryId={entryId}
        photos={photos}
        polaroidCount={polaroidCount}
        onDone={() => setChoosing(false)}
      />
    );
  }

  return (
    <>
      {photos.length > 1 && (
        <button type="button" onClick={() => setChoosing(true)} className="btn-secondary btn-small">
          Choose favourites
        </button>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo, i) => (
          <PhotoCard
            key={photo.id}
            {...photo}
            onEnlarge={(rect) => setEnlarged({ index: i, rect })}
            badge={i === 0 ? "Cover" : i < polaroidCount ? String(i + 1) : null}
          />
        ))}
      </div>
      {enlarged && (
        <PhotoViewer
          photos={photos}
          title={title}
          startIndex={enlarged.index}
          startRect={enlarged.rect}
          onClose={() => setEnlarged(null)}
        />
      )}
    </>
  );
}

function PolaroidPicker({
  entryId,
  photos,
  polaroidCount,
  onDone,
}: {
  entryId: string;
  photos: GridPhoto[];
  polaroidCount: number;
  onDone: () => void;
}) {
  const [picked, setPicked] = useState(() => photos.slice(0, polaroidCount).map(({ id }) => id));
  const [triedMore, setTriedMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  function save() {
    setError(null);
    startSaving(async () => {
      try {
        const isFull = picked.length >= Math.min(MAX_POLAROIDS, photos.length);
        const result = await setPolaroids(entryId, picked, isFull);
        if (result.error) setError(result.error);
        else onDone();
      } catch {
        setError("Couldn't save. Check your connection and try again.");
      }
    });
  }

  return (
    <>
      <PolaroidChoices
        photos={photos.map((photo, i) => ({
          id: photo.id,
          src: photo.smallUrl,
          label: photo.caption || photo.originalFilename || `Photo ${i + 1}`,
          filename: photo.originalFilename,
        }))}
        picked={picked}
        onChange={(ids) => {
          setTriedMore(false);
          setPicked(ids);
        }}
        onTriedMore={() => setTriedMore(true)}
        disabled={saving}
      />
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-card p-3 pb-4 shadow-lg shadow-ink/20">
        <p aria-live="polite" className={`text-sm ${error ? "text-coral-dark" : "text-muted"}`}>
          {error ?? pickedStatus(picked.length, photos.length, triedMore)}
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
            {saving ? "Saving…" : "Save favourites"}
          </button>
        </div>
      </div>
    </>
  );
}
