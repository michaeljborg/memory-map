import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { entryExists, entryPhotoPrefix } from "@/lib/entries";
import { isSignedIn } from "@/lib/session";

const MAX_PHOTO_BYTES = 50 * 1024 * 1024; // full-size photos for now; see README "Shrink photos on upload"

// Gives the browser a short-lived token to upload one photo straight to the private Blob store.
export async function POST(request: Request): Promise<NextResponse> {
  if (!(await isSignedIn())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const entryId = clientPayload ?? "";
        if (!(await entryExists(entryId))) throw new Error("Unknown entry");
        if (!pathname.startsWith(entryPhotoPrefix(entryId)) || pathname.includes("..")) {
          throw new Error("Invalid photo path");
        }
        return {
          allowedContentTypes: ["image/*"],
          maximumSizeInBytes: MAX_PHOTO_BYTES,
          addRandomSuffix: true,
        };
      },
      // Photos are recorded in the database by the addPhotos server action instead,
      // because Blob's completion callback can't reach a local dev server.
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
