import { listEntries } from "@/lib/entries";
import { requireSignIn } from "@/lib/session";
import { BackToTop } from "./back-to-top";
import { DateList } from "./date-list";
import { Header } from "./header";
import { TitleRow } from "./title-row";

export default async function HomePage() {
  await requireSignIn();
  const list = await listEntries();

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <TitleRow
          title="Our dates"
          action={{ href: "/entries/new", label: "New date", icon: <path d="M12 5v14M5 12h14" /> }}
        />

        {list.length === 0 ? (
          <p className="empty p-8">
            No dates yet. Add the first one, then upload its photos.
          </p>
        ) : (
          <DateList entries={list} />
        )}
      </main>
      <BackToTop />
    </>
  );
}
