"use client";

import { unstable_rethrow, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { MAX_POLAROIDS } from "@/lib/polaroids";
import { PolaroidPile } from "../../polaroid-pile";
import { createEntry, type FormState, setPolaroids } from "../actions";
import { EntryForm } from "../entry-form";
import { readPhotoInfo, uploadPhotos } from "../photo-upload";
import { CaptionFields } from "./caption-fields";
import { PhotoInput } from "./photo-input";
import { PolaroidStep } from "./polaroid-step";
import { addToSelection, firstDay, firstLocation, isFull, pickedPolaroids, type Selection } from "./selection";

const STEPS = ["photos", "favourites", "details"] as const;
type Step = (typeof STEPS)[number];

/** Saves which photos are the polaroids, by their saved ids. False if that failed. */
async function savePolaroids(entryId: string, photoIds: string[], full: boolean): Promise<boolean> {
  if (photoIds.length < (full ? 2 : 1)) return true; // nothing to put in order
  try {
    return !(await setPolaroids(entryId, photoIds, full)).error;
  } catch (error) {
    unstable_rethrow(error);
    return false;
  }
}

/** Adds a date in three steps: its photos, its polaroids, then the details and descriptions. */
export function NewEntryForm({
  showOnPath,
}: {
  /** Whether to open the new date on the path afterwards, instead of going to the list of dates. */
  showOnPath: boolean;
}) {
  const router = useRouter();
  const [selection, setSelection] = useState<Selection>({ photos: [], polaroids: [] });
  const [reading, setReading] = useState(false);
  const [uploaded, setUploaded] = useState<number | null>(null);
  const { photos } = selection;

  // The step is in the URL, so the browser's back button goes back a step, not off the page.
  const wanted = useSearchParams().get("step");
  const step: Step =
    wanted === "details" ? "details" : wanted === "favourites" && photos.length > 0 ? "favourites" : "photos";

  function goTo(next: Step) {
    window.history.pushState(null, "", `?step=${next}`);
  }

  /** Back to the screen this was opened from, or the list of dates if it was opened directly. */
  function leave() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  async function add(files: File[]) {
    if (files.length === 0) return;
    setReading(true);
    const added = await Promise.all(
      files.map(async (file) => ({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        info: await readPhotoInfo(file),
        caption: "",
      })),
    );
    setSelection((current) => addToSelection(current, added));
    setReading(false);
    if (step === "photos") goTo("favourites");
  }

  function setCaption(id: string, caption: string) {
    setSelection(({ photos, polaroids }) => ({
      polaroids,
      photos: photos.map((photo) => (photo.id === id ? { ...photo, caption } : photo)),
    }));
  }

  async function save(state: FormState, formData: FormData): Promise<FormState> {
    let entryId: string;
    try {
      const created = await createEntry(state, formData);
      if (!created?.id) return created;
      entryId = created.id;
    } catch (error) {
      unstable_rethrow(error); // e.g. signed out: let Next.js go to the login page
      return { error: "Couldn't save the date. Check your connection and try again." };
    }

    setUploaded(0);
    // Polaroids go first, so they're saved even if the page is closed partway.
    const polaroids = pickedPolaroids(selection);
    const { ids, failed } = await uploadPhotos(
      entryId,
      [...polaroids, ...photos.filter((photo) => !polaroids.includes(photo))],
      (_index, { state }) => {
        if (state === "done") setUploaded((count) => (count ?? 0) + 1);
      },
      // The form already offered the photos' location, so if it's empty it was cleared on purpose.
      false,
    );
    // Photos are saved in the order their uploads finish, so the polaroids are set afterwards.
    // If one didn't upload, the next photo fills in, unless fewer were chosen.
    const full = polaroids.length === 0 || isFull(selection);
    const saved = ids.slice(0, full ? undefined : polaroids.length).filter((id) => id !== null);
    const polaroidsSaved = await savePolaroids(entryId, saved.slice(0, MAX_POLAROIDS), full);

    if (failed === 0 && polaroidsSaved) {
      router.replace(showOnPath ? `/path?open=${entryId}` : "/");
    } else {
      // The date exists now, so what failed is put right on its own page.
      const query = new URLSearchParams();
      if (failed > 0) query.set("failed", String(failed));
      if (!polaroidsSaved) query.set("choose", "1");
      router.replace(`/entries/${entryId}?${query}#photos`);
    }
    return undefined;
  }

  const saving = uploaded !== null;

  // Every step stays mounted, so going back and forth keeps what was typed.
  return (
    <>
      <StepBars step={step} hidden={saving} />

      <StepSection
        isShown={step === "photos" && !saving}
        title="Add your photos"
        intro="Pick as many as you like. If they know when they were taken, we'll fill in the day."
      >
        <PhotoInput onPick={add} disabled={reading} className="min-h-64 gap-4 p-6">
          <span aria-hidden className="flex">
            <span className="h-20 w-16 -rotate-8 bg-white p-1.5 pb-4 shadow-md">
              <span className="block h-full bg-[#b5e6ff]" />
            </span>
            <span className="z-1 -mx-3 h-20 w-16 -translate-y-2 bg-white p-1.5 pb-4 shadow-md">
              <span className="block h-full bg-[#ffcadb]" />
            </span>
            <span className="h-20 w-16 rotate-8 bg-white p-1.5 pb-4 shadow-md">
              <span className="block h-full bg-[#ffeeb8]" />
            </span>
          </span>
          <span className="btn-primary" aria-busy={reading}>
            {reading ? "Reading photos…" : photos.length > 0 ? "Add more photos" : "Choose photos"}
          </span>
          <span className="text-sm max-md:hidden">or drop them here</span>
        </PhotoInput>
        <div className="mx-auto mt-5 flex w-fit flex-col gap-3">
          {photos.length > 0 ? (
            <button type="button" onClick={() => goTo("favourites")} className="btn-outline">
              Continue with {photos.length} {photos.length === 1 ? "photo" : "photos"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => goTo("details")}
              disabled={reading}
              className="btn-secondary"
            >
              Skip, no photos yet
            </button>
          )}
          <button type="button" onClick={leave} disabled={reading} className="btn-secondary">
            ← Go back
          </button>
        </div>
      </StepSection>

      <StepSection
        isShown={step === "favourites" && !saving}
        title={photos.length > MAX_POLAROIDS ? `Choose up to ${MAX_POLAROIDS} favourites` : "Choose your favourites"}
      >
        <PolaroidStep
          selection={selection}
          onChange={setSelection}
          onAdd={add}
          busy={reading}
          onBack={() => window.history.back()}
          onNext={() => goTo("details")}
        />
      </StepSection>

      <StepSection isShown={step === "details" && !saving} title="What did you do?">
        <EntryForm
          action={save}
          suggestedDay={firstDay(photos)}
          suggestedLocation={firstLocation(photos)}
          submitLabel="Create date"
          onBack={() => window.history.back()}
        >
          <CaptionFields photos={pickedPolaroids(selection)} onChange={setCaption} />
        </EntryForm>
      </StepSection>

      {saving && (
        <div className="pt-6 text-center">
          <PolaroidPile
            photos={pickedPolaroids(selection).map(({ previewUrl, caption }) => ({
              url: previewUrl,
              caption,
            }))}
            className="pointer-events-none max-w-72"
          />
          <h1 className="title mt-6">Saving your date…</h1>
          {photos.length > 0 && (
            <>
              <progress
                value={uploaded}
                max={photos.length}
                aria-label="Photos uploaded"
                className="progress mt-4 w-full max-w-72"
              />
              <p className="mt-2 text-sm text-muted">
                {uploaded} of {photos.length} photos. Keep this page open.
              </p>
            </>
          )}
        </div>
      )}
    </>
  );
}

function StepBars({ step, hidden }: { step: Step; hidden: boolean }) {
  const current = STEPS.indexOf(step);
  return (
    <div
      hidden={hidden}
      role="img"
      aria-label={`Step ${current + 1} of ${STEPS.length}`}
      className="mb-5 flex gap-2"
    >
      {STEPS.map((name, i) => (
        <span
          key={name}
          className={`h-2.5 flex-1 rounded-full transition-colors duration-300 ${
            i <= current ? "bg-coral" : "bg-ink/10"
          }`}
        />
      ))}
    </div>
  );
}

function StepSection({
  isShown,
  title,
  intro,
  children,
}: {
  isShown: boolean;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const wasShown = useRef(isShown);

  // Start each new step at its top, for the eye and for screen readers.
  useEffect(() => {
    if (isShown && !wasShown.current) {
      window.scrollTo({ top: 0, behavior: "instant" });
      heading.current?.focus({ preventScroll: true });
    }
    wasShown.current = isShown;
  }, [isShown]);

  return (
    <section hidden={!isShown} className="animate-panel motion-reduce:animate-none">
      <h1 ref={heading} tabIndex={-1} className="title outline-none">
        {title}
      </h1>
      {intro && <p className="mt-1 text-muted">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
