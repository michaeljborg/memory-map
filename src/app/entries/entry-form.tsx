"use client";

import { useActionState } from "react";
import type { FormState } from "./actions";

type Values = {
  title?: string | null;
  placeName?: string | null;
  dateOn?: string | null;
  description?: string | null;
};

export function EntryForm({
  action,
  values = {},
  submitLabel,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  values?: Values;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div>
        <label htmlFor="title" className="label">
          Title
        </label>
        <input
          id="title"
          name="title"
          required
          defaultValue={values.title ?? ""}
          placeholder="Picnic at the lake"
          className="input"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="placeName" className="label">
            Place
          </label>
          <input
            id="placeName"
            name="placeName"
            defaultValue={values.placeName ?? ""}
            placeholder="Toronto Island"
            className="input"
          />
        </div>
        <div>
          <label htmlFor="dateOn" className="label">
            Day
          </label>
          <input
            id="dateOn"
            name="dateOn"
            type="date"
            defaultValue={values.dateOn ?? ""}
            className="input"
          />
        </div>
      </div>
      <div>
        <label htmlFor="description" className="label">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={values.description ?? ""}
          placeholder="What we did, what we ate, what made us laugh…"
          className="input"
        />
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : submitLabel}
        </button>
        {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
        {state?.saved && !pending && <p className="text-sm text-green-800">Saved.</p>}
      </div>
    </form>
  );
}
