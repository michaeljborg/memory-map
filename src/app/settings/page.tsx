import { getPathLook } from "@/lib/path-look";
import { requirePathAccess } from "@/lib/session";
import { Header } from "../header";
import { TitleRow } from "../title-row";
import { PathLookForm } from "./path-look-form";

export default async function SettingsPage() {
  await requirePathAccess();
  const look = await getPathLook();

  return (
    <>
      <Header current="settings" />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <TitleRow
          title="Settings"
          action={{
            href: "/path",
            label: "Our path",
            icon: <path strokeWidth={2.8} d="M19 12H5.5M11.5 5.5 5 12l6.5 6.5" />,
          }}
        />
        <PathLookForm initialLook={look} month={new Date().toISOString().slice(0, 7)} />
      </main>
    </>
  );
}
