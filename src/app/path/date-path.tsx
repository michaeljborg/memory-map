"use client";

import Link from "next/link";
import { type CSSProperties, memo, useEffect, useLayoutEffect, useMemo, useReducer, useRef } from "react";
import { flushSync } from "react-dom";
import { formatDay } from "../format";
import { lookStyle, type PathLook } from "../settings/path-look";
import { DateDetails } from "./date-details";
import { monthStyle } from "./month-looks";
import { monthTint } from "./season-scenes";
import { Seasons } from "./seasons";
import { TopTint } from "./top-tint";
import { BANNER, ROW, textWidth, trailX } from "./trail";

export type PathPhoto = { url: string; smallUrl: string; caption: string | null };

export type PathDate = {
  id: string;
  title: string;
  placeName: string | null;
  /** "2026-12-15", or null if no day is set yet. */
  dateOn: string | null;
  description: string | null;
  photoCount: number;
  /** How many of the first photos show as polaroids. */
  polaroidCount: number;
  /** All of the date's photos. The first is its cover, and the first few are its polaroids. */
  photos: PathPhoto[];
  /** The date's own page. */
  href: string;
};

type Month = {
  key: string;
  label: string;
  dates: PathDate[];
  /** How far down the trail it starts, in rows. */
  trailStart: number;
};

// The trail's centre line and how far it swings come from --axis and --swing, set in DatePath, so it
// can slim down to the left on phones while a date is open. Each piece slides there by itself, so
// every piece needs the SLIDE classes and has to be there before the slide starts, or the trail breaks.
const SLIDE = "duration-500 ease-in-out motion-reduce:transition-none";
/** How far down the screen the middle of an opened date ends up, just under its month bar. */
const OPEN_Y = 138;

/** The piece of trail behind one month, lined up with the months before and after it. */
function trailPoints(trailStart: number, rows: number): string {
  const steps = rows * 12;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const row = (i / steps) * rows;
    return `${trailX(trailStart + row).toFixed(3)},${(row * ROW).toFixed(1)}`;
  }).join(" ");
}

type Open = {
  selectedId: string | null;
  /** The date that was open before, whose details are fading out. */
  closingId: string | null;
  /** How tall the month of the open date has to be to fit its details. */
  fit: { id: string; height: number } | null;
};

export type OpenAction =
  | { type: "toggle"; id: string }
  | { type: "close" }
  /** Closed by scrolling its details off screen. Its month stays tall until "shrink". */
  | { type: "scrolledAway" }
  | { type: "shrink" }
  | { type: "faded" }
  | { type: "measured"; id: string; height: number };

function openReducer(state: Open, action: OpenAction): Open {
  const { selectedId, fit } = state;
  switch (action.type) {
    case "toggle":
      if (action.id !== selectedId) return { selectedId: action.id, closingId: selectedId, fit };
      return { selectedId: null, closingId: selectedId, fit: null };
    case "close":
      return { selectedId: null, closingId: selectedId, fit: null };
    case "scrolledAway":
      return { selectedId: null, closingId: selectedId, fit };
    case "shrink":
      return { ...state, fit: null };
    case "faded":
      return { ...state, closingId: null };
    case "measured":
      if (fit?.id === action.id && fit.height === action.height) return state;
      return { ...state, fit: { id: action.id, height: action.height } };
  }
}

function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function centerY(element: Element): number {
  const { top, height } = element.getBoundingClientRect();
  return top + height / 2;
}

/** Groups dates by month, newest first. Dates without a day go first, as on the home page. */
function groupByMonth(dates: PathDate[]): Month[] {
  const sorted = [...dates].sort((a, b) =>
    (b.dateOn ?? "9999").localeCompare(a.dateOn ?? "9999"),
  );
  const months: Month[] = [];
  sorted.forEach((date) => {
    const key = date.dateOn?.slice(0, 7) ?? "no-day";
    const current = months.at(-1);
    if (current?.key === key) {
      current.dates.push(date);
    } else {
      const label = date.dateOn ? monthLabel(key) : "No day yet";
      // The trail carries on behind the banners, so it comes out from under one where it's heading.
      const trailStart = current ? current.trailStart + current.dates.length + BANNER / ROW : 0;
      months.push({ key, label, dates: [date], trailStart });
    }
  });
  return months;
}

/** How tall a month is under its banner: its rows, or more while it has to fit open details. */
function monthHeight(dates: PathDate[], fit: Open["fit"]): number {
  const rows = dates.length * ROW;
  return fit && dates.some(({ id }) => id === fit.id) ? Math.max(rows, fit.height) : rows;
}

export function DatePath({
  dates,
  look,
  initialId = null,
}: {
  dates: PathDate[];
  look: PathLook;
  /** A date to start with open. */
  initialId?: string | null;
}) {
  const months = useMemo(() => groupByMonth(dates), [dates]);
  const monthKeys = useMemo(() => months.map(({ key }) => key), [months]);
  const [{ selectedId, closingId, fit }, dispatch] = useReducer(openReducer, {
    selectedId: initialId,
    closingId: null,
    fit: null,
  });
  const root = useRef<HTMLDivElement>(null);
  const scrolledTo = useRef<string | null>(null);
  const isTouching = useRef(false);

  function findStop(id: string) {
    return root.current?.querySelector<HTMLElement>(`[data-date="${CSS.escape(id)}"]`);
  }

  useEffect(() => {
    if (!closingId) return;
    // Once everything has stopped moving, as removing the photos takes a moment.
    const timer = setTimeout(() => dispatch({ type: "faded" }), 600);
    return () => clearTimeout(timer);
  }, [closingId]);

  // Bring the opened date to the top of the screen, just under its month bar.
  useLayoutEffect(() => {
    const path = root.current;
    if (!path) return;
    if (!selectedId) {
      if (!fit) {
        path.style.paddingBottom = "";
        // Closed on purpose, so go back to where it was opened from.
        if (scrolledTo.current) findStop(scrolledTo.current)?.focus({ preventScroll: true });
      }
      scrolledTo.current = null;
      return;
    }
    const stop = findStop(selectedId);
    if (!stop || fit?.id !== selectedId) return;

    // Months are still growing and shrinking, so work out where everything will end up.
    let changeAbove = 0;
    let change = 0;
    for (const month of path.querySelectorAll<HTMLElement>("[data-height]")) {
      const left = Number(month.dataset.height) - month.offsetHeight;
      change += left;
      if (month.getBoundingClientRect().bottom < centerY(stop)) changeAbove += left;
    }
    const top = window.scrollY + centerY(stop) + changeAbove - OPEN_Y;
    const padding = parseFloat(getComputedStyle(path).paddingBottom);
    const below = window.scrollY + path.getBoundingClientRect().bottom - padding - top;

    // Just enough space under the path for the last dates to get to the top too.
    const makeRoom = (height: number) => {
      path.style.paddingBottom = `max(0px, 100lvh - ${Math.floor(height)}px)`;
    };
    makeRoom(below + Math.min(0, change));
    const timer = setTimeout(() => makeRoom(below + change), 600);

    if (scrolledTo.current !== selectedId) {
      scrolledTo.current = selectedId;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top, behavior: calm ? "instant" : "smooth" });
    }
    return () => clearTimeout(timer);
  }, [selectedId, fit]);

  useEffect(() => {
    const onTouch = (event: TouchEvent) => {
      isTouching.current = event.touches.length > 0;
    };
    const events = ["touchstart", "touchend", "touchcancel"] as const;
    events.forEach((name) => window.addEventListener(name, onTouch, { passive: true }));
    return () => events.forEach((name) => window.removeEventListener(name, onTouch));
  }, []);

  // When a date closes because it was scrolled away, its month stays tall until the scrolling
  // stops. Shrinking it means correcting the scroll position, which would fight the scrolling.
  useEffect(() => {
    if (selectedId || !fit) return;
    const shrink = () => {
      const month = findStop(fit.id)?.closest<HTMLElement>("[data-height]");
      const stops = Array.from(root.current?.querySelectorAll("[data-date]") ?? []);
      const stop = stops.find((element) => centerY(element) > 0);
      if (!month || !stop) return dispatch({ type: "shrink" });

      const { top, bottom } = month.getBoundingClientRect();
      const isExtraVisible = bottom > 80 && top + Number(month.dataset.rows) < window.innerHeight;
      if (isExtraVisible) return dispatch({ type: "shrink" });
      const y = centerY(stop);
      flushSync(() => dispatch({ type: "shrink" }));
      const scene = root.current?.querySelector(`[data-scene="${month.closest("section")?.id}"]`);
      for (const element of [month, scene]) {
        element?.getAnimations().forEach((animation) => animation.finish());
      }
      const moved = centerY(stop) - y;
      if (moved) window.scrollBy({ top: moved, behavior: "instant" });
    };
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => (isTouching.current ? wait() : shrink()), 150);
    };
    wait();
    window.addEventListener("scroll", wait, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", wait);
    };
  }, [selectedId, fit]);

  useEffect(() => {
    if (!selectedId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dispatch({ type: "close" });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId]);

  return (
    // No browser scroll anchoring: we do that ourselves, as Safari may not.
    // Clipped on phones, where details that are fading out can reach below the end of the path. They
    // would keep the page too tall, and it would jump once they're gone.
    <div
      ref={root}
      style={lookStyle(look) as CSSProperties}
      className={`relative isolate [overflow-anchor:none] max-md:-mx-4 max-md:overflow-clip max-md:px-4 ${
        selectedId ? "" : `transition-[padding] ${SLIDE}`
      }`}
    >
      {look.background === "seasons" && (
        <Seasons
          months={months.map(({ key, dates, trailStart }) => ({
            key,
            trailStart,
            rows: dates.length,
            height: monthHeight(dates, fit),
          }))}
          openId={selectedId}
          isAnimated={look.isAnimated}
          slide={SLIDE}
        />
      )}
      <TopTint path={root} monthKeys={monthKeys} />
      <div
        // With a date open the path moves left to make room: a slim trail under full-width month
        // bars on phones, a narrower path on tablets, and full size on large screens.
        // The dates follow data-open by CSS, so that opening one only re-renders its own month.
        data-open={selectedId ? "" : undefined}
        className={`group/path pb-10 transition-[width,margin] ${SLIDE} [--axis:50%] [--swing:76px] ${
          selectedId
            ? "ml-0 w-full max-md:[--axis:46px] max-md:[--swing:14px] md:w-80 lg:ml-[calc(50%-29rem)] lg:w-md"
            : "ml-[max(0px,calc(50%-14rem))] w-[min(100%,28rem)]"
        }`}
      >
        <div className="mb-4 flex justify-center">
          <Link
            href="/entries/new"
            className="empty flex h-15 items-center bg-card px-6 font-semibold transition-colors hover:border-coral hover:text-ink"
          >
            + Add our next date
          </Link>
        </div>
        {months.map((month) => {
          const has = (id: string | null) => month.dates.some((date) => date.id === id);
          return (
            <MonthSection
              key={month.key}
              month={month}
              selectedId={has(selectedId) ? selectedId : null}
              closingId={has(closingId) ? closingId : null}
              height={monthHeight(month.dates, fit)}
              dispatch={dispatch}
            />
          );
        })}
        {/* Where it all started. The trail runs into the top of it. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG, with nothing to optimise */}
        <img
          id="path-end"
          src="/our-bench.svg"
          alt="The two of us on a bench, watching the sun set over the water"
          width={344}
          height={232}
          className="relative h-auto w-full rounded-[22px] shadow-[0_6px_0_0_#d9785f]"
        />
      </div>
    </div>
  );
}

const MonthSection = memo(function MonthSection({
  month,
  selectedId,
  closingId,
  height,
  dispatch,
}: {
  month: Month;
  /** The open date and the one fading out, if they're in this month. */
  selectedId: string | null;
  closingId: string | null;
  /** How tall it is under its banner: its rows, or more to fit open details. */
  height: number;
  dispatch: (action: OpenAction) => void;
}) {
  const rowsHeight = month.dates.length * ROW;
  const points = trailPoints(month.trailStart, month.dates.length);
  const trailEnd = trailX(month.trailStart + month.dates.length);

  return (
    <section
      id={month.key}
      aria-labelledby={`${month.key}-title`}
      style={{ ...monthStyle(month.key), "--tint": monthTint(month.key) } as CSSProperties}
    >
      <div className="@container sticky top-3 z-10 flex h-18 items-center rounded-[22px] bg-(--month) px-5 text-(--month-text) shadow-[0_6px_0_0_var(--month-edge)]">
        <div
          aria-hidden
          // The picture keeps its size and is cut off on the left. On banners narrower than
          // most phones' (318px inside the padding) it also moves right, clear of the title.
          className="absolute inset-0 rounded-[inherit] bg-(image:--month-art) bg-size-[auto_100%] bg-position-[right_min(0px,(100cqw-318px)*0.8)_top_0px] bg-no-repeat"
        />
        <div className="relative">
          <h2 id={`${month.key}-title`} className="font-display text-xl leading-tight font-semibold">
            {month.label}
          </h2>
          <p className="text-sm font-semibold">
            {month.dates.length} {month.dates.length === 1 ? "date" : "dates"}
          </p>
        </div>
      </div>

      {/* On phones the details lie over this, next to the slim trail, and the month grows to fit them. */}
      <div className="max-md:relative">
        <div
          data-rows={rowsHeight}
          data-height={height}
          className={`relative transition-[height] ${SLIDE}`}
          style={{ height }}
        >
          <svg
            aria-hidden
            viewBox={`-1 0 2 ${rowsHeight}`}
            preserveAspectRatio="none"
            style={{ height: rowsHeight }}
            className={`absolute top-0 left-(--axis) w-[calc(var(--swing)*2)] -translate-x-1/2 overflow-visible fill-none transition-[left,width] ${SLIDE}`}
            strokeLinejoin="round"
          >
            <polyline
              points={points}
              vectorEffect="non-scaling-stroke"
              className="stroke-trail"
              strokeWidth={22}
            />
            <polyline
              points={points}
              vectorEffect="non-scaling-stroke"
              className="stroke-white"
              strokeWidth={3}
              strokeDasharray="10 12"
            />
          </svg>
          <TrailExtension top={rowsHeight} x={trailEnd} />
          <ol>
            {month.dates.map((date, i) => (
              <DateStop
                key={date.id}
                date={date}
                x={trailX(month.trailStart + i + 0.5)}
                y={(i + 0.5) * ROW}
                isMonthOpen={selectedId !== null}
                isSelected={date.id === selectedId}
                dispatch={dispatch}
              />
            ))}
          </ol>
        </div>
        {month.dates.map(
          (date, i) =>
            (date.id === selectedId || date.id === closingId) && (
              <DateDetails
                key={date.id}
                date={date}
                stopY={(i + 0.5) * ROW}
                isClosing={date.id !== selectedId}
                dispatch={dispatch}
              />
            ),
        )}
      </div>
    </section>
  );
});

/**
 * Runs the trail straight on to the next month while open details make a month taller (phones).
 * Striped by a background, as browsers stretch the dashes of an SVG while it grows.
 */
function TrailExtension({ top, x }: { top: number; x: number }) {
  return (
    <div
      aria-hidden
      className={`absolute w-[22px] -translate-x-1/2 bg-trail bg-[linear-gradient(white_10px,transparent_0)] bg-size-[3px_22px] bg-top bg-repeat-y transition-[left] md:hidden ${SLIDE}`}
      style={{
        top,
        height: `calc(100% - ${top}px)`,
        left: `calc(var(--axis) + var(--swing) * ${x.toFixed(3)})`,
      }}
    />
  );
}

function DateStop({
  date,
  x,
  y,
  isMonthOpen,
  isSelected,
  dispatch,
}: {
  date: PathDate;
  /** -1 (far left) to 1 (far right). */
  x: number;
  y: number;
  isMonthOpen: boolean;
  isSelected: boolean;
  dispatch: (action: OpenAction) => void;
}) {
  // The text goes on whichever side of the node has more room.
  const textOnLeft = x > 0;
  const width = textWidth(x);
  const coverUrl = date.photos[0]?.smallUrl;
  const text = (
    // With a date open the path has moved over the pictures of the seasons, so the text gets the
    // month's colour behind it.
    <span className="inline-block rounded-xl transition-[background-color,box-shadow] duration-300 group-data-open/path:bg-(--tint) group-data-open/path:shadow-[0_0_8px_5px_var(--tint)] motion-reduce:transition-none">
      <span className="line-clamp-2 leading-tight font-semibold">{date.title}</span>
      {date.placeName && (
        <span className="my-0.5 block text-sm leading-tight wrap-break-word text-ink/75">{date.placeName}</span>
      )}
      <span className="block text-xs text-ink/75">{formatDay(date.dateOn) ?? "No day yet"}</span>
      {date.photoCount > 0 && (
        <span className="block text-xs text-ink/75">
          {date.photoCount} {date.photoCount === 1 ? "photo" : "photos"}
        </span>
      )}
    </span>
  );
  const textClass =
    "absolute top-1/2 -translate-y-1/2 transition-opacity duration-200 motion-reduce:transition-none";

  return (
    <li>
      <button
        type="button"
        data-date={date.id}
        aria-expanded={isSelected}
        aria-label={`${date.title}, ${formatDay(date.dateOn) ?? "no day yet"}`}
        onClick={() => dispatch({ type: "toggle", id: date.id })}
        className={`group absolute -translate-1/2 cursor-pointer transition-[left] ${SLIDE}`}
        style={{ top: y, left: `calc(var(--axis) + var(--swing) * ${x.toFixed(3)})` }}
      >
        <span
          className={`flex size-19 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-(--month) font-display text-3xl font-semibold text-(--month-text) shadow-[0_6px_0_0_var(--month-edge)] transition duration-300 ease-spring group-hover:-translate-y-0.5 group-active:translate-y-1 group-active:shadow-[0_2px_0_0_var(--month-edge)] group-active:duration-75 motion-reduce:transition-none ${
            isSelected
              ? "scale-110 ring-4 ring-ink max-md:scale-87"
              : "max-md:group-data-open/path:scale-79"
          }`}
        >
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- private photos are served by our own route
            <img src={coverUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          ) : (
            <span aria-hidden>{date.dateOn ? Number(date.dateOn.slice(8)) : "?"}</span>
          )}
        </span>
        {/* On phones with a date open, text is right of the slim trail, except in the open month,
            where the details take that space. Text on the left fades over to a copy on the right. */}
        <span
          className={`${textClass} ${textOnLeft ? "right-full mr-3 text-right" : "left-full ml-3 text-left"} ${
            isMonthOpen
              ? "max-md:pointer-events-none max-md:opacity-0"
              : textOnLeft
                ? "max-md:group-data-open/path:pointer-events-none max-md:group-data-open/path:opacity-0"
                : ""
          }`}
          style={{ width }}
        >
          {text}
        </span>
        {textOnLeft && (
          <span
            className={`${textClass} pointer-events-none left-full ml-1 text-left opacity-0 md:hidden ${
              isMonthOpen
                ? ""
                : "group-data-open/path:pointer-events-auto group-data-open/path:opacity-100 group-data-open/path:delay-200"
            }`}
            style={{ width }}
          >
            {text}
          </span>
        )}
      </button>
    </li>
  );
}
