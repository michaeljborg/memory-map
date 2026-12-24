import Link from "next/link";
import { formatDay } from "../format";

export type PathDate = {
  id: string;
  title: string;
  placeName: string | null;
  /** "2026-12-15", or null if no day is set yet. */
  dateOn: string | null;
  photoCount: number;
  coverUrl: string | null;
  /** Where tapping the date goes. Null for sample dates, which have no page. */
  href: string | null;
};

type Month = { key: string; label: string; dates: PathDate[]; firstIndex: number };

// Path geometry in px. The trail is a sine wave and every date sits on it, one per row.
const WIDTH = 320;
const ROW = 300;
const SWING = 76;
const NODE = 76;
const ROWS_PER_WAVE = 8;

/** Horizontal centre of the trail, `row` rows down the whole path. */
function trailX(row: number): number {
  return WIDTH / 2 + SWING * Math.sin((row * 2 * Math.PI) / ROWS_PER_WAVE);
}

/** The piece of trail behind one month, lined up with the months before and after it. */
function trailPoints(firstIndex: number, rows: number): string {
  const steps = rows * 12;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const row = (i / steps) * rows;
    return `${trailX(firstIndex + row).toFixed(1)},${(row * ROW).toFixed(1)}`;
  }).join(" ");
}

// One colour per month in turn. Full class names, so Tailwind can find them.
const THEMES = [
  { banner: "bg-rose-700", node: "bg-rose-500 shadow-rose-700" },
  { banner: "bg-amber-700", node: "bg-amber-500 shadow-amber-700" },
  { banner: "bg-emerald-700", node: "bg-emerald-500 shadow-emerald-700" },
  { banner: "bg-sky-700", node: "bg-sky-500 shadow-sky-700" },
  { banner: "bg-violet-700", node: "bg-violet-500 shadow-violet-700" },
];

function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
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

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 flex justify-center">
        <Link
          href="/entries/new"
          className="rounded-2xl border-2 border-dashed border-stone-400 bg-white px-6 py-4 font-medium text-stone-600 hover:border-rose-400 hover:text-rose-700"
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
        />
      ))}
      <p id="path-end" className="pt-3 pb-10 text-center text-sm font-medium text-stone-600">
        Where it all started
      </p>
    </div>
  );
}

function MonthSection({
  month,
  theme,
  above,
  below,
}: {
  month: Month;
  theme: (typeof THEMES)[number];
  above?: Month;
  below?: Month;
}) {
  const height = month.dates.length * ROW;
  const points = trailPoints(month.firstIndex, month.dates.length);

  return (
    <section id={month.key} aria-labelledby={`${month.key}-title`}>
      <div
        className={`sticky top-2 z-10 flex items-center justify-between rounded-2xl px-4 py-3 text-white shadow-md ${theme.banner}`}
      >
        <div>
          <h2 id={`${month.key}-title`} className="text-lg font-bold">
            {month.label}
          </h2>
          <p className="text-sm">
            {month.dates.length} {month.dates.length === 1 ? "date" : "dates"}
          </p>
        </div>
        <nav aria-label={`Months around ${month.label}`} className="flex gap-1">
          {above && <MonthArrow month={above} symbol="↑" />}
          {below && <MonthArrow month={below} symbol="↓" />}
        </nav>
      </div>

      <div className="relative mx-auto" style={{ width: WIDTH, height }}>
        <svg
          aria-hidden
          width={WIDTH}
          height={height}
          className="absolute inset-0 fill-none"
          strokeLinejoin="round"
        >
          <polyline points={points} className="stroke-violet-300" strokeWidth={22} />
          <polyline points={points} className="stroke-white" strokeWidth={3} strokeDasharray="10 12" />
        </svg>
        <ol>
          {month.dates.map((date, i) => (
            <DateStop
              key={date.id}
              date={date}
              x={trailX(month.firstIndex + i + 0.5)}
              y={(i + 0.5) * ROW}
              nodeClass={theme.node}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}

function MonthArrow({ month, symbol }: { month: Month; symbol: string }) {
  return (
    <a
      href={`#${month.key}`}
      aria-label={`Go to ${month.label}`}
      className="flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold hover:bg-white/20"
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
}: {
  date: PathDate;
  x: number;
  y: number;
  nodeClass: string;
}) {
  // The text goes on whichever side of the node has more room.
  const textOnLeft = x > WIDTH / 2;
  const textWidth = (textOnLeft ? x : WIDTH - x) - NODE / 2 - 12;

  const content = (
    <>
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white text-2xl font-bold text-white shadow-[0_6px_0_0_var(--tw-shadow-color)] transition-transform group-hover:-translate-y-0.5 ${nodeClass}`}
        style={{ width: NODE, height: NODE }}
      >
        {date.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- private photos are served by our own route
          <img src={date.coverUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden>{date.dateOn ? Number(date.dateOn.slice(8)) : "?"}</span>
        )}
      </span>
      <span className="min-w-0" style={{ width: textWidth }}>
        <span className="line-clamp-2 leading-tight font-semibold">{date.title}</span>
        {date.placeName && (
          <span className="block truncate text-sm text-stone-600">{date.placeName}</span>
        )}
        <span className="block text-xs text-stone-600">
          {formatDay(date.dateOn) ?? "No day yet"}
        </span>
        {date.photoCount > 0 && (
          <span className="block text-xs text-stone-600">
            {date.photoCount} {date.photoCount === 1 ? "photo" : "photos"}
          </span>
        )}
      </span>
    </>
  );

  const className = `group absolute flex -translate-y-1/2 items-center gap-3 ${
    textOnLeft ? "flex-row-reverse text-right" : ""
  }`;
  const style = textOnLeft
    ? { top: y, right: WIDTH - x - NODE / 2 }
    : { top: y, left: x - NODE / 2 };

  return (
    <li>
      {date.href ? (
        <Link href={date.href} className={className} style={style}>
          {content}
        </Link>
      ) : (
        <div className={className} style={style}>
          {content}
        </div>
      )}
    </li>
  );
}
