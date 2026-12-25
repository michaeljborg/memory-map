import { MAX_POLAROIDS } from "@/lib/polaroids";
import type { PhotoInfo } from "../photo-upload";

export type PickedPhoto = {
  id: string;
  file: File;
  previewUrl: string;
  info: PhotoInfo;
  caption: string;
};

/** The new date's photos, and the ids of those picked as polaroids, cover first. */
export type Selection = { photos: PickedPhoto[]; polaroids: string[] };

/** Fills `count` more polaroid places with the first photos that aren't picked yet. */
function fillPolaroids({ photos, polaroids }: Selection, count: number): string[] {
  const others = photos.map(({ id }) => id).filter((id) => !polaroids.includes(id));
  return [...polaroids, ...others.slice(0, count)];
}

export function addToSelection({ photos, polaroids }: Selection, added: PickedPhoto[]): Selection {
  const all = [...photos, ...added];
  return {
    photos: all,
    polaroids: fillPolaroids({ photos: all, polaroids }, MAX_POLAROIDS - polaroids.length),
  };
}

/** Removes a photo. If it was a polaroid, the next photo becomes one instead. */
export function removeFromSelection({ photos, polaroids }: Selection, id: string): Selection {
  const left = photos.filter((photo) => photo.id !== id);
  if (!polaroids.includes(id)) return { photos: left, polaroids };
  const kept = polaroids.filter((other) => other !== id);
  return { photos: left, polaroids: fillPolaroids({ photos: left, polaroids: kept }, 1) };
}

export function pickedPolaroids({ photos, polaroids }: Selection): PickedPhoto[] {
  return polaroids.flatMap((id) => photos.find((photo) => photo.id === id) ?? []);
}

/** The earliest day any of the photos was taken, as "YYYY-MM-DD". */
export function firstDay(photos: PickedPhoto[]): string | null {
  const times = photos.flatMap(({ info }) => info.takenAt ?? []).sort();
  return times[0]?.slice(0, 10) ?? null;
}
