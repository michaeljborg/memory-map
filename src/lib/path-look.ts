import "server-only";
import { cookies } from "next/headers";
import { type PathLook, readLook, writeLook } from "@/app/settings/path-look";

const COOKIE_NAME = "mm_path_look";

export async function getPathLook(): Promise<PathLook> {
  return readLook((await cookies()).get(COOKIE_NAME)?.value);
}

export async function setPathLook(look: PathLook): Promise<void> {
  (await cookies()).set(COOKIE_NAME, writeLook(look), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
  });
}
