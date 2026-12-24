"use client";

import { useRef, useState } from "react";
import { uploadPhotos } from "../photo-upload";

type Status = { name: string; state: "waiting" | "uploading" | "done" | "failed"; progress: number; error?: string };

export function PhotoUploader({ entryId }: { entryId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);

  function update(index: number, patch: Partial<Status>) {
    setStatuses((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  async function handleFiles(files: File[]) {
    if (files.length === 0) return;
    setBusy(true);
    setNotes([]);
    setStatuses(files.map((f) => ({ name: f.name, state: "waiting", progress: 0 })));

    const { filledDate, filledLocation } = await uploadPhotos(entryId, files, update);

    const newNotes: string[] = [];
    if (filledDate) newNotes.push("The day was filled in from the photos.");
    if (filledLocation) newNotes.push("The map position was taken from the photos' GPS.");
    setNotes(newNotes);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  const done = statuses.filter((s) => s.state === "done").length;
  const failed = statuses.filter((s) => s.state === "failed").length;

  return (
    <div className="rounded-xl border border-dashed border-stone-300 bg-white p-4">
      <label className="btn-primary cursor-pointer">
        {busy ? "Uploading…" : "Add photos"}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          disabled={busy}
          className="sr-only"
          onChange={(e) => handleFiles(Array.from(e.target.files ?? []))}
        />
      </label>
      <p className="mt-2 text-xs text-stone-500">
        Full-size photos up to 50 MB each. You can pick many at once.
      </p>

      {statuses.length > 0 && (
        <div className="mt-3 text-sm">
          <p className="text-stone-600">
            {done} of {statuses.length} uploaded{failed > 0 && `, ${failed} failed`}
          </p>
          <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">
            {statuses.map((s, i) => (
              <li key={i} className="flex justify-between gap-2">
                <span className="truncate">{s.name}</span>
                <span
                  className={
                    s.state === "failed" ? "text-red-600" : s.state === "done" ? "text-green-700" : "text-stone-500"
                  }
                  title={s.error}
                >
                  {s.state === "uploading" ? `${s.progress}%` : s.state === "failed" ? `failed: ${s.error}` : s.state}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {notes.map((note) => (
        <p key={note} className="mt-2 text-sm text-green-700">
          {note}
        </p>
      ))}
    </div>
  );
}
