"use client";

import { type ReactNode, startTransition, useActionState, useState } from "react";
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
  suggestedDay = null,
  placeHint,
  submitLabel,
  onBack,
  children,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  values?: Values;
  /** Fills in the day, e.g. from photos, until someone sets it themselves. */
  suggestedDay?: string | null;
  /** Shown under the place, e.g. that the photos know where they were taken. */
  placeHint?: string;
  submitLabel: string;
  /** Adds a back button. */
  onBack?: () => void;
  /** More fields, shown last. */
  children?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [chosenDay, setChosenDay] = useState(values.dateOn ?? null);
  const isSuggested = chosenDay === null && suggestedDay !== null;

  return (
    <form
      // Not action={formAction}: React would clear what was typed if saving fails.
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="card flex flex-col gap-4 p-4"
    >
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
          {placeHint && <p className="mt-1 text-sm text-success">{placeHint}</p>}
        </div>
        <div>
          <label htmlFor="dateOn" className="label">
            Day
          </label>
          <input
            id="dateOn"
            name="dateOn"
            type="date"
            value={chosenDay ?? suggestedDay ?? ""}
            onChange={(event) => setChosenDay(event.target.value)}
            className="input"
          />
          {isSuggested && (
            <p className="mt-1 text-sm text-success">Filled in from your photos.</p>
          )}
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
      {children}
      <div className="flex flex-wrap items-center gap-3">
        {onBack && (
          <button type="button" onClick={onBack} disabled={pending} className="btn-outline">
            Back
          </button>
        )}
        <button type="submit" disabled={pending} aria-busy={pending} className="btn-primary">
          {pending ? "Saving…" : submitLabel}
        </button>
        {state?.error && <p className="text-sm font-semibold text-coral-dark">{state.error}</p>}
        {state?.saved && !pending && <p className="text-sm font-semibold text-success">Saved.</p>}
      </div>
    </form>
  );
}
