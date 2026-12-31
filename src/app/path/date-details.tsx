import Link from "next/link";
import {
  type CSSProperties,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { formatDay } from "../format";
import { PhotoViewer } from "../photo-viewer";
import { PolaroidPile } from "../polaroid-pile";
import type { OpenAction, PathDate } from "./date-path";
import { monthTint } from "./season-scenes";

/** The month's colour behind text, fading out around it, so the pictures behind it don't show through. */
const GLOW = "rounded-xl bg-(--tint) shadow-[0_0_10px_8px_var(--tint)]";

/** The panel beside the path: what we did that day and a few of its photos. */
export function DateDetails({
  date,
  stopY,
  isClosing,
  dispatch,
}: {
  date: PathDate;
  /** How far down its month the date sits, in px. On phones the details start level with it. */
  stopY: number;
  /** Fading out, after which it's removed. */
  isClosing: boolean;
  dispatch: (action: OpenAction) => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const top = stopY - 38;
  // How tall the month has to be to fit the details: 0 where they're beside the path.
  const measure = useEffectEvent(() => {
    const isPhone = window.matchMedia("(width < 48rem)").matches;
    const height = isPhone && content.current ? top + content.current.offsetHeight : 0;
    dispatch({ type: "measured", id: date.id, height });
  });

  // Before the first paint, so the month starts growing in the same frame as the path moves.
  useLayoutEffect(() => {
    if (isClosing || !content.current) return;
    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(content.current);
    return () => observer.disconnect();
  }, [isClosing]);

  useEffect(() => {
    if (!isClosing) panel.current?.focus({ preventScroll: true });
  }, [isClosing]);

  useEffect(() => {
    if (isClosing || !content.current) return;
    let wasVisible = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) wasVisible = true;
        else if (wasVisible) dispatch({ type: "scrolledAway" });
      },
      // Behind the month bar at the top counts as out of view.
      { rootMargin: "-80px 0px 0px" },
    );
    observer.observe(content.current);
    return () => observer.disconnect();
  }, [isClosing, dispatch]);

  return (
    // Phones: next to the slim trail, level with the date, and scrolling away with it. Larger
    // screens: beside the whole path, where the content stays in view while the path scrolls.
    <aside
      ref={panel}
      tabIndex={-1}
      inert={isClosing}
      aria-labelledby={`details-${date.id}`}
      style={{ "--details-top": `${top}px`, "--tint": monthTint(date.dateOn ?? "") } as CSSProperties}
      className={`absolute right-0 bottom-0 outline-none transition-opacity ease-out motion-reduce:transition-none max-md:top-(--details-top) max-md:left-26 md:top-0 md:left-84 lg:right-auto lg:left-[calc(50%+1rem)] lg:w-120 ${
        isClosing ? "opacity-0 duration-200" : "duration-400 starting:opacity-0"
      }`}
    >
      <div
        ref={content}
        className="max-h-[calc(100dvh-6rem)] overflow-y-auto px-1 pt-2 pb-6 md:sticky md:top-2 md:max-h-[calc(100dvh-1rem)] md:p-4"
      >
        <div className="flex items-start justify-between gap-1 md:gap-3">
          <div className={`min-w-0 ${GLOW}`}>
            <h2 id={`details-${date.id}`} className="font-display text-2xl leading-tight font-semibold break-words md:text-3xl">
              {date.title}
            </h2>
            <p className="mt-1 text-sm font-semibold text-ink/75">
              {[date.placeName, formatDay(date.dateOn) ?? "No day yet"].filter(Boolean).join(" · ")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dispatch({ type: "close" })}
            aria-label="Close details"
            className="btn-round text-lg"
          >
            ✕
          </button>
        </div>
        {date.description && <p className={`mt-3 w-fit whitespace-pre-line ${GLOW}`}>{date.description}</p>}

        {date.photos.length > 0 ? (
          <DatePolaroids key={date.id} date={date} />
        ) : (
          <p className="empty mt-6 p-8">
            No photos yet.
          </p>
        )}

        <div className="mt-4 flex justify-center">
          <Link href={date.href} className="btn-secondary btn-small">
            Open this date
          </Link>
        </div>
      </div>
    </aside>
  );
}

/** The date's polaroids. Tapping one enlarges it, and from there you can go through every photo. */
function DatePolaroids({ date: { photos, polaroidCount, title } }: { date: PathDate }) {
  const [enlarged, setEnlarged] = useState<{ index: number; rect: DOMRect } | null>(null);

  return (
    <>
      <PolaroidPile
        photos={photos
          .slice(0, polaroidCount)
          .map(({ smallUrl, caption }) => ({ url: smallUrl, caption }))}
        labelOf={(i) => `Enlarge photo ${i + 1}${photos[i].caption ? `: ${photos[i].caption}` : ""}`}
        onTap={(index, polaroid) => setEnlarged({ index, rect: polaroid.getBoundingClientRect() })}
        className="mt-5 max-w-[26rem]"
      />
      {enlarged && (
        <PhotoViewer
          photos={photos}
          title={title}
          startIndex={enlarged.index}
          startRect={enlarged.rect}
          onClose={() => setEnlarged(null)}
        />
      )}
    </>
  );
}
