"use server";

import { redirect } from "next/navigation";
import { checkPassword, createSession, deleteSession } from "@/lib/session";

export type LoginState = { error?: string } | undefined;

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");
  const access = checkPassword(password);
  if (!access) {
    // Small delay to slow down guessing.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: "That password isn't right." };
  }
  await createSession(access);
  redirect("/");
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
