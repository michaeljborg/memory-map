"use client";

import { type ReactNode, startTransition, useActionState, useState } from "react";
import type { FormState } from "./actions";

type Values = {
  title?: string | null;
  placeName?: string | null;
  location?: string | null;
  dateOn?: string | null;
  description?: string | null;
};

export function EntryForm({
  action,
  values = {},
  suggestedDay = null,
  suggestedLocation = null,
  submitLabel,
  pendingLabel = "Saving…",
  disabled = false,
  isEdited = false,
  onBack,
  children,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  values?: Values;
  /** Fills in the day, e.g. from photos, until someone sets it themselves. */
  suggestedDay?: string | null;
  /** Fills in the location the same way. */
  suggestedLocation?: string | null;
  submitLabel: string;
  /** Shown on the button while saving. */
  pendingLabel?: string;
  disabled?: boolean;
  /** Whether something changed since it was last saved. */
  isEdited?: boolean;
  /** Adds a back button. */
  onBack?: () => void;
  /** More fields, shown last. */
  children?: ReactNode;
}) {
  const [typedLocation, setTypedLocation] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState(async (state: FormState, formData: FormData) => {
    const result = await action(state, formData);
    // Once saved, show the location as it's stored.
    if (result?.saved) {
      startTransition(() =>
        setTypedLocation((typed) => (typed === formData.get("location") ? null : typed)),
      );
    }
    return result;
  }, undefined);
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const storedDay = values.dateOn ?? null;
  const isSuggested = chosenDay === null && storedDay === null && suggestedDay !== null;
  const storedLocation = values.location ?? null;
  const isLocationSuggested =
    typedLocation === null && storedLocation === null && suggestedLocation !== null;

  return (
    <form
      // Not action={formAction}: React would clear what was typed if saving fails.
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="card p-4"
    >
      <div inert={pending} className="flex flex-col gap-4">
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
            <label htmlFor="location" className="label">
              Location (optional)
            </label>
            <input
              id="location"
              name="location"
              value={typedLocation ?? storedLocation ?? suggestedLocation ?? ""}
              onChange={(event) => setTypedLocation(event.target.value)}
              placeholder="43.62058, -79.37869"
              autoComplete="off"
              className="input"
            />
            {isLocationSuggested && (
              <p className="mt-1 text-sm text-success">Filled in from your photos.</p>
            )}
          </div>
          {/* Beside the place on wide screens, with the location below it. */}
          <div className="sm:col-start-2 sm:row-start-1">
            <label htmlFor="dateOn" className="label">
              Day
            </label>
            <input
              id="dateOn"
              name="dateOn"
              type="date"
              value={chosenDay ?? storedDay ?? suggestedDay ?? ""}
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
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {onBack && (
          <button type="button" onClick={onBack} disabled={pending} className="btn-outline">
            Back
          </button>
        )}
        <button type="submit" disabled={pending || disabled} aria-busy={pending} className="btn-primary">
          {pending ? pendingLabel : submitLabel}
        </button>
        {state?.error && !pending && <p className="text-sm font-semibold text-coral-dark">{state.error}</p>}
        {state?.saved && !pending && !isEdited && <p className="text-sm font-semibold text-success">Saved.</p>}
      </div>
    </form>
  );
}
