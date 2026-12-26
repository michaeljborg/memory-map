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

/** One photo as a polaroid. It's a button, unless there's nothing to do on tapping it. */
export function PolaroidButton({
  url,
  caption,
  label,
  onTap,
  isActive = false,
}: {
  url: string;
  caption: string | null;
  /** What tapping it does, for screen readers. */
  label?: string;
  onTap?: (polaroid: HTMLElement) => void;
  isActive?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={!onTap}
      onClick={(event) => onTap?.(event.currentTarget)}
      aria-label={label}
      className={`block w-full cursor-pointer bg-white p-[6%] pb-0 shadow-lg disabled:cursor-default ${
        isActive ? "ring-4 ring-coral" : "ring-1 ring-ink/5"
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- private or local photos, not hosted images */}
      <img src={url} alt="" decoding="async" className="aspect-square w-full bg-ink/10 object-cover" />
      <span className="flex h-6 items-center justify-center text-[0.625rem] text-muted md:h-8 md:text-xs">
        <span className="truncate">{caption}</span>
      </span>
    </button>
  );
}

/** Up to MAX_POLAROIDS photos as a scattered pile of polaroids. */
export function PolaroidPile({
  photos,
  labelOf,
  onTap,
  className,
}: {
  photos: { url: string; caption: string | null }[];
  /** What tapping a polaroid does. Leave this and onTap out to only show the pile. */
  labelOf?: (index: number) => string;
  onTap?: (index: number, polaroid: HTMLElement) => void;
  className: string;
}) {
  if (photos.length === 0) return null;
  const { width, spots } = PILES[photos.length];

  return (
    <ul className={`relative mx-auto aspect-square w-full ${className}`}>
      {photos.map((photo, i) => (
        <li
          key={photo.url}
          className="absolute animate-polaroid transition-[scale] duration-200 hover:z-10! hover:scale-105 motion-reduce:animate-none"
          style={{
            width: `${width}%`,
            left: `${spots[i].left}%`,
            top: `${spots[i].top}%`,
            rotate: `${spots[i].rotate}deg`,
            zIndex: photos.length - i,
            // The cover lands last, on top of the others.
            animationDelay: `${(photos.length - 1 - i) * 80}ms`,
          }}
        >
          <PolaroidButton
            {...photo}
            label={labelOf?.(i)}
            onTap={onTap && ((polaroid) => onTap(i, polaroid))}
          />
        </li>
      ))}
    </ul>
  );
}
