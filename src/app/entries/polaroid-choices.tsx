"use client";

import type { ReactNode } from "react";
import { MAX_POLAROIDS } from "@/lib/polaroids";
import { LineIcon } from "../line-icon";

export type PolaroidChoice = { id: string; src: string; label: string; filename: string | null };

/** How many polaroids are picked, e.g. "3 of 5 picked". */
export function pickedStatus(picked: number, photos: number, triedMore: boolean): string {
  if (picked === 0) return "Pick at least 1";
  if (triedMore) return "Unpick one first";
  return `${picked} of ${Math.min(MAX_POLAROIDS, photos)} picked`;
}

/** Photos to tap to pick a date's polaroids, numbered in the order they were picked. */
export function PolaroidChoices({
  photos,
  picked,
  onChange,
  onTriedMore,
  onRemove,
  disabled,
  addTile,
}: {
  photos: PolaroidChoice[];
  /** Ids of the picked photos, cover first. */
  picked: string[];
  onChange: (picked: string[]) => void;
  /** Called when a photo is tapped while no more can be picked. */
  onTriedMore: () => void;
  /** Adds a remove button to the photos that aren't picked. */
  onRemove?: (id: string) => void;
  disabled: boolean;
  /** A last tile after the photos, for adding more. */
  addTile?: ReactNode;
}) {
  const isFull = picked.length >= MAX_POLAROIDS;

  function toggle(id: string) {
    if (picked.includes(id)) onChange(picked.filter((other) => other !== id));
    else if (isFull) onTriedMore();
    else onChange([...picked, id]);
  }

  return (
    <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3">
      {photos.map((photo) => {
        const place = picked.indexOf(photo.id) + 1;
        const isPicked = place > 0;
        return (
          <li key={photo.id} className="relative">
            <button
              type="button"
              onClick={() => toggle(photo.id)}
              disabled={disabled}
              aria-pressed={isPicked}
              aria-label={`${photo.label}${isPicked ? `, picked as number ${place}` : ""}`}
              className={`relative block aspect-square w-full cursor-pointer overflow-hidden rounded-2xl bg-ink/10 transition-opacity disabled:cursor-default ${
                isPicked ? "ring-4 ring-coral" : isFull ? "opacity-45" : ""
              }`}
            >
              {/* The name shows through for formats the browser can't display, such as HEIC in Chrome. */}
              <span className="absolute inset-0 p-1 pr-9 text-left text-xs break-all text-muted">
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
              <span
                className={`absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white font-display font-semibold text-white shadow-sm shadow-ink/40 ${
                  isPicked ? "bg-coral" : "bg-ink/25"
                }`}
              >
                {isPicked && place}
              </span>
            </button>
            {place === 1 && (
              <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded-full bg-gold px-2 py-1 text-[0.6875rem] leading-4 font-semibold sm:text-xs">
                Cover
              </span>
            )}
            {place > 1 && !disabled && (
              <button
                type="button"
                onClick={() => onChange([photo.id, ...picked.filter((id) => id !== photo.id)])}
                aria-label={`Make ${photo.label} the cover`}
                // The ::after makes it easier to hit, short of the middle of the photo.
                className="absolute bottom-1.5 left-1.5 cursor-pointer rounded-full bg-ink/75 px-2 py-1 text-[0.6875rem] leading-4 font-semibold whitespace-nowrap text-white after:absolute after:-inset-1.5 hover:bg-ink sm:text-xs"
              >
                Make cover
              </button>
            )}
            {onRemove && !isPicked && !disabled && (
              <button
                type="button"
                onClick={() => onRemove(photo.id)}
                aria-label={`Remove ${photo.label}`}
                className="absolute right-1.5 bottom-1.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-ink/75 text-white hover:bg-ink"
              >
                <LineIcon>
                  <path d="M5 7h14M10 4h4M7 7l1 13h8l1-13" />
                </LineIcon>
              </button>
            )}
          </li>
        );
      })}
      {addTile && <li>{addTile}</li>}
    </ul>
  );
}
