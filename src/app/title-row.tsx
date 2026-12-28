import Link from "next/link";
import type { ReactNode } from "react";
import { LineIcon } from "./line-icon";

/** The title of a main screen and its button, in the same place on each so nothing shifts between them. */
export function TitleRow({
  title,
  action,
}: {
  title: string;
  action?: { href: string; label: string; icon: ReactNode };
}) {
  return (
    <div className="mb-5 flex h-10 items-center justify-between gap-3">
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
