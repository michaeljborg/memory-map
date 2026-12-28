"use client";

import { useState } from "react";
import { pickedStatus, PolaroidChoices } from "../polaroid-choices";
import { PhotoInput } from "../photo-input";
import { removeFromSelection, type Selection } from "../selection";

/** All the date's photos, to pick its polaroids from. */
export function PolaroidStep({
  selection,
  onChange,
  onAdd,
  busy,
  onBack,
  onNext,
}: {
  selection: Selection;
  onChange: (selection: Selection) => void;
  onAdd: (files: File[]) => void;
  busy: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  const [triedMore, setTriedMore] = useState(false);
  const { photos, polaroids } = selection;

  function change(next: Selection) {
    setTriedMore(false);
    onChange(next);
  }

  return (
    <>
      <PolaroidChoices
        photos={photos.map(({ id, previewUrl, file }) => ({
          id,
          src: previewUrl,
          label: file.name,
          filename: file.name,
        }))}
        picked={polaroids}
        onChange={(ids) => change({ photos, polaroids: ids })}
        onTriedMore={() => setTriedMore(true)}
        onRemove={(id) => {
          const removed = photos.find((photo) => photo.id === id);
          if (removed) URL.revokeObjectURL(removed.previewUrl);
          change(removeFromSelection(selection, id));
        }}
        disabled={busy}
        addTile={
          <PhotoInput onPick={onAdd} disabled={busy} className="aspect-square p-1 text-sm font-semibold">
            {busy ? "Reading…" : "+ Add"}
          </PhotoInput>
        }
      />
      <div className="sticky bottom-3 z-20 mt-5 flex items-center justify-between gap-2 rounded-[22px] bg-card p-3 pb-4 shadow-lg shadow-ink/20">
        <button type="button" onClick={onBack} className="btn-outline">
          Back
        </button>
        <p aria-live="polite" className="text-center text-sm font-semibold text-muted">
          {pickedStatus(polaroids.length, photos.length, triedMore)}
        </p>
        <button
          type="button"
          onClick={onNext}
          disabled={busy || polaroids.length === 0}
          className="btn-primary px-6"
        >
          Next
        </button>
      </div>
    </>
  );
}
