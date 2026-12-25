"use client";

import { useRef, useState } from "react";
import { PolaroidButton } from "../../polaroid-pile";
import { pickedStatus, PolaroidChoices } from "../polaroid-choices";
import { PhotoInput } from "./photo-input";
import { pickedPolaroids, removeFromSelection, type Selection } from "./selection";

/** The date's polaroids side by side, each with a description, and all its photos to pick from. */
export function PolaroidStep({
  selection,
  onChange,
  onAdd,
  busy,
}: {
  selection: Selection;
  onChange: (selection: Selection) => void;
  onAdd: (files: File[]) => void;
  busy: boolean;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const description = useRef<HTMLInputElement>(null);
  const { photos, polaroids } = selection;
  const picked = pickedPolaroids(selection);
  // The description box is always for one of them: the cover, until another is tapped.
  const activeIndex = Math.max(0, picked.findIndex(({ id }) => id === activeId));
  const active = picked.at(activeIndex);

  function setCaption(id: string, caption: string) {
    onChange({
      polaroids,
      photos: photos.map((photo) => (photo.id === id ? { ...photo, caption } : photo)),
    });
  }

  function pick(ids: string[]) {
    const added = ids.find((id) => !polaroids.includes(id));
    if (added) setActiveId(added);
    onChange({ photos, polaroids: ids });
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 md:gap-6">
      {active && (
        <div className="self-start md:sticky md:top-4">
          <ul className="mx-auto flex max-w-64 flex-wrap justify-center gap-3 md:max-w-none">
            {picked.map((photo, i) => (
              <li key={photo.id} className="w-[calc((100%-1.5rem)/3)] animate-polaroid motion-reduce:animate-none">
                <PolaroidButton
                  url={photo.previewUrl}
                  caption={photo.caption}
                  label={`Describe photo ${i + 1}`}
                  isActive={i === activeIndex}
                  onTap={() => {
                    setActiveId(photo.id);
                    description.current?.focus();
                  }}
                />
              </li>
            ))}
          </ul>
          <div className="mt-3 mb-1 flex min-h-8 items-center justify-between gap-3">
            <label htmlFor="caption" className="text-sm font-semibold text-muted">
              Photo {activeIndex + 1} description
            </label>
            {activeIndex > 0 && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    photos,
                    polaroids: [active.id, ...polaroids.filter((id) => id !== active.id)],
                  })
                }
                className="cursor-pointer py-1 text-sm font-semibold underline"
              >
                Make cover
              </button>
            )}
          </div>
          <input
            ref={description}
            id="caption"
            autoComplete="off"
            enterKeyHint={activeIndex < picked.length - 1 ? "next" : "done"}
            maxLength={200}
            value={active.caption}
            onChange={(event) => setCaption(active.id, event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              // On to the next photo, so all of them can be described in one go.
              const next = picked[activeIndex + 1];
              if (next) setActiveId(next.id);
              else event.currentTarget.blur();
            }}
            // Room for the bar at the bottom of the screen.
            className="input scroll-mb-28"
          />
        </div>
      )}

      <div className="space-y-3 md:col-start-2">
        <p aria-live="polite" className="text-sm font-semibold text-muted">
          {pickedStatus(polaroids.length, photos.length)}
        </p>
        <PolaroidChoices
          photos={photos.map(({ id, previewUrl, file }) => ({
            id,
            src: previewUrl,
            label: file.name,
            filename: file.name,
          }))}
          picked={polaroids}
          onChange={pick}
          onRemove={(id) => {
            const removed = photos.find((photo) => photo.id === id);
            if (removed) URL.revokeObjectURL(removed.previewUrl);
            onChange(removeFromSelection(selection, id));
          }}
          disabled={busy}
          addTile={
            <PhotoInput onPick={onAdd} disabled={busy} className="aspect-square p-1 text-sm font-semibold">
              {busy ? "Reading…" : "+ Add"}
            </PhotoInput>
          }
        />
      </div>
    </div>
  );
}
