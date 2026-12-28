import Link from "next/link";
import type { ReactNode } from "react";
import { LineIcon } from "./line-icon";

/** The title of a main screen and its button, in the same place on each so nothing shifts between them. */
export function TitleRow({
  title,
  isSticky = false,
  action,
}: {
  title: string;
  /** Keeps it at the top of the screen while the page scrolls under it. */
  isSticky?: boolean;
  action?: { href: string; label: string; icon: ReactNode };
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 ${
        isSticky
          ? // The padding covers what scrolls behind it, and adds up to the same place as below.
            "sticky top-0 z-10 -mx-4 -mt-3 mb-1 h-17 bg-linear-to-b from-lavender from-85% to-transparent px-4 pt-3 pb-4"
          : "mb-5 h-10"
      }`}
    >
      <h1 className="title whitespace-nowrap max-[360px]:text-2xl">{title}</h1>
      {action && (
        <Link href={action.href} className="btn-secondary btn-small w-32">
          <LineIcon>{action.icon}</LineIcon>
          {action.label}
        </Link>
      )}
    </div>
  );
}
