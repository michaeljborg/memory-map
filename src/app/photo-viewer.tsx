import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";

export type ViewerPhoto = { url: string; smallUrl: string; caption: string | null };

function prefersCalm(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * One polaroid, enlarged on top of the page. Swipe, or use the arrow buttons or arrow keys, for
 * the others. Tapping outside the polaroid closes it.
 */
export function PhotoViewer({
  photos,
  title,
  startIndex,
  startRect,
  onClose,
}: {
  photos: ViewerPhoto[];
  title: string;
  startIndex: number;
  /** Where the tapped photo is on screen. The enlarged one grows out of it. */
  startRect: DOMRect;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(startIndex);
  // Where the arrows are heading, so quick clicks add up while it's still sliding.
  const target = useRef(startIndex);
  // Whether the arrows moved it last, rather than a swipe or scroll.
  const byArrow = useRef(false);

  useEffect(() => {
    if (!dialog.current?.open) {
      dialog.current?.showModal();
      // Otherwise the back arrow starts out focused, with a ring around it.
      dialog.current?.focus({ preventScroll: true });
    }
    const slides = track.current;
    if (!slides) return;
    slides.scrollLeft = startIndex * slides.clientWidth;

    const polaroid = slides.children[startIndex].firstElementChild;
    if (!polaroid || prefersCalm()) return;
    const end = polaroid.getBoundingClientRect();
    const x = startRect.x + startRect.width / 2 - (end.x + end.width / 2);
    const y = startRect.y + startRect.height / 2 - (end.y + end.height / 2);
    const scale = startRect.width / end.width;
    polaroid.animate(
      [{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: "none" }],
      { duration: 350, easing: "cubic-bezier(0.2, 0.9, 0.3, 1.1)" },
    );
  }, [startIndex, startRect]);

  // Keep the page behind from scrolling. Touch is handled by touch-pan-x below.
  useEffect(() => {
    const element = dialog.current;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) event.preventDefault();
    };
    element?.addEventListener("wheel", onWheel, { passive: false });
    return () => element?.removeEventListener("wheel", onWheel);
  }, []);

  function close() {
    dialog.current?.close();
  }

  function step(by: number) {
    const slides = track.current;
    if (!slides) return;
    byArrow.current = true;
    target.current = Math.min(Math.max(target.current + by, 0), photos.length - 1);
    slides.scrollTo({
      left: target.current * slides.clientWidth,
      behavior: prefersCalm() ? "auto" : "smooth",
    });
  }

  function onScroll() {
    const slides = track.current;
    if (!slides) return;
    const nearest = Math.round(slides.scrollLeft / slides.clientWidth);
    setIndex(nearest);
    // After a swipe, the arrows continue from wherever it is now.
    if (!byArrow.current) target.current = nearest;
  }

  function onMovedByHand() {
    byArrow.current = false;
  }

  function onKeyDown(event: KeyboardEvent) {
    // Esc closes only the enlarged photo, not the date behind it.
    if (event.key === "Escape") event.stopPropagation();
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label={`Photos from ${title}`}
      onClose={onClose}
      onKeyDown={onKeyDown}
      className="fixed inset-0 h-dvh max-h-none w-full max-w-none touch-pan-x overflow-hidden bg-transparent outline-none backdrop:animate-panel backdrop:bg-ink/40"
    >
      <div
        ref={track}
        onScroll={onScroll}
        onTouchStart={onMovedByHand}
        onWheel={onMovedByHand}
        onKeyDown={onMovedByHand}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-contain [scrollbar-width:none]"
      >
        {photos.map((photo, i) => (
          <div
            key={photo.url}
            onClick={(event) => {
              if (event.target === event.currentTarget) close();
            }}
            className="flex h-full w-full shrink-0 snap-center snap-always items-center justify-center pb-20"
          >
            {/* Photos are full size, so only load the one on screen and its neighbours. */}
            {Math.abs(i - index) <= 1 && (
              <Polaroid
                photo={photo}
                alt={photo.caption ?? `Photo ${i + 1} from ${title}`}
                isLoaded={i === startIndex}
              />
            )}
          </div>
        ))}
      </div>

      <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border-2 border-ink bg-lavender p-1 text-ink shadow-lg">
        {photos.length > 1 && (
          <>
            <ControlButton label="Previous photo" isOff={index === 0} onClick={() => step(-1)}>
              ←
            </ControlButton>
            <p aria-live="polite" className="min-w-16 text-center font-display font-semibold">
              {index + 1} of {photos.length}
            </p>
            <ControlButton
              label="Next photo"
              isOff={index === photos.length - 1}
              onClick={() => step(1)}
            >
              →
            </ControlButton>
          </>
        )}
        <ControlButton label="Close photo" onClick={close}>
          ✕
        </ControlButton>
      </div>
    </dialog>
  );
}

function Polaroid({
  photo,
  alt,
  isLoaded,
}: {
  photo: ViewerPhoto;
  alt: string;
  /** The tapped photo is already on screen behind this, so it needs no placeholder. */
  isLoaded: boolean;
}) {
  const [loaded, setLoaded] = useState(isLoaded);
  // Starts as the small copy, and turns sharp once the full photo is ready to draw.
  const [src, setSrc] = useState(photo.smallUrl);

  useEffect(() => {
    let isGone = false;
    const full = new Image();
    full.src = photo.url;
    full.decode().then(
      () => {
        if (!isGone) setSrc(photo.url);
      },
      () => {}, // The small copy stays.
    );
    return () => {
      isGone = true;
    };
  }, [photo.url]);

  return (
    <figure className="bg-white p-3 pb-0 shadow-2xl ring-1 ring-ink/5 md:p-4 md:pb-0">
      {/* eslint-disable-next-line @next/next/no-img-element -- private photos are served by our own route */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        onLoad={() => setLoaded(true)}
        className={`max-h-[62dvh] max-w-[min(100vw-4.5rem,42rem)] bg-ink/10 ${
          loaded ? "" : "h-96 w-72 animate-pulse"
        }`}
      />
      {/* w-0 min-w-full: a long caption wraps instead of widening the frame. */}
      <figcaption className="flex min-h-14 w-0 min-w-full items-center justify-center py-2 text-center text-muted">
        {photo.caption}
      </figcaption>
    </figure>
  );
}

function ControlButton({
  label,
  isOff = false,
  onClick,
  children,
}: {
  label: string;
  isOff?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-disabled={isOff}
      className={`flex h-11 w-11 items-center justify-center rounded-full text-xl ${
        isOff ? "opacity-30" : "cursor-pointer transition-colors hover:bg-ink hover:text-lavender"
      }`}
    >
      {children}
    </button>
  );
}
