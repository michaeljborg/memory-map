import Link from "next/link";
import { canSeePath } from "@/lib/session";
import { LineIcon } from "./line-icon";
import { Logo } from "./logo";
import { logout } from "./login/actions";

type Page = "path" | "no-location" | "settings";

export async function Header({ current }: { current?: Page }) {
  const hasPath = await canSeePath();
  return (
    <header>
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 pt-4 pb-2">
        <Link href="/" className="shrink-0 text-xl max-[360px]:text-base">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          {hasPath && <ViewSwitch to={current === "path" ? "dates" : "path"} />}
          <Menu current={current} hasPath={hasPath} />
        </div>
      </div>
    </header>
  );
}

const MENU_ITEM =
  "flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 font-semibold transition-colors hover:bg-lavender active:bg-lavender";

function MenuDivider() {
  return <hr className="-mx-1.5 my-1.5 border-t-2 border-ink/10" />;
}

/** The menu button and its dropdown. The browser closes it on Esc or a tap outside. */
function Menu({ current, hasPath }: { current?: Page; hasPath: boolean }) {
  return (
    <>
      <button type="button" popoverTarget="menu" aria-label="Menu" title="Menu" className="btn-round">
        <LineIcon>
          <path d="M4 6.5h16M4 12h16M4 17.5h16" />
        </LineIcon>
      </button>
      {/* Open, it's placed on the page itself, so this lines it up with the button's right edge. */}
      <div
        id="menu"
        popover="auto"
        className="absolute inset-auto top-17 right-[max(1rem,calc(50%-23rem))] m-0 min-w-44 rounded-[18px] border-2 border-ink bg-card p-1.5 text-ink shadow-lg shadow-ink/20 transition-opacity duration-150 motion-reduce:transition-none starting:open:opacity-0"
      >
        {current !== "no-location" && (
          <>
            <Link href="/no-location" className={MENU_ITEM}>
              <LineIcon>
                <path d="M12 21.5s7-6.3 7-11.5a7 7 0 0 0-14 0c0 5.2 7 11.5 7 11.5Z" />
                <circle cx="12" cy="10" r="2.5" />
              </LineIcon>
              No location
            </Link>
            <MenuDivider />
          </>
        )}
        {/* It only has the path's settings so far. */}
        {hasPath && current !== "settings" && (
          <>
            <Link href="/settings" className={MENU_ITEM}>
              <LineIcon>
                <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
                <circle cx="16" cy="7" r="3" />
                <circle cx="8" cy="17" r="3" />
              </LineIcon>
              Settings
            </Link>
            <MenuDivider />
          </>
        )}
        <form action={logout}>
          <button type="submit" className={MENU_ITEM}>
            <LineIcon>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </LineIcon>
            Sign out
          </button>
        </form>
      </div>
    </>
  );
}

/** Switches between the list of dates and the path. It always shows the one you'd go to. */
function ViewSwitch({ to }: { to: "dates" | "path" }) {
  return (
    <Link
      href={to === "path" ? "/path" : "/"}
      // The same width both ways, so it stays put when it switches.
      className="flex h-11 w-28 items-center justify-center gap-1.5 rounded-full border-2 border-ink font-semibold transition-colors hover:bg-ink hover:text-lavender"
    >
      <LineIcon>
        {to === "path" ? (
          <>
            <circle cx="6" cy="19" r="3" />
            <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
            <circle cx="18" cy="5" r="3" />
          </>
        ) : (
          <>
            <rect x="3" y="4" width="6" height="6" rx="1.5" />
            <rect x="3" y="14" width="6" height="6" rx="1.5" />
            <path d="M13.5 7H21M13.5 17H21" />
          </>
        )}
      </LineIcon>
      {to === "path" ? "Path" : "Dates"}
    </Link>
  );
}
