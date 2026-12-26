import { get } from "@vercel/blob";
import sharp from "sharp";
import { isSignedIn } from "@/lib/session";

/** Longest side of a small copy, in px. Sharp enough for the piles, and quick to draw. */
const SMALL = 800;

// Streams a photo from the private Blob store to a signed-in browser. With ?small it sends a small
// copy: phone photos are 12 megapixels or more, and drawing several at once makes the path stutter.
export async function GET(request: Request, ctx: RouteContext<"/photos/[...path]">) {
  if (!(await isSignedIn())) return new Response("Not signed in", { status: 401 });

  const { path } = await ctx.params;
  const pathname = path.join("/");
  if (!pathname.startsWith("entries/") || pathname.includes("..")) {
    return new Response("Not found", { status: 404 });
  }

  const result = await get(pathname, {
    access: "private",
    ifNoneMatch: request.headers.get("if-none-match") ?? undefined,
  });
  if (!result) return new Response("Not found", { status: 404 });

  // Pathnames get a random suffix and are never overwritten, so the browser can keep
  // its copy. "private" keeps the photo out of shared caches such as Vercel's CDN.
  const cacheControl = "private, max-age=31536000, immutable";
  if (result.statusCode === 304) {
    return new Response(null, {
      status: 304,
      headers: { ETag: result.blob.etag, "Cache-Control": cacheControl },
    });
  }
  const headers = {
    "Content-Type": result.blob.contentType ?? "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    ETag: result.blob.etag,
    "Cache-Control": cacheControl,
  };
  if (!new URL(request.url).searchParams.has("small")) {
    return new Response(result.stream, { headers });
  }

  const original = await new Response(result.stream).arrayBuffer();
  try {
    const small = await sharp(original)
      .rotate() // Upright, as the copy loses the EXIF that says which way is up.
      .resize(SMALL, SMALL, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    return new Response(new Uint8Array(small), {
      headers: { ...headers, "Content-Type": "image/webp" },
    });
  } catch {
    // A format sharp can't read, such as some HEIC files. The browser may still manage.
    return new Response(original, { headers });
  }
}
