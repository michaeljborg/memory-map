import { requireSignIn } from "@/lib/session";
import { Header } from "../../header";
import { createEntry } from "../actions";
import { EntryForm } from "../entry-form";

export default async function NewEntryPage() {
  await requireSignIn();

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <h1 className="mb-1 text-xl font-semibold">New date</h1>
        <p className="mb-4 text-sm text-stone-500">
          Add the basics first. You&apos;ll upload photos on the next screen. If you leave the day
          blank, it&apos;s filled in from the photos.
        </p>
        <EntryForm action={createEntry} submitLabel="Create and add photos" />
      </main>
    </>
  );
}
