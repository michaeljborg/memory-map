"use client";

import { type ReactNode, useState } from "react";
import { MAX_POLAROIDS } from "@/lib/polaroids";

export type PolaroidChoice = { id: string; src: string; label: string; filename: string | null };

/** How many polaroids are picked, e.g. "3 picked, up to 5". */
export function pickedStatus(picked: number, photos: number): string {
  if (picked === 0) return "Pick at least 1";
  const max = Math.min(MAX_POLAROIDS, photos);
  return picked < max ? `${picked} picked, up to ${max}` : `${picked} picked`;
}

/** Photos to tap to pick a date's polaroids, numbered in the order they were picked. */
export function PolaroidChoices({
  photos,
  picked,
  onChange,
  onRemove,
  disabled,
  addTile,
}: {
  photos: PolaroidChoice[];
  /** Ids of the picked photos, cover first. */
  picked: string[];
  onChange: (picked: string[]) => void;
  /** Adds a remove button to each photo. */
  onRemove?: (id: string) => void;
  disabled: boolean;
  /** A last tile after the photos, for adding more. */
  addTile?: ReactNode;
}) {
  // Picks made here, as opposed to the ones that were already there to start with.
  const [tapped, setTapped] = useState<string[]>([]);
  const wanted = Math.min(MAX_POLAROIDS, photos.length);
  const isFull = picked.length >= wanted;

  function toggle(id: string) {
    if (picked.includes(id)) {
      onChange(picked.filter((other) => other !== id));
      return;
    }
    setTapped((current) => [...current, id]);
    if (!isFull) {
      onChange([...picked, id]);
      return;
    }
    // Swap it in for the last one that wasn't picked by hand, so tapping several keeps them all.
    const out = picked.findLast((other) => !tapped.includes(other)) ?? picked.at(-1);
    onChange(picked.map((other) => (other === out ? id : other)));
  }

  return (
    <div className="@container">
      <ul className="grid grid-cols-3 gap-3 @md:grid-cols-5">
        {photos.map((photo) => {
          const place = picked.indexOf(photo.id) + 1;
          return (
            <li key={photo.id} className="relative">
              <button
                type="button"
                onClick={() => toggle(photo.id)}
                disabled={disabled}
                aria-pressed={place > 0}
                aria-label={`${photo.label}${place > 0 ? `, picked as number ${place}` : ""}`}
                className={`relative block aspect-square w-full cursor-pointer overflow-hidden rounded-2xl bg-ink/10 disabled:cursor-default ${
                  place > 0 ? "ring-4 ring-coral" : ""
                }`}
              >
                {/* The name shows through for formats the browser can't display, such as HEIC in Chrome. */}
                <span className="absolute inset-0 p-1 text-left text-xs break-all text-muted">
                  {photo.filename}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element -- private or local photos, not hosted images */}
                <img
                  src={photo.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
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
              {onRemove && !disabled && (
                <button
                  type="button"
                  onClick={() => onRemove(photo.id)}
                  aria-label={`Remove ${photo.label}`}
                  className="absolute top-1.5 right-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-ink/80 text-sm text-white hover:bg-ink"
                >
                  ✕
                </button>
              )}
            </li>
          );
        })}
        {addTile && <li>{addTile}</li>}
      </ul>
    </div>
  );
}
