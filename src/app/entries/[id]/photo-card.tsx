"use client";

import { useState, useTransition } from "react";
import { deletePhoto, updateCaption } from "../actions";

type Props = {
  id: string;
  smallUrl: string;
  caption: string | null;
  takenAt: string | null;
  hasLocation: boolean;
  originalFilename: string | null;
  /** Shown on the photo, e.g. "Cover". */
  badge: string | null;
  /** Called with where the photo is on screen. */
  onEnlarge: (rect: DOMRect) => void;
};

export function PhotoCard({
  id,
  smallUrl,
  caption,
  takenAt,
  hasLocation,
  originalFilename,
  badge,
  onEnlarge,
}: Props) {
  const [saved, setSaved] = useState(caption ?? "");
  const [draft, setDraft] = useState(caption ?? "");
  const [previewFailed, setPreviewFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function saveCaption() {
    if (draft.trim() === saved.trim()) return;
    startTransition(async () => {
      await updateCaption(id, draft);
      setSaved(draft);
    });
  }

  function remove() {
    if (!confirm("Delete this photo? This can't be undone.")) return;
    startTransition(() => deletePhoto(id));
  }

  const name = saved || originalFilename || "Photo";
  const when = takenAt
    ? // Stored as camera wall-clock time ("2026-12-15 19:30:00"); show it as-is.
      new Date(takenAt.replace(" ", "T") + "Z").toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC",
      })
    : null;

  return (
    <div className={`card overflow-hidden ${pending ? "opacity-60" : ""}`}>
      <button
        type="button"
        onClick={(event) => onEnlarge(event.currentTarget.getBoundingClientRect())}
        disabled={previewFailed}
        aria-label={previewFailed ? undefined : `Enlarge ${name}`}
        className="relative block aspect-square w-full cursor-pointer bg-ink/10 disabled:cursor-default"
      >
        {badge && (
          <span
            className={`absolute top-2 left-2 rounded-full px-2.5 py-1 text-xs font-semibold ${
              badge === "Cover" ? "bg-gold text-ink" : "bg-ink text-white"
            }`}
          >
            {badge}
          </span>
        )}
        {previewFailed ? (
          <span className="flex h-full items-center justify-center p-2 text-center text-xs text-muted">
            This browser can&apos;t preview {originalFilename ?? "this photo"} (likely HEIC). It&apos;s saved.
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- private photos are served by our own route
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
      <div className="space-y-2 p-2.5">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={saveCaption}
          rows={2}
          placeholder="Add a caption…"
          aria-label="Caption"
          className="input"
        />
        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            {when ?? "No date"} · {hasLocation ? "📍 GPS" : "no GPS"}
          </span>
          <button type="button" onClick={remove} disabled={pending} className="btn-danger">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
