import { redirect } from "next/navigation";
import { isSignedIn } from "@/lib/session";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await isSignedIn()) redirect("/");

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Memory Map</h1>
        <p className="text-sm text-stone-600">Our private scrapbook of dates.</p>
      </div>
      <LoginForm />
    </main>
  );
}
