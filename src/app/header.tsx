import Link from "next/link";
import { logout } from "./login/actions";

export function Header({ current }: { current?: "path" }) {
  return (
    <header>
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 pt-4 pb-2">
        <Link href="/" className="font-display text-2xl leading-none font-semibold">
          Memory Map
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/path"
            aria-current={current === "path" ? "page" : undefined}
            className="flex h-11 items-center gap-1.5 rounded-full border-2 border-ink px-4 font-semibold transition-colors hover:bg-ink hover:text-lavender aria-[current]:bg-ink aria-[current]:text-lavender"
          >
            <Icon>
              <circle cx="6" cy="19" r="3" />
              <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
              <circle cx="18" cy="5" r="3" />
            </Icon>
            Path
          </Link>
          <form action={logout}>
            <button type="submit" aria-label="Sign out" title="Sign out" className="btn-round">
              <Icon>
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="m16 17 5-5-5-5" />
                <path d="M21 12H9" />
              </Icon>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="h-5 w-5 fill-none stroke-current"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}
