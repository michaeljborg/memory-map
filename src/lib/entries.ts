import "server-only";
import { asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { entries, photos } from "@/db/schema";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

/** Blob folder for an entry's photos. Every photo pathname must start with this. */
export function entryPhotoPrefix(entryId: string): string {
  return `entries/${entryId}/`;
}

/** URL of the app route that streams a private photo to a signed-in browser. */
export function photoUrl(blobPathname: string): string {
  return "/photos/" + blobPathname.split("/").map(encodeURIComponent).join("/");
}

/** A small copy of the same photo, for anything shown smaller than the enlarged view. */
export function smallPhotoUrl(blobPathname: string): string {
  return photoUrl(blobPathname) + "?small";
}

/** Every date, newest first, or only those without a location. */
export async function listEntries({ withoutLocation = false } = {}) {
  return db
    .select({
      id: entries.id,
      title: entries.title,
      placeName: entries.placeName,
      dateOn: entries.dateOn,
      description: entries.description,
      polaroidCount: entries.polaroidCount,
      photoCount: sql<number>`count(${photos.id})::int`,
      coverPathname: sql<string | null>`(array_agg(${photos.blobPathname} order by ${photos.sortOrder}, ${photos.createdAt}) filter (where ${photos.id} is not null))[1]`,
    })
    .from(entries)
    .leftJoin(photos, eq(photos.entryId, entries.id))
    .where(withoutLocation ? or(isNull(entries.latitude), isNull(entries.longitude)) : undefined)
    .groupBy(entries.id)
    .orderBy(sql`${entries.dateOn} desc nulls first`, desc(entries.createdAt));
}

/** Every entry's photos, in the order they show on the entry page. */
export async function listPhotos() {
  return db
    .select({
      entryId: photos.entryId,
      blobPathname: photos.blobPathname,
      caption: photos.caption,
    })
    .from(photos)
    .orderBy(photos.entryId, asc(photos.sortOrder), asc(photos.createdAt));
}

export async function getEntry(id: string) {
  if (!isUuid(id)) return null;
  const [entry] = await db.select().from(entries).where(eq(entries.id, id));
  if (!entry) return null;
  const entryPhotos = await db
    .select()
    .from(photos)
    .where(eq(photos.entryId, id))
    .orderBy(asc(photos.sortOrder), asc(photos.createdAt));
  return { entry, photos: entryPhotos };
}

export async function entryExists(id: string): Promise<boolean> {
  if (!isUuid(id)) return false;
  const [row] = await db.select({ id: entries.id }).from(entries).where(eq(entries.id, id));
  return Boolean(row);
}
