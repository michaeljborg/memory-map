import Link from "next/link";
import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from "react";
import { MAX_POLAROIDS } from "@/lib/polaroids";
import { formatDay } from "../format";
import { PolaroidPile } from "../polaroid-pile";
import type { PathDate, PathPhoto } from "./date-path";
import { PhotoViewer } from "./photo-viewer";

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
            <h2 id="date-details-title" className="font-display text-2xl leading-tight font-semibold break-words md:text-3xl">
              {date.title}
            </h2>
            <p className="mt-1 text-sm font-semibold text-muted">
              {[date.placeName, formatDay(date.dateOn) ?? "No day yet"].filter(Boolean).join(" · ")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="btn-round text-lg"
          >
            ✕
          </button>
        </div>
        {date.description && <p className="mt-3 whitespace-pre-line">{date.description}</p>}

        {date.photos.length > 0 ? (
          <DatePolaroids key={date.id} photos={date.photos} title={date.title} />
        ) : (
          <p className="empty mt-6 p-8">
            No photos yet.
          </p>
        )}

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {date.photos.length > MAX_POLAROIDS &&
              `Tap a photo to see all ${date.photos.length}`}
          </p>
          <Link href={date.href} className="btn-secondary btn-small">
            Open this date
          </Link>
        </div>
      </div>
    </aside>
  );
}

/** The date's polaroids. Tapping one enlarges it, and from there you can go through every photo. */
function DatePolaroids({ photos, title }: { photos: PathPhoto[]; title: string }) {
  const [enlarged, setEnlarged] = useState<{ index: number; rect: DOMRect } | null>(null);

  return (
    <>
      <PolaroidPile
        photos={photos
          .slice(0, MAX_POLAROIDS)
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
