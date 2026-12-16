import Link from "next/link";
import { logout } from "./login/actions";

export function Header() {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-semibold">
          Memory Map
        </Link>
        <form action={logout}>
          <button type="submit" className="text-sm text-stone-500 hover:text-stone-800">
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
