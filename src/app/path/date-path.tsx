"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatDay } from "../format";
import { DateDetails } from "./date-details";

export type PathPhoto = { url: string; caption: string | null };

export type PathDate = {
  id: string;
  title: string;
  placeName: string | null;
  /** "2026-12-15", or null if no day is set yet. */
  dateOn: string | null;
  description: string | null;
  photoCount: number;
  /** All of the date's photos. The first is its cover, and the first few are its polaroids. */
  photos: PathPhoto[];
  /** The date's own page. Null for sample dates, which have none. */
  href: string | null;
};

type Month = { key: string; label: string; dates: PathDate[]; firstIndex: number };

// Path geometry in px. The trail is a sine wave and every date sits on it, one per row.
// Its centre line, how far it swings and how big the dates are come from --axis, --swing and
// --node, set in DatePath, so it can slim down to the left on phones while a date is open.
const WIDTH = 320;
const ROW = 300;
const SWING = 76;
const NODE = 76;
const ROWS_PER_WAVE = 8;

/**
 * Where the trail is, `row` rows down the whole path: -1 is far left, 1 is far right.
 * Rounded because the server and browser can disagree on the last digits of Math.sin, which
 * React reports as a hydration mismatch.
 */
function trailX(row: number): number {
  return Math.round(Math.sin((row * 2 * Math.PI) / ROWS_PER_WAVE) * 1000) / 1000;
}

/** The piece of trail behind one month, lined up with the months before and after it. */
function trailPoints(firstIndex: number, rows: number): string {
  const steps = rows * 12;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const row = (i / steps) * rows;
    return `${trailX(firstIndex + row).toFixed(3)},${(row * ROW).toFixed(1)}`;
  }).join(" ");
}

// One colour per month in turn. Full class names, so Tailwind can find them.
const THEMES = [
  {
    banner: "bg-coral text-white shadow-coral-dark",
    node: "bg-coral text-white shadow-coral-dark",
  },
  {
    banner: "bg-gold text-ink shadow-gold-dark",
    node: "bg-gold text-ink shadow-gold-dark",
  },
  {
    banner: "bg-mint text-ink shadow-mint-dark",
    node: "bg-mint text-ink shadow-mint-dark",
  },
  {
    banner: "bg-grape text-white shadow-grape-dark",
    node: "bg-grape text-white shadow-grape-dark",
  },
  {
    banner: "bg-candy text-ink shadow-candy-dark",
    node: "bg-candy text-ink shadow-candy-dark",
  },
];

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
  sorted.forEach((date, index) => {
    const key = date.dateOn?.slice(0, 7) ?? "no-day";
    const current = months.at(-1);
    if (current?.key === key) {
      current.dates.push(date);
    } else {
      const label = date.dateOn ? monthLabel(key) : "No day yet";
      months.push({ key, label, dates: [date], firstIndex: index });
    }
  });
  return months;
}

export function DatePath({ dates }: { dates: PathDate[] }) {
  const months = groupByMonth(dates);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = dates.find((date) => date.id === selectedId);
  const openedFrom = useRef<HTMLElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const keepInPlace = useRef<{ stop: Element; y: number } | null>(null);

  function toggle(id: string, stop: HTMLElement) {
    openedFrom.current = stop;
    setSelectedId(id === selectedId ? null : id);
  }

  function close() {
    setSelectedId(null);
    openedFrom.current?.focus({ preventScroll: true });
  }

  /** Closes a date whose details were scrolled off screen, without moving what's on screen. */
  function closeOffscreen() {
    // On phones the open month gets shorter again, so note where a visible date is now.
    const stops = Array.from(root.current?.querySelectorAll("ol button") ?? []);
    const stop = stops.find((element) => centerY(element) > 0);
    if (stop) keepInPlace.current = { stop, y: centerY(stop) };
    setSelectedId(null);
  }

  useLayoutEffect(() => {
    if (!keepInPlace.current) return;
    const { stop, y } = keepInPlace.current;
    keepInPlace.current = null;
    window.scrollBy({ top: centerY(stop) - y, behavior: "instant" });
  }, [selectedId]);

  // Bring the opened date to the top of the screen, just under its month bar.
  useEffect(() => {
    if (!selectedId) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    openedFrom.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId]);

  return (
    // The extra space while a date is open lets even the last one scroll up to the top.
    // No browser scroll anchoring: closeOffscreen does that itself, as Safari may not.
    <div
      ref={root}
      className={`relative [overflow-anchor:none] ${selected ? "pb-[calc(100dvh-20rem)]" : ""}`}
    >
      <div
        // With a date open the path moves left to make room: a slim trail under full-width month
        // bars on phones, a narrower path on tablets, and full size on large screens.
        className={`transition-[width,margin] duration-500 ease-out [--axis:50%] [--node:76px] [--swing:76px] motion-reduce:transition-none ${
          selected
            ? "ml-0 w-full max-md:[--axis:46px] max-md:[--node:60px] max-md:[--swing:14px] md:w-80 lg:ml-[calc(50%-29rem)] lg:w-md"
            : "ml-[max(0px,calc(50%-14rem))] w-[min(100%,28rem)]"
        }`}
      >
        <div className="mb-4 flex justify-center">
          <Link
            href="/entries/new"
            className="empty bg-card px-6 py-4 font-semibold transition-colors hover:border-coral hover:text-ink"
          >
            + Add our next date
          </Link>
        </div>
        {months.map((month, i) => (
          <MonthSection
            key={month.key}
            month={month}
            theme={THEMES[i % THEMES.length]}
            above={months[i - 1]}
            below={months[i + 1]}
            isOpen={Boolean(selected)}
            selected={month.dates.find((date) => date.id === selectedId)}
            onSelect={toggle}
            onClose={close}
            onOffscreen={closeOffscreen}
          />
        ))}
        <p id="path-end" className="pt-3 pb-10 text-center text-sm font-medium text-muted">
          Where it all started
        </p>
      </div>
    </div>
  );
}

function MonthSection({
  month,
  theme,
  above,
  below,
  isOpen,
  selected,
  onSelect,
  onClose,
  onOffscreen,
}: {
  month: Month;
  theme: (typeof THEMES)[number];
  above?: Month;
  below?: Month;
  /** Whether any date is open, which slims the path down on phones. */
  isOpen: boolean;
  /** The open date, if it's in this month. */
  selected?: PathDate;
  onSelect: (id: string, stop: HTMLElement) => void;
  onClose: () => void;
  onOffscreen: () => void;
}) {
  const height = month.dates.length * ROW;
  const points = trailPoints(month.firstIndex, month.dates.length);
  const selectedRow = month.dates.findIndex((date) => date.id === selected?.id);
  const trailEnd = trailX(month.firstIndex + month.dates.length);

  return (
    <section id={month.key} aria-labelledby={`${month.key}-title`}>
      <div
        className={`sticky top-2 z-10 flex h-18 items-center justify-between rounded-[22px] px-5 shadow-[0_6px_0_0_var(--tw-shadow-color)] ${theme.banner}`}
      >
        <div>
          <h2 id={`${month.key}-title`} className="font-display text-xl leading-tight font-semibold">
            {month.label}
          </h2>
          <p className="text-sm font-semibold">
            {month.dates.length} {month.dates.length === 1 ? "date" : "dates"}
          </p>
        </div>
        <nav aria-label={`Months around ${month.label}`} className="flex gap-1">
          {above && <MonthArrow month={above} symbol="↑" />}
          {below && <MonthArrow month={below} symbol="↓" />}
        </nav>
      </div>

      {/* On phones the details share this grid cell with the path, so the month grows to fit them. */}
      <div className="grid">
        <div className="relative [grid-area:1/1]" style={{ minHeight: height }}>
          <svg
            aria-hidden
            viewBox={`-1 0 2 ${height}`}
            preserveAspectRatio="none"
            style={{ height }}
            className="absolute top-0 left-(--axis) w-[calc(var(--swing)*2)] -translate-x-1/2 overflow-visible fill-none transition-[left,width] duration-500 ease-out motion-reduce:transition-none"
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
          {selected && <TrailExtension top={height} x={trailEnd} />}
          <ol>
            {month.dates.map((date, i) => (
              <DateStop
                key={date.id}
                date={date}
                x={trailX(month.firstIndex + i + 0.5)}
                y={(i + 0.5) * ROW}
                nodeClass={theme.node}
                isOpen={isOpen}
                isMonthOpen={Boolean(selected)}
                isSelected={date.id === selected?.id}
                onSelect={onSelect}
              />
            ))}
          </ol>
        </div>
        {selected && (
          <DateDetails
            date={selected}
            stopY={(selectedRow + 0.5) * ROW}
            onClose={onClose}
            onOffscreen={onOffscreen}
          />
        )}
      </div>
    </section>
  );
}

/** Runs the trail straight on to the next month when open details make a month taller (phones). */
function TrailExtension({ top, x }: { top: number; x: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
      className="absolute w-px overflow-visible md:hidden"
      style={{ top, height: `calc(100% - ${top}px)`, left: `calc(var(--axis) + var(--swing) * ${x.toFixed(3)})` }}
    >
      <path d="M0 0V1" vectorEffect="non-scaling-stroke" className="stroke-trail" strokeWidth={22} />
      <path
        d="M0 0V1"
        vectorEffect="non-scaling-stroke"
        className="stroke-white"
        strokeWidth={3}
        strokeDasharray="10 12"
      />
    </svg>
  );
}

function MonthArrow({ month, symbol }: { month: Month; symbol: string }) {
  return (
    <a
      href={`#${month.key}`}
      aria-label={`Go to ${month.label}`}
      className="flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold transition-colors hover:bg-black/10"
    >
      {symbol}
    </a>
  );
}

function DateStop({
  date,
  x,
  y,
  nodeClass,
  isOpen,
  isMonthOpen,
  isSelected,
  onSelect,
}: {
  date: PathDate;
  /** -1 (far left) to 1 (far right). */
  x: number;
  y: number;
  nodeClass: string;
  isOpen: boolean;
  isMonthOpen: boolean;
  isSelected: boolean;
  onSelect: (id: string, stop: HTMLElement) => void;
}) {
  // The text goes on whichever side of the node has more room.
  const textOnLeft = x > 0;
  const textWidth = Math.round(WIDTH / 2 + Math.abs(x) * SWING - NODE / 2 - 12);
  const coverUrl = date.photos[0]?.url;

  return (
    <li>
      <button
        type="button"
        aria-expanded={isSelected}
        aria-label={`${date.title}, ${formatDay(date.dateOn) ?? "no day yet"}`}
        onClick={(event) => onSelect(date.id, event.currentTarget)}
        className="group absolute -translate-1/2 scroll-mt-24 cursor-pointer transition-[left] duration-500 ease-out motion-reduce:transition-none"
        style={{ top: y, left: `calc(var(--axis) + var(--swing) * ${x.toFixed(3)})` }}
      >
        <span
          className={`flex size-(--node) items-center justify-center overflow-hidden rounded-full border-4 border-white font-display text-3xl font-semibold shadow-[0_6px_0_0_var(--tw-shadow-color)] transition duration-300 ease-spring group-hover:-translate-y-0.5 group-active:translate-y-1 group-active:shadow-[0_2px_0_0_var(--tw-shadow-color)] group-active:duration-75 motion-reduce:transition-none ${nodeClass} ${
            isSelected ? "scale-110 ring-4 ring-ink" : ""
          }`}
        >
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- private photos are served by our own route
            <img src={coverUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <span aria-hidden>{date.dateOn ? Number(date.dateOn.slice(8)) : "?"}</span>
          )}
        </span>
        <span
          // On phones with a date open, text goes right of the slim trail, except in the open
          // month, where the details take that space.
          className={`absolute top-1/2 -translate-y-1/2 ${
            textOnLeft ? "right-full mr-3 text-right" : "left-full ml-3 text-left"
          } ${isOpen ? "max-md:right-auto max-md:left-full max-md:mr-0 max-md:ml-3 max-md:text-left" : ""} ${
            isMonthOpen ? "max-md:hidden" : ""
          }`}
          style={{ width: textWidth }}
        >
          <span className="line-clamp-2 leading-tight font-semibold">{date.title}</span>
          {date.placeName && (
            <span className="block truncate text-sm text-muted">{date.placeName}</span>
          )}
          <span className="block text-xs text-muted">
            {formatDay(date.dateOn) ?? "No day yet"}
          </span>
          {date.photoCount > 0 && (
            <span className="block text-xs text-muted">
              {date.photoCount} {date.photoCount === 1 ? "photo" : "photos"}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}
