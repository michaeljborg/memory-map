"use client";

import { useState } from "react";
import { MAX_POLAROIDS } from "@/lib/polaroids";
import { LineIcon } from "../../line-icon";
import { PhotoViewer } from "../../photo-viewer";
import { PhotoInput } from "../photo-input";
import type { Selection } from "../selection";
import type { EditorPhoto } from "./entry-editor";

/**
 * The photos of a date being edited, each with its description and a star for the polaroids. The
 * first one starred is the cover. They stay in place when starred, so nothing jumps.
 * Tapping one enlarges it on this page: a link to the photo would leave no way back when opened
 * from the home screen.
 */
export function PhotoFields({
  title,
  selection,
  onPick,
  onCaption,
  onAdd,
  onRemove,
  reading,
  notice,
}: {
  title: string;
  selection: Selection<EditorPhoto>;
  onPick: (ids: string[]) => void;
  onCaption: (id: string, caption: string) => void;
  onAdd: (files: File[]) => void;
  onRemove: (photo: EditorPhoto) => void;
  reading: boolean;
  notice: string | null;
}) {
  const [triedMore, setTriedMore] = useState(false);
  const [enlarged, setEnlarged] = useState<{ index: number; rect: DOMRect } | null>(null);
  const { photos, polaroids } = selection;
  const canPickMore = polaroids.length < MAX_POLAROIDS;

  function toggle(id: string) {
    const isPicked = polaroids.includes(id);
    setTriedMore(!isPicked && !canPickMore);
    if (isPicked) onPick(polaroids.filter((other) => other !== id));
    else if (canPickMore) onPick([...polaroids, id]);
  }

  return (
    <div role="group" aria-labelledby="photos" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3 text-sm font-semibold text-muted">
        <h2 id="photos" className="scroll-mt-4">
          Photos
        </h2>
        {photos.length > 0 && (
          <p aria-live="polite" className="text-right">
            {polaroids.length}/{Math.min(MAX_POLAROIDS, photos.length)} favourites
            {triedMore && !canPickMore && ", unstar one first"}
          </p>
        )}
      </div>
      {notice && <p className="notice">{notice}</p>}

      {photos.length > 0 && (
        <ul className="space-y-3">
          {photos.map((photo, i) => (
            <PhotoRow
              key={photo.id}
              photo={photo}
              number={i + 1}
              isPolaroid={polaroids.includes(photo.id)}
              isCover={polaroids[0] === photo.id}
              canPick={canPickMore}
              onToggle={() => toggle(photo.id)}
              onCaption={(caption) => onCaption(photo.id, caption)}
              onRemove={() => onRemove(photo)}
              onEnlarge={(rect) => setEnlarged({ index: i, rect })}
            />
          ))}
        </ul>
      )}
      <PhotoInput onPick={onAdd} disabled={reading} className="min-h-14 p-3 font-semibold">
        {reading ? "Reading photos…" : "+ Add photos"}
      </PhotoInput>

      {enlarged && (
        <PhotoViewer
          photos={photos}
          title={title}
          startIndex={enlarged.index}
          startRect={enlarged.rect}
          onClose={() => setEnlarged(null)}
        />
      )}
    </div>
  );
}

function PhotoRow({
  photo: { smallUrl, filename, caption },
  number,
  isPolaroid,
  isCover,
  canPick,
  onToggle,
  onCaption,
  onRemove,
  onEnlarge,
}: {
  photo: EditorPhoto;
  number: number;
  isPolaroid: boolean;
  isCover: boolean;
  /** Whether there's room for another polaroid. */
  canPick: boolean;
  onToggle: () => void;
  onCaption: (caption: string) => void;
  onRemove: () => void;
  /** Called with where the photo is on screen. */
  onEnlarge: (rect: DOMRect) => void;
}) {
  const [previewFailed, setPreviewFailed] = useState(false);

  return (
    <li className="flex items-center gap-2.5">
      <div className="relative h-22 w-22 shrink-0">
        <button
          type="button"
          onClick={(event) => onEnlarge(event.currentTarget.getBoundingClientRect())}
          disabled={previewFailed}
          aria-label={`Enlarge photo ${number}`}
          className="block h-full w-full cursor-pointer overflow-hidden rounded-xl bg-ink/10 disabled:cursor-default"
        >
          {previewFailed ? (
            // A format this browser can't display, such as HEIC in Chrome.
            <span className="block h-full p-1 pt-9 text-left text-[0.625rem] leading-tight break-all text-muted">
              {filename}
            </span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- private or local photos, not hosted images
            <img
              src={smallUrl}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setPreviewFailed(true)}
              className="h-full w-full object-cover"
            />
          )}
        </button>
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={isPolaroid}
          aria-label={`Photo ${number} is a favourite`}
          className={`absolute top-1 right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-ink/70 transition-transform after:absolute after:-inset-1 duration-200 ease-spring active:scale-90 motion-reduce:transition-none ${
            isPolaroid ? "text-gold [&_path]:fill-current" : canPick ? "text-white" : "text-white/50"
          }`}
        >
          <LineIcon>
            <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
          </LineIcon>
        </button>
        {isCover && (
          <span className="pointer-events-none absolute top-1.5 left-1 rounded-full bg-gold px-1.5 text-[0.6875rem] leading-5 font-semibold">
            Cover
          </span>
        )}
      </div>
      <textarea
        value={caption}
        onChange={(event) => onCaption(event.target.value)}
        rows={2}
        maxLength={2000}
        placeholder="Describe this photo"
        aria-label={`Photo ${number} description`}
        className="input h-22 min-w-0 flex-1 resize-none"
      />
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove photo ${number}`}
        className="-mr-1.5 flex h-10 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:text-coral-dark"
      >
        <LineIcon>
          <path d="M5 7h14M10 4h4M7 7l1 13h8l1-13" />
        </LineIcon>
      </button>
    </li>
  );
}
