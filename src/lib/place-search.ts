import type { Coordinates } from "./location";

/** The edges of an area on the map: west, south, east, north. */
export type Bounds = [number, number, number, number];

export type Place = Coordinates & {
  id: number;
  name: string;
  /** Where it is, e.g. "Toronto, Ontario, Canada". */
  address: string;
  bounds: Bounds;
};

type NominatimPlace = {
  place_id: number;
  lat: string;
  lon: string;
  name: string;
  display_name: string;
  boundingbox: [south: string, north: string, west: string, east: string];
};

// OpenStreetMap's free search. Its rules: at most one search a second, no searching while typing,
// and keep the results. https://operations.osmfoundation.org/policies/nominatim/
const ENDPOINT = "https://nominatim.openstreetmap.org/search";
const MIN_GAP_MS = 1100;

const found = new Map<string, Place[]>();
let lastSearchAt = 0;

/** Finds places by name or address, favouring those in the area that's on screen. */
export async function searchPlaces(query: string, near: Bounds | null): Promise<Place[]> {
  const params = new URLSearchParams({ q: query, format: "jsonv2", limit: "6" });
  if (near) params.set("viewbox", near.map((edge) => edge.toFixed(2)).join(","));
  const url = `${ENDPOINT}?${params}`;
  const known = found.get(url);
  if (known) return known;

  const wait = lastSearchAt + MIN_GAP_MS - Date.now();
  lastSearchAt = Date.now() + Math.max(wait, 0);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));

  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Place search failed: ${response.status}`);
  const places = ((await response.json()) as NominatimPlace[]).map(toPlace);
  found.set(url, places);
  return places;
}

function toPlace(place: NominatimPlace): Place {
  const [south, north, west, east] = place.boundingbox.map(Number);
  const [first, ...rest] = place.display_name.split(", ");
  const isNamedFirst = !place.name || place.name === first;
  return {
    id: place.place_id,
    latitude: Number(place.lat),
    longitude: Number(place.lon),
    name: place.name || first,
    address: isNamedFirst ? rest.join(", ") : place.display_name,
    bounds: [west, south, east, north],
  };
}
