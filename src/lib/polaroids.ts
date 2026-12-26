/**
 * The most photos of a date that show as polaroids on the path. They're the first ones in the
 * photos' sort order, so choosing polaroids means moving photos to the front.
 */
export const MAX_POLAROIDS = 5;

/** How many polaroids a date has: the number that was picked, or otherwise as many as fit. */
export function countPolaroids(photoCount: number, picked: number | null): number {
  return Math.min(picked ?? MAX_POLAROIDS, MAX_POLAROIDS, photoCount);
}
