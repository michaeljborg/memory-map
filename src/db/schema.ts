import {
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const entries = pgTable("entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  placeName: text("place_name"),
  // The day of the date, e.g. "2026-12-15".
  dateOn: date("date_on", { mode: "string" }),
  description: text("description"),
  // Map position. Filled from the first photo with GPS, or typed in the Location field.
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  // How many polaroids were picked, if fewer than fit. Empty means as many as fit.
  polaroidCount: integer("polaroid_count"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const photos = pgTable(
  "photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    // Path inside the private Blob store, e.g. "entries/<entryId>/img_1234-abc.jpg".
    blobPathname: text("blob_pathname").notNull().unique(),
    originalFilename: text("original_filename"),
    contentType: text("content_type"),
    sizeBytes: integer("size_bytes"),
    caption: text("caption"),
    // Camera time from the photo's EXIF data, as local wall-clock time (no time zone).
    takenAt: timestamp("taken_at", { withTimezone: false, mode: "string" }),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("photos_entry_id_idx").on(t.entryId)],
);

export type Entry = typeof entries.$inferSelect;
export type Photo = typeof photos.$inferSelect;
