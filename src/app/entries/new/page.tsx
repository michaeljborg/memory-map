import { requireSignIn } from "@/lib/session";
import { Header } from "../../header";
import { NewEntryForm } from "./new-entry-form";

export default async function NewEntryPage() {
  await requireSignIn();

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <h1 className="mb-1 text-xl font-semibold">New date</h1>
        <p className="mb-4 text-sm text-stone-600">
          Start with your photos or just type. You can add more later.
        </p>
        <NewEntryForm />
      </main>
    </>
  );
}
