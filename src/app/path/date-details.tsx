import Link from "next/link";
import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from "react";
import { MAX_POLAROIDS } from "@/lib/polaroids";
import { formatDay } from "../format";
import type { PathDate, PathPhoto } from "./date-path";
import { PhotoViewer } from "./photo-viewer";

type Spot = { left: number; top: number; rotate: number };

// Where each polaroid lands, by how many there are: % of the square pile, and degrees.
// The first photo is the cover, so it lies on top.
const PILES: Record<number, { width: number; spots: Spot[] }> = {
  1: { width: 66, spots: [{ left: 17, top: 6, rotate: -3 }] },
  2: {
    width: 54,
    spots: [
      { left: 5, top: 3, rotate: -7 },
      { left: 41, top: 29, rotate: 6 },
    ],
  },
  3: {
    width: 48,
    spots: [
      { left: 25, top: 38, rotate: -2 },
      { left: 3, top: 3, rotate: -8 },
      { left: 48, top: 6, rotate: 7 },
    ],
  },
  4: {
    width: 46,
    spots: [
      { left: 6, top: 3, rotate: -7 },
      { left: 48, top: 5, rotate: 5 },
      { left: 9, top: 43, rotate: 4 },
      { left: 50, top: 42, rotate: -6 },
    ],
  },
  5: {
    width: 42,
    spots: [
      { left: 29, top: 24, rotate: -2 },
      { left: 3, top: 2, rotate: -8 },
      { left: 54, top: 3, rotate: 7 },
      { left: 5, top: 47, rotate: 6 },
      { left: 53, top: 46, rotate: -6 },
    ],
  },
};

/** The panel beside the path: what we did that day and a few of its photos. */
export function DateDetails({
  date,
  stopY,
  onClose,
  onOffscreen,
}: {
  date: PathDate;
  /** How far down its month the date sits, in px. On phones the details start level with it. */
  stopY: number;
  onClose: () => void;
  /** Called when the details have been scrolled out of view. */
  onOffscreen: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const handleOffscreen = useEffectEvent(onOffscreen);

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, [date.id]);

  useEffect(() => {
    if (!content.current) return;
    let wasVisible = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) wasVisible = true;
        else if (wasVisible) handleOffscreen();
      },
      // Behind the month bar at the top counts as out of view.
      { rootMargin: "-80px 0px 0px" },
    );
    observer.observe(content.current);
    return () => observer.disconnect();
  }, [date.id]);

  return (
    // Phones: next to the slim trail, inside the month and under its bar. Larger screens: beside
    // the whole path. Either way the content stays in view while the path scrolls.
    <aside
      ref={panel}
      tabIndex={-1}
      aria-labelledby="date-details-title"
      style={{ "--details-top": `${stopY - 38}px` } as CSSProperties}
      className="animate-panel outline-none [grid-area:1/1] motion-reduce:animate-none max-md:mt-(--details-top) max-md:ml-26 md:absolute md:inset-y-0 md:right-0 md:left-84 lg:right-auto lg:left-[calc(50%+1rem)] lg:w-120"
    >
      <div
        ref={content}
        className="sticky top-22 max-h-[calc(100dvh-6rem)] overflow-y-auto px-1 pt-2 pb-6 md:top-2 md:max-h-[calc(100dvh-1rem)] md:p-4"
      >
        <div className="flex items-start justify-between gap-1 md:gap-3">
          <div className="min-w-0">
            <h2 id="date-details-title" className="text-xl leading-tight font-bold break-words md:text-2xl">
              {date.title}
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              {[date.placeName, formatDay(date.dateOn) ?? "No day yet"].filter(Boolean).join(" · ")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-xl text-stone-600 hover:bg-white/60"
          >
            ✕
          </button>
        </div>
        {date.description && <p className="mt-3 whitespace-pre-line">{date.description}</p>}

        {date.photos.length > 0 ? (
          <PolaroidPile key={date.id} photos={date.photos} title={date.title} />
        ) : (
          <p className="mt-6 rounded-lg border border-dashed border-stone-400 p-8 text-center text-stone-600">
            No photos yet.
          </p>
        )}

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sm text-stone-600">
            {date.photos.length > MAX_POLAROIDS &&
              `Tap a photo to see all ${date.photos.length}`}
          </p>
          {date.href && (
            <Link href={date.href} className="btn-secondary">
              Open this date
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}

/** The date's polaroids. Tapping one enlarges it, and from there you can go through every photo. */
function PolaroidPile({ photos, title }: { photos: PathPhoto[]; title: string }) {
  const polaroids = photos.slice(0, MAX_POLAROIDS);
  const { width, spots } = PILES[polaroids.length];
  const [enlarged, setEnlarged] = useState<{ index: number; rect: DOMRect } | null>(null);

  return (
    <>
      <ul className="relative mx-auto mt-5 aspect-square w-full max-w-[26rem]">
        {polaroids.map((photo, i) => (
          <li
            key={photo.url}
            className="absolute animate-polaroid transition-[scale] duration-200 hover:z-10! hover:scale-105 motion-reduce:animate-none"
            style={{
              width: `${width}%`,
              left: `${spots[i].left}%`,
              top: `${spots[i].top}%`,
              rotate: `${spots[i].rotate}deg`,
              zIndex: polaroids.length - i,
              // The cover lands last, on top of the others.
              animationDelay: `${(polaroids.length - 1 - i) * 80}ms`,
            }}
          >
            <button
              type="button"
              onClick={(event) =>
                setEnlarged({ index: i, rect: event.currentTarget.getBoundingClientRect() })
              }
              aria-label={`Enlarge photo ${i + 1}${photo.caption ? `: ${photo.caption}` : ""}`}
              className="block w-full cursor-zoom-in bg-white p-[6%] pb-0 shadow-lg ring-1 ring-black/5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- private photos are served by our own route */}
              <img
                src={photo.url}
                alt=""
                className="aspect-square w-full bg-stone-200 object-cover"
              />
              <span className="flex h-6 items-center justify-center text-[0.625rem] text-stone-600 md:h-8 md:text-xs">
                <span className="truncate">{photo.caption}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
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
