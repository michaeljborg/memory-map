export type Coordinates = { latitude: number; longitude: number };

/** Coordinates as shown in the Location field, e.g. "43.62058, -79.37869" (to about a metre). */
export function formatLocation(latitude: number | null, longitude: number | null): string | null {
  if (latitude === null || longitude === null) return null;
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

/** Reads coordinates typed or pasted as "latitude, longitude". Null if they aren't valid. */
export function parseLocation(value: string): Coordinates | null {
  const match = value.trim().match(/^\(?\s*([+-]?\d+(?:\.\d+)?)\s*(?:,|\s)\s*([+-]?\d+(?:\.\d+)?)\s*\)?$/);
  if (!match) return null;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}
