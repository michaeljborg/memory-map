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

/** Whether as many polaroids are picked as fit. If not, someone chose to have fewer. */
export function isFull({ photos, polaroids }: Selection): boolean {
  return polaroids.length >= Math.min(MAX_POLAROIDS, photos.length);
}

/** Adds photos. They fill up the polaroids, unless someone chose to have fewer. */
export function addToSelection(selection: Selection, added: PickedPhoto[]): Selection {
  const { polaroids } = selection;
  const photos = [...selection.photos, ...added];
  if (!isFull(selection)) return { photos, polaroids };
  return {
    photos,
    polaroids: fillPolaroids({ photos, polaroids }, MAX_POLAROIDS - polaroids.length),
  };
}

/** Removes a photo. The next photo takes its place as a polaroid, unless fewer were chosen. */
export function removeFromSelection(selection: Selection, id: string): Selection {
  const photos = selection.photos.filter((photo) => photo.id !== id);
  const polaroids = selection.polaroids.filter((other) => other !== id);
  if (!selection.polaroids.includes(id) || !isFull(selection)) return { photos, polaroids };
  return { photos, polaroids: fillPolaroids({ photos, polaroids }, 1) };
}

export function pickedPolaroids({ photos, polaroids }: Selection): PickedPhoto[] {
  return polaroids.flatMap((id) => photos.find((photo) => photo.id === id) ?? []);
}

/** The earliest day any of the photos was taken, as "YYYY-MM-DD". */
export function firstDay(photos: PickedPhoto[]): string | null {
  const times = photos.flatMap(({ info }) => info.takenAt ?? []).sort();
  return times[0]?.slice(0, 10) ?? null;
}
