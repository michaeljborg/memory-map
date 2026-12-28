# mamory-map

A private scrapbook web app for two people. Each entry is a date we went on, with a place, day, description and photos, browsable on a map.

## Planned stack

- **Next.js** hosted on **Vercel**
- **Neon Postgres** for entry data (place, date, description, coordinates, photo URLs)
- **Vercel Blob (private store)** for the photo files

## Current state

A small upload-and-label tool, live at https://memory-map-chi-smoky.vercel.app:

- **Sign-in:** one shared password (`APP_PASSWORD` on Vercel) and a signed cookie that lasts 30 days. An optional second password (`DATES_PASSWORD`) gives access to everything but the path. Remove it and redeploy to sign out everyone who used it.
- **Dates:** create a date with a title, place, optional location (coordinates), day and description, then upload photos and caption them.
- **Photos:** uploaded full-size from the browser straight to the private Blob store, and shown only to signed-in users through `/photos/...`.
- **Auto-fill:** each photo's camera time and GPS are saved. If a date has no day or location yet, the first photo that has one fills it in.

## Running locally

```bash
vercel env pull .env.local   # Neon, Blob, APP_PASSWORD, SESSION_SECRET
npm install
npm run dev
```

Local dev uses the **same** Neon database and Blob store as production. Anything you add locally shows up on the live site.

Database changes: edit `src/db/schema.ts`, then run `npm run db:generate` and `npm run db:migrate`.

To change the password: `vercel env add APP_PASSWORD -e production --force`, then redeploy.

## Future notes

### Shrink photos on upload

Vercel Blob's free (Hobby) plan includes **1 GB of storage per month**. Going over doesn't cost money, but Blob is **blocked for 30 days**.

Full-size phone photos are about 2–5 MB each, so only a few hundred would fit. To fit a few thousand:

- Resize each photo on upload to about **2000px on the longest side**.
- Convert to **WebP** at about 80% quality, which gives roughly **300–500 KB per photo**.
- Optionally store a small **thumbnail** (about 400px) for map pins and lists.
- Remove location and camera data (EXIF) from the stored copy after reading the photo's GPS coordinates, if needed, to place the pin.
- Keep the full-size originals where they already are (phone, iCloud or Google Photos). The app stores only the compressed copies.
- Show the storage used in the app so we see the 1 GB limit coming.

If we outgrow 1 GB, there are two options:

- **Vercel Pro** ($20/month, includes $20 of usage credit). Extra Blob storage is about $0.023 per GB per month.
- **Cloudflare R2**, about $0.015 per GB per month with 10 GB free.

### Set a location by hand

Dates get their map position from photo GPS, but many photos have none: the phone may not save it, or it is dropped when the photo is shared or uploaded. For those, coordinates can be typed or pasted into the Location field. Still to add, an easier way:

- On the date page, search for a place or tap a map to drop a pin.
- Save it to the existing `latitude` and `longitude` columns on `entries`. No database change is needed.
- Photo GPS only fills an empty position, so it will not overwrite one set by hand.
- Still to decide: which map and place-search service to use. Searches would be sent to that service.
