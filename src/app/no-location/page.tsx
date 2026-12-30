import { listEntries } from "@/lib/entries";
import { requireSignIn } from "@/lib/session";
import { BackToTop } from "../back-to-top";
import { DateList } from "../date-list";
import { Header } from "../header";
import { TitleRow } from "../title-row";

/** The dates that still need a location, to work through. Each leaves the list once it has one. */
export default async function NoLocationPage() {
  await requireSignIn();
  const list = await listEntries({ withoutLocation: true });

  return (
    <>
      <Header current="no-location" />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <TitleRow
          title="No location"
          action={{
            href: "/",
            label: "All dates",
            icon: <path strokeWidth={2.8} d="M19 12H5.5M11.5 5.5 5 12l6.5 6.5" />,
          }}
        />

        {list.length === 0 ? (
          <p className="empty p-8">Every date has a location.</p>
        ) : (
          <>
            <p className="-mt-2 mb-4 text-muted">
              {list.length === 1 ? "1 date needs" : `${list.length} dates need`} a location.
            </p>
            <DateList entries={list} from="no-location" />
          </>
        )}
      </main>
      <BackToTop />
    </>
  );
}
