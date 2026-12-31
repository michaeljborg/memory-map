"use client";

import { type CSSProperties, useState, useTransition } from "react";
import { monthTint, previewDecorations } from "../path/season-scenes";
import { SeasonPicture } from "../path/seasons";
import { savePathLook } from "./actions";
import { lookStyle, type PathLook, SOFTEST } from "./path-look";

/** The background of the path. Every change is saved right away. */
export function PathLookForm({
  initialLook,
  month,
}: {
  initialLook: PathLook;
  /** The month to show in the preview, like "2026-12". */
  month: string;
}) {
  const [look, setLook] = useState(initialLook);
  const [hasFailed, setHasFailed] = useState(false);
  const [, startSaving] = useTransition();
  const isSolid = look.background === "solid";

  function change(part: Partial<PathLook>) {
    const next = { ...look, ...part };
    setLook(next);
    startSaving(async () => {
      try {
        await savePathLook(next);
        setHasFailed(false);
      } catch {
        setHasFailed(true);
      }
    });
  }

  return (
    <section className="card p-4" aria-labelledby="path-look">
      <h2 id="path-look" className="font-display text-xl font-semibold">
        Path background
      </h2>

      <Preview look={look} month={month} />

      <fieldset className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-lavender p-1">
        <legend className="sr-only">Background</legend>
        {(["seasons", "solid"] as const).map((background) => (
          <label
            key={background}
            className="grid h-11 cursor-pointer place-items-center rounded-xl font-semibold transition-colors has-checked:bg-plum has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name="background"
              checked={look.background === background}
              onChange={() => change({ background })}
              className="sr-only"
            />
            {background === "seasons" ? "Seasons" : "Solid"}
          </label>
        ))}
      </fieldset>

      {/* These only change the seasons. */}
      <fieldset disabled={isSolid} className="mt-2 transition-opacity disabled:opacity-40">
        <legend className="sr-only">Seasons</legend>
        <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 font-semibold">
          Animation
          <input
            type="checkbox"
            role="switch"
            checked={look.isAnimated}
            onChange={(event) => change({ isAnimated: event.target.checked })}
            className="relative h-8 w-14 shrink-0 cursor-pointer appearance-none rounded-full bg-ink/20 transition-colors before:absolute before:top-1 before:left-1 before:h-6 before:w-6 before:rounded-full before:bg-white before:transition-transform checked:bg-plum checked:before:translate-x-6 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:before:transition-none"
          />
        </label>
        <p className="mb-2 hidden text-sm text-muted motion-reduce:block">
          This device is set to reduce motion, so nothing moves either way.
        </p>
        <div className="border-t-2 border-ink/10 pt-3">
          <label htmlFor="softness" className="font-semibold">
            Softness
          </label>
          <input
            id="softness"
            type="range"
            min={1}
            max={SOFTEST}
            step={1}
            value={look.softness}
            aria-valuetext={`${look.softness} of ${SOFTEST}`}
            onChange={(event) => change({ softness: Number(event.target.value) })}
            className="mt-1 block h-11 w-full cursor-pointer accent-plum"
          />
          <div aria-hidden className="flex justify-between text-sm text-muted">
            <span>Bolder</span>
            <span>Softer</span>
          </div>
        </div>
      </fieldset>

      <div role="status">
        {hasFailed && <p className="notice mt-4">That didn&apos;t save. Try again.</p>}
      </div>
    </section>
  );
}

/** A piece of the path in this month's season. */
function Preview({ look, month }: { look: PathLook; month: string }) {
  return (
    <div
      aria-hidden
      style={{ ...lookStyle(look), backgroundColor: monthTint(month) } as CSSProperties}
      className="relative mt-3 h-44 overflow-hidden rounded-2xl transition-colors"
    >
      <div className="absolute left-1/2 h-full w-0">
        {look.background === "seasons" &&
          previewDecorations(month).map((decoration, i) => (
            <SeasonPicture key={i} decoration={decoration} isAnimated={look.isAnimated} />
          ))}
      </div>
      <svg viewBox="-60 0 120 176" className="absolute left-1/2 h-full -translate-x-1/2 fill-none">
        <path d="M-14-10C-2 50 14 120 16 190" className="stroke-trail" strokeWidth={22} />
        <path d="M-14-10C-2 50 14 120 16 190" stroke="white" strokeWidth={3} strokeDasharray="10 12" />
      </svg>
    </div>
  );
}
