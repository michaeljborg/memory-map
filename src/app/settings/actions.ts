"use server";

import { setPathLook } from "@/lib/path-look";
import { requirePathAccess } from "@/lib/session";
import { type PathLook, readLook, writeLook } from "./path-look";

export async function savePathLook(look: PathLook): Promise<void> {
  await requirePathAccess();
  // Written and read back, so that only something valid is saved.
  await setPathLook(readLook(writeLook(look)));
}
