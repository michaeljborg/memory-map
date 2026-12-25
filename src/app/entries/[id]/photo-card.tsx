"use client";

import { useState, useTransition } from "react";
import { deletePhoto, updateCaption } from "../actions";

type Props = {
  id: string;
  src: string;
  caption: string | null;
  takenAt: string | null;
  hasLocation: boolean;
  originalFilename: string | null;
  /** Shown on the photo, e.g. "Cover". */
  badge: string | null;
};

export function PhotoCard({ id, src, caption, takenAt, hasLocation, originalFilename, badge }: Props) {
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
      <a href={src} target="_blank" rel="noreferrer" className="relative block aspect-square bg-ink/10">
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
            src={src}
            alt={saved || originalFilename || "Photo"}
            loading="lazy"
            onError={() => setPreviewFailed(true)}
            className="h-full w-full object-cover"
          />
        )}
      </a>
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
