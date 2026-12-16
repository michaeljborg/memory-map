import { get } from "@vercel/blob";
import { isSignedIn } from "@/lib/session";

// Streams a photo from the private Blob store to a signed-in browser.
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
  return new Response(result.stream, {
    headers: {
      "Content-Type": result.blob.contentType ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      ETag: result.blob.etag,
      "Cache-Control": cacheControl,
    },
  });
}
