"use client";

import { useTransition } from "react";
import { deleteEntry } from "../actions";

export function DeleteEntryButton({ entryId, photoCount }: { entryId: string; photoCount: number }) {
  const [pending, startTransition] = useTransition();

  function remove() {
    const what = photoCount > 0 ? `this date and its ${photoCount} photo(s)` : "this date";
    if (!confirm(`Delete ${what}? This can't be undone.`)) return;
    startTransition(() => deleteEntry(entryId));
  }

  return (
    <button type="button" onClick={remove} disabled={pending} className="btn-danger">
      {pending ? "Deleting…" : "Delete this date"}
    </button>
  );
}
