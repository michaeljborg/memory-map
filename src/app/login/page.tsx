import { redirect } from "next/navigation";
import { isSignedIn } from "@/lib/session";
import { Logo } from "../logo";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await isSignedIn()) redirect("/");

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <h1 className="flex justify-center text-[2.6rem]">
          <Logo />
        </h1>
        <p className="mt-4 text-muted">Our private scrapbook of dates.</p>
      </div>
      <LoginForm />
    </main>
  );
}
