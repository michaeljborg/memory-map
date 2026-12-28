import { upload } from "@vercel/blob/client";
import exifr from "exifr";
import { addPhotos } from "./actions";
import type { PickedPhoto } from "./selection";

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

export type PhotoInfo = {
  takenAt: string | null; // "YYYY-MM-DDTHH:mm:ss", camera local time
  latitude: number | null;
  longitude: number | null;
};

/** A photo to upload, with what's written on it if anything. */
export type NewPhoto = { file: File; caption?: string };

export type UploadUpdate = {
  state?: "uploading" | "done" | "failed";
  progress?: number;
  error?: string;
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
async function readPhotoInfo(file: File): Promise<PhotoInfo> {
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

/** Gets photos ready to show and upload. */
export function readPhotos(files: File[]): Promise<PickedPhoto[]> {
  return Promise.all(
    files.map(async (file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      info: await readPhotoInfo(file),
      caption: "",
    })),
  );
}

export type UploadOutcome = {
  /** The saved photos' ids, in the order the photos were given. Null for any that failed. */
  ids: (string | null)[];
  failed: number;
  filledDate: boolean;
  filledLocation: boolean;
};

/** Uploads photos to an existing entry, a few at a time. A failed photo doesn't stop the rest. */
export async function uploadPhotos(
  entryId: string,
  photos: NewPhoto[],
  onUpdate: (index: number, update: UploadUpdate) => void,
  /** Whether the photos' GPS may fill in the date's location if it's empty. */
  fillLocation = true,
): Promise<UploadOutcome> {
  const outcome: UploadOutcome = {
    ids: photos.map(() => null),
    failed: 0,
    filledDate: false,
    filledLocation: false,
  };

  async function uploadOne({ file, caption }: NewPhoto, index: number) {
    onUpdate(index, { state: "uploading" });
    try {
      const info = await readPhotoInfo(file);
      const blob = await upload(`entries/${entryId}/${safeName(file.name)}`, file, {
        access: "private",
        handleUploadUrl: "/api/upload",
        clientPayload: entryId,
        contentType: contentTypeOf(file),
        multipart: file.size > 10 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => onUpdate(index, { progress: Math.round(percentage) }),
      });
      // Save each photo as soon as it's uploaded, so closing the page mid-batch loses nothing finished.
      const result = await addPhotos(
        entryId,
        [{ pathname: blob.pathname, originalFilename: file.name, caption, ...info }],
        fillLocation,
      );
      if (result.error) throw new Error(result.error);
      outcome.ids[index] = result.ids[0] ?? null;
      outcome.filledDate ||= result.filledDate;
      outcome.filledLocation ||= result.filledLocation;
      onUpdate(index, { state: "done", progress: 100 });
    } catch (error) {
      outcome.failed++;
      onUpdate(index, { state: "failed", error: (error as Error).message });
    }
  }

  let next = 0;
  async function worker() {
    while (next < photos.length) {
      const index = next++;
      await uploadOne(photos[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL_UPLOADS, photos.length) }, worker));
  return outcome;
}
