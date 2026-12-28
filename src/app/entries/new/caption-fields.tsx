"use client";

import type { PickedPhoto } from "../selection";

/** The date's polaroids, each with its description beside it. */
export function CaptionFields({
  photos,
  onChange,
}: {
  photos: PickedPhoto[];
  onChange: (id: string, caption: string) => void;
}) {
  if (photos.length === 0) return null;

  return (
    <fieldset>
      <legend className="label">Favourites</legend>
      <ul className="space-y-2.5">
        {photos.map(({ id, previewUrl, caption }, i) => (
          <li key={id} className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local photo */}
            <img
              src={previewUrl}
              alt=""
              decoding="async"
              className="h-16 w-16 shrink-0 rounded-xl bg-ink/10 object-cover"
            />
            <input
              value={caption}
              onChange={(event) => onChange(id, event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                event.preventDefault(); // or it would create the date
                // On to the next photo, so all of them can be described in one go.
                const next = event.currentTarget.closest("li")?.nextElementSibling?.querySelector("input");
                if (next) next.focus();
                else event.currentTarget.blur();
              }}
              enterKeyHint={i < photos.length - 1 ? "next" : "done"}
              autoComplete="off"
              maxLength={200}
              aria-label={`Photo ${i + 1} description`}
              placeholder="Describe this photo"
              className="input"
            />
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
