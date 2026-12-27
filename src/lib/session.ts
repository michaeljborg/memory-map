import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE_NAME = "mm_session";
const SESSION_DAYS = 30;

/** What someone can use: everything, or everything but the path. */
export type Access = "full" | "dates";

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value) throw new Error("SESSION_SECRET is not set");
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  // Hash first so both buffers have the same length.
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** What a password gives access to, or null if it's wrong. */
export function checkPassword(attempt: string): Access | null {
  const expected = process.env.APP_PASSWORD;
  if (!expected) throw new Error("APP_PASSWORD is not set");
  if (safeEqual(attempt, expected)) return "full";
  // Optional: without it, there's only the one password.
  const datesOnly = process.env.DATES_PASSWORD;
  return datesOnly && safeEqual(attempt, datesOnly) ? "dates" : null;
}

export async function createSession(access: Access): Promise<void> {
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = access === "full" ? String(expiresAt) : `${expiresAt}:${access}`;
  (await cookies()).set(COOKIE_NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function deleteSession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

/** What this visitor can use, or null if they're signed out. */
export async function getAccess(): Promise<Access | null> {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  if (!safeEqual(signature, sign(payload))) return null;
  const [expiresAt, limit] = payload.split(":");
  if (!(Number(expiresAt) > Date.now())) return null;
  if (limit === undefined) return "full";
  // Taking the password away also signs out everyone who used it.
  return limit === "dates" && process.env.DATES_PASSWORD ? "dates" : null;
}

export async function isSignedIn(): Promise<boolean> {
  return (await getAccess()) !== null;
}

/** For pages and server actions: sends signed-out visitors to the login page. */
export async function requireSignIn(): Promise<void> {
  if (!(await isSignedIn())) redirect("/login");
}

export async function canSeePath(): Promise<boolean> {
  return (await getAccess()) === "full";
}

/** For the path: also sends those who can only use the dates back to them. */
export async function requirePathAccess(): Promise<void> {
  await requireSignIn();
  if (!(await canSeePath())) redirect("/");
}
