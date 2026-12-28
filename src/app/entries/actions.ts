"use server";

import { del, head } from "@vercel/blob";
import { and, asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { entries, photos } from "@/db/schema";
import { entryPhotoPrefix, isUuid } from "@/lib/entries";
import { parseLocation } from "@/lib/location";
import { MAX_POLAROIDS } from "@/lib/polaroids";
import { requireSignIn } from "@/lib/session";

export type FormState = { error?: string; saved?: boolean; id?: string } | undefined;

function text(formData: FormData, key: string): string | null {
  const value = String(formData.get(key) ?? "").trim();
  return value === "" ? null : value;
}

function dateOrNull(value: string | null): string | null {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

/** The Location field as columns to save: both empty if it's blank, or null if it can't be read. */
function locationColumns(formData: FormData) {
  const value = text(formData, "location");
  return value === null ? { latitude: null, longitude: null } : parseLocation(value);
}

const BAD_LOCATION = "Enter the location as latitude, longitude, like 43.62058, -79.37869.";

/** Returns the new entry's id, so the form can upload its photos before moving on. */
export async function createEntry(_state: FormState, formData: FormData): Promise<FormState> {
  await requireSignIn();
  const title = text(formData, "title");
  if (!title) return { error: "Give the date a title." };
  const location = locationColumns(formData);
  if (!location) return { error: BAD_LOCATION };

  const [entry] = await db
    .insert(entries)
    .values({
      title,
      placeName: text(formData, "placeName"),
      ...location,
      dateOn: dateOrNull(text(formData, "dateOn")),
      description: text(formData, "description"),
    })
    .returning({ id: entries.id });

  revalidatePath("/");
  return { id: entry.id };
}

export async function updateEntry(
  entryId: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSignIn();
  if (!isUuid(entryId)) return { error: "Unknown entry." };
  const title = text(formData, "title");
  if (!title) return { error: "Give the date a title." };
  const location = locationColumns(formData);
  if (!location) return { error: BAD_LOCATION };

  await db
    .update(entries)
    .set({
      title,
      placeName: text(formData, "placeName"),
      ...location,
      dateOn: dateOrNull(text(formData, "dateOn")),
      description: text(formData, "description"),
      updatedAt: new Date(),
    })
    .where(eq(entries.id, entryId));

  revalidatePath("/");
  revalidatePath(`/entries/${entryId}`);
  return { saved: true };
}

export async function deleteEntry(entryId: string): Promise<void> {
  await requireSignIn();
  if (!isUuid(entryId)) return;

  const rows = await db
    .select({ pathname: photos.blobPathname })
    .from(photos)
    .where(eq(photos.entryId, entryId));
  if (rows.length > 0) await del(rows.map((r) => r.pathname));
  await db.delete(entries).where(eq(entries.id, entryId)); // photos rows cascade

  revalidatePath("/");
  redirect("/");
}

export type UploadedPhoto = {
  pathname: string;
  originalFilename: string;
  caption?: string;
  takenAt: string | null; // "YYYY-MM-DDTHH:mm:ss", camera local time
  latitude: number | null;
  longitude: number | null;
};

export type AddPhotosResult = {
  /** The saved photos' ids. */
  ids: string[];
  filledDate: boolean;
  filledLocation: boolean;
  error?: string;
};

function captionOrNull(value: unknown): string | null {
  return typeof value === "string" ? value.trim().slice(0, 2000) || null : null;
}

function finiteOrNull(value: unknown, limit: number): number | null {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit
    ? value
    : null;
}

/**
 * Records photos that the browser already uploaded to Blob. Without `fillLocation`, an empty
 * location stays empty even if the photos have one.
 */
export async function addPhotos(
  entryId: string,
  uploaded: UploadedPhoto[],
  fillLocation = true,
): Promise<AddPhotosResult> {
  await requireSignIn();
  const none = { ids: [], filledDate: false, filledLocation: false };
  if (!isUuid(entryId)) return { ...none, error: "Unknown entry." };

  const [entry] = await db.select().from(entries).where(eq(entries.id, entryId));
  if (!entry) return { ...none, error: "Unknown entry." };

  const prefix = entryPhotoPrefix(entryId);
  const [{ maxOrder }] = await db
    .select({ maxOrder: sql<number>`coalesce(max(${photos.sortOrder}), -1)::int` })
    .from(photos)
    .where(eq(photos.entryId, entryId));

  const rows: (typeof photos.$inferInsert)[] = [];
  for (const [i, item] of uploaded.entries()) {
    if (typeof item.pathname !== "string" || !item.pathname.startsWith(prefix)) continue;
    // Confirm the file really is in the store, and take its size and type from Blob.
    let blob;
    try {
      blob = await head(item.pathname);
    } catch {
      continue;
    }
    const takenAt =
      typeof item.takenAt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(item.takenAt)
        ? item.takenAt
        : null;
    rows.push({
      entryId,
      blobPathname: item.pathname,
      originalFilename: String(item.originalFilename ?? "").slice(0, 255) || null,
      caption: captionOrNull(item.caption),
      contentType: blob.contentType,
      sizeBytes: blob.size,
      takenAt,
      latitude: finiteOrNull(item.latitude, 90),
      longitude: finiteOrNull(item.longitude, 180),
      sortOrder: maxOrder + 1 + i,
    });
  }
  if (rows.length === 0) return { ...none, error: "No photos could be saved." };

  const added = await db
    .insert(photos)
    .values(rows)
    .onConflictDoNothing({ target: photos.blobPathname })
    .returning({ id: photos.id });

  // Fill in the entry's day and map position from the photos if they're still empty.
  const withDate = rows.find((r) => r.takenAt);
  const withGps = rows.find((r) => r.latitude != null && r.longitude != null);
  const fillDate = !entry.dateOn && withDate?.takenAt;
  const fillGps = fillLocation && entry.latitude == null && withGps;
  if (fillDate || fillGps) {
    await db
      .update(entries)
      .set({
        ...(fillDate ? { dateOn: withDate!.takenAt!.slice(0, 10) } : {}),
        ...(fillGps ? { latitude: withGps!.latitude, longitude: withGps!.longitude } : {}),
        updatedAt: new Date(),
      })
      .where(eq(entries.id, entryId));
  }

  revalidatePath("/");
  revalidatePath(`/entries/${entryId}`);
  return {
    ids: added.map(({ id }) => id),
    filledDate: Boolean(fillDate),
    filledLocation: Boolean(fillGps),
  };
}

export async function updateCaption(photoId: string, caption: string): Promise<void> {
  await requireSignIn();
  if (!isUuid(photoId)) return;
  const [row] = await db
    .update(photos)
    .set({ caption: captionOrNull(caption) })
    .where(eq(photos.id, photoId))
    .returning({ entryId: photos.entryId });
  if (row) revalidatePath(`/entries/${row.entryId}`);
}

/**
 * Moves the picked photos to the front, in the order given. The rest keep their order.
 * With `isFull`, as many were picked as fit, so photos added later can still join them.
 */
export async function setPolaroids(
  entryId: string,
  photoIds: string[],
  isFull: boolean,
): Promise<{ error?: string }> {
  await requireSignIn();
  if (!isUuid(entryId) || !Array.isArray(photoIds)) return { error: "Unknown entry." };

  const rows = await db
    .select({ id: photos.id })
    .from(photos)
    .where(eq(photos.entryId, entryId))
    .orderBy(asc(photos.sortOrder), asc(photos.createdAt));
  const picked = [...new Set(photoIds)].filter((id) => rows.some((row) => row.id === id));
  if (picked.length === 0 || picked.length > MAX_POLAROIDS) {
    return { error: `Pick 1 to ${MAX_POLAROIDS} photos.` };
  }

  const rest = rows.map((row) => row.id).filter((id) => !picked.includes(id));
  const ordered = sql.join(
    [...picked, ...rest].map((id) => sql`${id}`),
    sql`, `,
  );
  // A batch is one transaction, so the choice can't end up half saved.
  await db.batch([
    db
      .update(photos)
      .set({ sortOrder: sql`array_position(array[${ordered}]::uuid[], ${photos.id}) - 1` })
      .where(and(eq(photos.entryId, entryId), sql`${photos.id} in (${ordered})`)),
    db
      .update(entries)
      .set({ polaroidCount: isFull ? null : picked.length })
      .where(eq(entries.id, entryId)),
  ]);

  revalidatePath("/");
  revalidatePath(`/entries/${entryId}`);
  return {};
}

export async function deletePhoto(photoId: string): Promise<void> {
  await requireSignIn();
  if (!isUuid(photoId)) return;
  const [row] = await db
    .select({ entryId: photos.entryId, pathname: photos.blobPathname })
    .from(photos)
    .where(eq(photos.id, photoId));
  if (!row) return;
  const first = await db
    .select({ id: photos.id, polaroidCount: entries.polaroidCount })
    .from(photos)
    .innerJoin(entries, eq(entries.id, photos.entryId))
    .where(eq(photos.entryId, row.entryId))
    .orderBy(asc(photos.sortOrder), asc(photos.createdAt))
    .limit(MAX_POLAROIDS);
  const place = first.findIndex(({ id }) => id === photoId);
  const count = first[0]?.polaroidCount ?? null;

  await del(row.pathname);
  await db.delete(photos).where(eq(photos.id, photoId));
  // One polaroid fewer, or the next photo would take its place. But a date with photos always has
  // a cover, and one without any starts over.
  if (count !== null && place >= 0 && place < count) {
    await db
      .update(entries)
      .set({ polaroidCount: first.length === 1 ? null : Math.max(1, count - 1) })
      .where(eq(entries.id, row.entryId));
  }
  revalidatePath("/");
  revalidatePath(`/entries/${row.entryId}`);
}
