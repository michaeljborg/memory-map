"use client";

import { upload } from "@vercel/blob/client";
import exifr from "exifr";
import { useRef, useState } from "react";
import { addPhotos, type UploadedPhoto } from "../actions";

type Status = { name: string; state: "waiting" | "uploading" | "done" | "failed"; progress: number; error?: string };

const PARALLEL_UPLOADS = 3;

const TYPE_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  heic: "image/heic",
  heif: "image/heif",
  webp: "image/webp",
  gif: "image/gif",
};

function contentTypeOf(file: File): string {
  if (file.type) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return TYPE_BY_EXTENSION[ext] ?? "application/octet-stream";
}

function safeName(name: string): string {
  const cleaned = name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return (cleaned || "photo").slice(-80);
}

/** Reads the camera date and GPS position from the photo, when present. */
async function readPhotoInfo(file: File) {
  let takenAt: string | null = null;
  let latitude: number | null = null;
  let longitude: number | null = null;
  try {
    const tags = await exifr.parse(file, {
      pick: ["DateTimeOriginal", "CreateDate"],
      reviveValues: false,
    });
    const raw = tags?.DateTimeOriginal ?? tags?.CreateDate;
    const m = typeof raw === "string" ? raw.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/) : null;
    if (m) takenAt = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`;
  } catch {
    // No readable date: that's fine.
  }
  try {
    const gps = await exifr.gps(file);
    if (gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)) {
      latitude = gps.latitude;
      longitude = gps.longitude;
    }
  } catch {
    // No location: that's fine.
  }
  return { takenAt, latitude, longitude };
}

export function PhotoUploader({ entryId }: { entryId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);

  function update(index: number, patch: Partial<Status>) {
    setStatuses((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  async function uploadOne(file: File, index: number): Promise<{ filledDate: boolean; filledLocation: boolean } | null> {
    update(index, { state: "uploading" });
    try {
      const info = await readPhotoInfo(file);
      const blob = await upload(`entries/${entryId}/${safeName(file.name)}`, file, {
        access: "private",
        handleUploadUrl: "/api/upload",
        clientPayload: entryId,
        contentType: contentTypeOf(file),
        multipart: file.size > 10 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => update(index, { progress: Math.round(percentage) }),
      });
      const record: UploadedPhoto = { pathname: blob.pathname, originalFilename: file.name, ...info };
      // Save each photo as soon as it's uploaded, so closing the page mid-batch loses nothing finished.
      const result = await addPhotos(entryId, [record]);
      if (result.error) throw new Error(result.error);
      update(index, { state: "done", progress: 100 });
      return result;
    } catch (error) {
      update(index, { state: "failed", error: (error as Error).message });
      return null;
    }
  }

  async function handleFiles(files: File[]) {
    if (files.length === 0) return;
    setBusy(true);
    setNotes([]);
    setStatuses(files.map((f) => ({ name: f.name, state: "waiting", progress: 0 })));

    let next = 0;
    let filledDate = false;
    let filledLocation = false;
    async function worker() {
      while (next < files.length) {
        const index = next++;
        const result = await uploadOne(files[index], index);
        filledDate ||= Boolean(result?.filledDate);
        filledLocation ||= Boolean(result?.filledLocation);
      }
    }
    await Promise.all(Array.from({ length: Math.min(PARALLEL_UPLOADS, files.length) }, worker));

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
