import { memo, useEffect, useMemo, useRef, useState } from "react";
import { decorate, type Decoration, monthTint, PICTURES } from "./season-scenes";
import { BANNER, ROW } from "./trail";

const LAVENDER = "var(--color-lavender)";

/** How far one month's colour runs into the next, and the last one into lavender, in px. */
export const BLEND = 112;
export const END_BLEND = 240;

/** The size of a picture in the images of the seasons, in px at scale 1, and how many there are across. */
const PICTURE = { width: 52, height: 56, columns: 8 };

const MOTION = {
  drift: "animate-drift",
  float: "animate-float",
  glow: "animate-glow",
  rain: "animate-rain",
};

/** How long the path takes to slide over when a date opens or closes, in ms. */
const SLIDE_TIME = 550;

type SeasonMonth = {
  key: string;
  trailStart: number;
  rows: number;
  /** How tall it is under its banner right now, which is more than its rows while a date is open. */
  height: number;
};

/**
 * The page behind the path: each month tints its own stretch, with snow, petals or leaves around
 * the trail. It's as wide as the screen, and its months line up with the ones in front of it.
 */
export function Seasons({
  months,
  openId,
  isAnimated,
  slide,
}: {
  months: SeasonMonth[];
  openId: string | null;
  isAnimated: boolean;
  /** Classes that make the months grow and shrink in step with the path. */
  slide: string;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // The open date that the path has finished sliding over for.
  const [settledId, setSettledId] = useState(openId);

  useEffect(() => {
    const timer = setTimeout(() => setSettledId(openId), SLIDE_TIME);
    return () => clearTimeout(timer);
  }, [openId]);

  useEffect(() => {
    if (!layer.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(layer.current);
    return () => observer.disconnect();
  }, []);

  const tints = months.map(({ key }) => monthTint(key));

  return (
    <div
      ref={layer}
      aria-hidden
      className="pointer-events-none absolute inset-y-0 left-1/2 -z-1 flex w-screen -translate-x-1/2 flex-col"
    >
      {/* Behind the button above the first month. */}
      <div
        className="h-19 shrink-0"
        style={{ background: `linear-gradient(${LAVENDER}, ${tints[0]})` }}
      />
      {months.map((month, i) => (
        <MonthScene
          key={month.key}
          monthKey={month.key}
          trailStart={month.trailStart}
          rows={month.rows}
          height={month.height}
          tint={tints[i]}
          tintAbove={tints[i - 1] ?? tints[0]}
          width={width}
          isStill={settledId === openId}
          isAnimated={isAnimated}
          slide={slide}
        />
      ))}
      <div
        className="grow"
        style={{ background: `linear-gradient(${tints.at(-1)}, ${LAVENDER} ${END_BLEND}px)` }}
      />
    </div>
  );
}

const MonthScene = memo(function MonthScene({
  monthKey,
  trailStart,
  rows,
  height,
  tint,
  tintAbove,
  width,
  isStill,
  isAnimated,
  slide,
}: {
  monthKey: string;
  trailStart: number;
  rows: number;
  height: number;
  tint: string;
  tintAbove: string;
  width: number;
  /** Whether the path has finished sliding. */
  isStill: boolean;
  isAnimated: boolean;
  slide: string;
}) {
  const stretch = useRef<HTMLDivElement>(null);
  const [isNear, setIsNear] = useState(false);

  // Only the months on or near the screen have pictures, however long the path gets. They're not
  // added or taken away while the path slides.
  useEffect(() => {
    if (!stretch.current || !isStill) return;
    const observer = new IntersectionObserver(
      (entries) => setIsNear(entries[entries.length - 1].isIntersecting),
      { rootMargin: "600px 0px" },
    );
    observer.observe(stretch.current);
    return () => observer.disconnect();
  }, [isStill]);

  return (
    <div
      ref={stretch}
      data-scene={monthKey}
      className={`relative shrink-0 transition-[height] ${slide}`}
      // One colour runs into the next behind the banner.
      style={{
        height: BANNER + height,
        background: `linear-gradient(${tintAbove}, ${tint}) top / 100% ${BLEND}px no-repeat ${tint}`,
      }}
    >
      {isNear && (
        <Decorations
          monthKey={monthKey}
          trailStart={trailStart}
          rows={rows}
          width={width}
          isAnimated={isAnimated}
        />
      )}
      {/* Uncovered as the month grows, and covered up again before it's hidden. */}
      {isNear && width < 768 && (
        <div
          className={`absolute inset-0 overflow-clip transition-[display] transition-discrete duration-500 ${
            height > rows * ROW ? "" : "hidden"
          }`}
        >
          <Decorations
            monthKey={monthKey}
            trailStart={trailStart}
            rows={rows}
            width={width}
            isAnimated={isAnimated}
            isGrowth
          />
        </div>
      )}
    </div>
  );
});

const Decorations = memo(function Decorations({
  monthKey,
  trailStart,
  rows,
  width,
  isAnimated,
  isGrowth = false,
}: {
  monthKey: string;
  trailStart: number;
  rows: number;
  width: number;
  isAnimated: boolean;
  /** For the part of the month that's only there while it fits open details. */
  isGrowth?: boolean;
}) {
  const decorations = useMemo(
    () => decorate(monthKey, { trailStart, rows, width, isGrowth }),
    [monthKey, trailStart, rows, width, isGrowth],
  );

  return (
    <div className="animate-appear motion-reduce:animate-none">
      {decorations.map((decoration, i) => (
        <SeasonPicture key={i} decoration={decoration} isAnimated={isAnimated} />
      ))}
    </div>
  );
});

/** One picture, cut out of the image in --season-pictures. */
export function SeasonPicture({
  decoration: { picture, x, y, scale, motion, delay },
  isAnimated,
}: {
  decoration: Decoration;
  isAnimated: boolean;
}) {
  const index = PICTURES.indexOf(picture);
  const width = PICTURE.width * scale;
  const height = PICTURE.height * scale;
  const moves = isAnimated && motion;
  return (
    <div
      className={`absolute bg-(image:--season-pictures) motion-reduce:animate-none ${moves ? MOTION[moves] : ""}`}
      style={{
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        backgroundSize: `${PICTURE.columns * 100}% auto`,
        backgroundPosition: `${-(index % PICTURE.columns) * width}px ${-Math.floor(index / PICTURE.columns) * height}px`,
        animationDelay: moves ? `-${delay}s` : undefined,
      }}
    />
  );
}
