"use server";

import { del, head } from "@vercel/blob";
import { and, asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { entries, photos } from "@/db/schema";
import { entryExists, entryPhotoPrefix, isUuid } from "@/lib/entries";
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

/** What changed about an entry's photos, apart from new ones. */
export type PhotoChanges = {
  captions: { id: string; caption: string }[];
  /** Ids of the photos to delete. */
  removed: string[];
  /** Ids of the picked polaroids, cover first, and whether that's as many as fit. */
  polaroids: { ids: string[]; isFull: boolean } | null;
};

/** Saves an entry's details and the changes to its photos, all or nothing. */
export async function updateEntry(
  entryId: string,
  changes: PhotoChanges,
  formData: FormData,
): Promise<FormState> {
  await requireSignIn();
  if (!isUuid(entryId)) return { error: "Unknown entry." };
  const title = text(formData, "title");
  if (!title) return { error: "Give the date a title." };
  const location = locationColumns(formData);
  if (!location) return { error: BAD_LOCATION };

  const rows = await photosInOrder(entryId);
  const removed = rows.filter(({ id }) => changes.removed.includes(id));
  const kept = rows.filter((row) => !removed.includes(row)).map(({ id }) => id);
  const picked = [...new Set(changes.polaroids?.ids)]
    .filter((id) => kept.includes(id))
    .slice(0, MAX_POLAROIDS);
  // Without photos the choice starts over.
  const polaroidCount =
    kept.length === 0 || changes.polaroids?.isFull ? null : picked.length || undefined;

  // A batch is one transaction, so it can't end up half saved.
  const [updated] = await db.batch([
    db
      .update(entries)
      .set({
        title,
        placeName: text(formData, "placeName"),
        ...location,
        dateOn: dateOrNull(text(formData, "dateOn")),
        description: text(formData, "description"),
        polaroidCount,
        updatedAt: new Date(),
      })
      .where(eq(entries.id, entryId))
      .returning({ id: entries.id }),
    ...changes.captions
      .filter(({ id }) => kept.includes(id))
      .map(({ id, caption }) =>
        db
          .update(photos)
          .set({ caption: captionOrNull(caption) })
          .where(eq(photos.id, id)),
      ),
    ...removed.map(({ id }) => db.delete(photos).where(eq(photos.id, id))),
    ...(picked.length > 0 ? [putFirst(entryId, picked, kept)] : []),
  ]);
  if (updated.length === 0) return { error: "This date was deleted." };

  if (removed.length > 0) {
    try {
      await del(removed.map(({ pathname }) => pathname));
    } catch (error) {
      // The photos are gone from the date. Only their files are left behind.
      console.error("Couldn't delete photo files", error);
    }
  }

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

/** Records photos that the browser already uploaded to Blob. */
export async function addPhotos(entryId: string, uploaded: UploadedPhoto[]): Promise<AddPhotosResult> {
  await requireSignIn();
  if (!isUuid(entryId)) return { ids: [], error: "Unknown entry." };

  if (!(await entryExists(entryId))) return { ids: [], error: "Unknown entry." };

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
  if (rows.length === 0) return { ids: [], error: "No photos could be saved." };

  const added = await db
    .insert(photos)
    .values(rows)
    .onConflictDoNothing({ target: photos.blobPathname })
    .returning({ id: photos.id });

  revalidatePath("/");
  revalidatePath(`/entries/${entryId}`);
  return { ids: added.map(({ id }) => id) };
}

function photosInOrder(entryId: string) {
  return db
    .select({ id: photos.id, pathname: photos.blobPathname })
    .from(photos)
    .where(eq(photos.entryId, entryId))
    .orderBy(asc(photos.sortOrder), asc(photos.createdAt));
}

/** Moves the picked photos to the front, in the order given. The rest of `all` keep their order. */
function putFirst(entryId: string, picked: string[], all: string[]) {
  const ordered = sql.join(
    [...picked, ...all.filter((id) => !picked.includes(id))].map((id) => sql`${id}`),
    sql`, `,
  );
  return db
    .update(photos)
    .set({ sortOrder: sql`array_position(array[${ordered}]::uuid[], ${photos.id}) - 1` })
    .where(and(eq(photos.entryId, entryId), sql`${photos.id} in (${ordered})`));
}

/**
 * Makes the picked photos the polaroids, cover first. With `isFull`, as many were picked as fit,
 * so photos added later can still join them.
 */
export async function setPolaroids(
  entryId: string,
  photoIds: string[],
  isFull: boolean,
): Promise<{ error?: string }> {
  await requireSignIn();
  if (!isUuid(entryId) || !Array.isArray(photoIds)) return { error: "Unknown entry." };

  const all = (await photosInOrder(entryId)).map(({ id }) => id);
  const picked = [...new Set(photoIds)].filter((id) => all.includes(id));
  if (picked.length === 0 || picked.length > MAX_POLAROIDS) {
    return { error: `Pick 1 to ${MAX_POLAROIDS} photos.` };
  }

  // A batch is one transaction, so the choice can't end up half saved.
  await db.batch([
    putFirst(entryId, picked, all),
    db
      .update(entries)
      .set({ polaroidCount: isFull ? null : picked.length })
      .where(eq(entries.id, entryId)),
  ]);

  revalidatePath("/");
  revalidatePath(`/entries/${entryId}`);
  return {};
}
