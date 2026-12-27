import { canSeePath, requireSignIn } from "@/lib/session";
import { Header } from "../../header";
import { NewEntryForm } from "./new-entry-form";

export default async function NewEntryPage() {
  await requireSignIn();

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <NewEntryForm showOnPath={await canSeePath()} />
      </main>
    </>
  );
}
