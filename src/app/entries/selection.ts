import { formatLocation } from "@/lib/location";
import { MAX_POLAROIDS } from "@/lib/polaroids";
import type { PhotoInfo } from "./photo-upload";

export type PickedPhoto = {
  id: string;
  file: File;
  previewUrl: string;
  info: PhotoInfo;
  caption: string;
};

/** A date's photos, and the ids of those picked as polaroids, cover first. */
export type Selection<T extends { id: string } = PickedPhoto> = { photos: T[]; polaroids: string[] };

/** Whether as many polaroids are picked as fit. If not, someone chose to have fewer. */
export function isFull<T extends { id: string }>({ photos, polaroids }: Selection<T>): boolean {
  return polaroids.length >= Math.min(MAX_POLAROIDS, photos.length);
}

/** Adds photos. While they all fit as polaroids they're all picked, unless someone chose fewer. */
export function addToSelection<T extends { id: string }>(
  selection: Selection<T>,
  added: T[],
): Selection<T> {
  const photos = [...selection.photos, ...added];
  const pickAll = photos.length <= MAX_POLAROIDS && isFull(selection);
  return { photos, polaroids: pickAll ? photos.map(({ id }) => id) : selection.polaroids };
}

export function removeFromSelection<T extends { id: string }>(
  { photos, polaroids }: Selection<T>,
  id: string,
): Selection<T> {
  return {
    photos: photos.filter((photo) => photo.id !== id),
    polaroids: polaroids.filter((other) => other !== id),
  };
}

export function pickedPolaroids<T extends { id: string }>({ photos, polaroids }: Selection<T>): T[] {
  return polaroids.flatMap((id) => photos.find((photo) => photo.id === id) ?? []);
}

/** The earliest day any of the photos was taken, as "YYYY-MM-DD". */
export function firstDay(photos: PickedPhoto[]): string | null {
  const times = photos.flatMap(({ info }) => info.takenAt ?? []).sort();
  return times[0]?.slice(0, 10) ?? null;
}

/** Where the first photo with a GPS position was taken, as shown in the Location field. */
export function firstLocation(photos: PickedPhoto[]): string | null {
  const found = photos.find(({ info }) => info.latitude !== null && info.longitude !== null);
  return found ? formatLocation(found.info.latitude, found.info.longitude) : null;
}
