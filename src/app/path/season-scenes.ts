import { BANNER, NODE, ROW, SWING, textWidth, trailX } from "./trail";

/** The pictures in /seasons-1.webp to /seasons-4.webp, one for each softness, in rows of 8. One image, as it's far smoother to move than drawings. */
export const PICTURES = [
  "snowflake", "snowball", "star-gold", "star-white", "star-pale", "house-pink", "house-lilac", "pine-green",
  "pine-blue", "pine-ice", "maple-red", "maple-gold", "leaf-gold", "leaf-orange", "leaf-green", "leaf-olive",
  "autumn-orange", "autumn-gold", "autumn-red", "bat", "pumpkin", "moon", "apple", "apple-tree",
  "tree", "wave", "shell", "starfish", "ball", "burst-pink", "burst-gold", "burst-mint",
  "burst-red", "butterfly-pink", "butterfly-lilac", "butterfly-gold", "basket", "sun", "petal-pink", "petal-lilac",
  "petal-peach", "daisy", "tulip-pink", "tulip-lilac", "tulip-orange", "raindrop", "umbrella", "cloud",
  "clover", "rainbow", "heart-pink", "heart-white", "heart-lilac", "balloon-pink", "balloon-lilac",
] as const;

type Picture = (typeof PICTURES)[number];
type Motion = "drift" | "float" | "glow" | "rain";

/** What's around the path in a month. */
type Scene = {
  /** The colour of its stretch of the page, before it's softened. */
  tint: string;
  motion: Motion;
  /** Small things that move. */
  small: Picture[];
  /** A few larger things that stay still. */
  large: Picture[];
};

/** January to December, to go with the banners in month-looks.ts. */
const SCENES: Scene[] = [
  { tint: "#d6e6ff", motion: "drift", small: ["snowflake", "snowball", "snowball", "snowflake"], large: ["pine-blue", "pine-ice"] },
  { tint: "#ffdbe7", motion: "float", small: ["heart-pink", "heart-white", "heart-lilac"], large: ["balloon-pink", "balloon-lilac", "cloud"] },
  { tint: "#d2f0e2", motion: "float", small: ["clover", "cloud", "clover"], large: ["rainbow", "cloud"] },
  { tint: "#d0dcf8", motion: "rain", small: ["raindrop"], large: ["umbrella", "cloud", "cloud"] },
  { tint: "#fff0ca", motion: "drift", small: ["petal-pink", "daisy", "petal-lilac", "petal-peach"], large: ["tulip-pink", "tulip-lilac", "tulip-orange"] },
  { tint: "#d3f0ff", motion: "float", small: ["butterfly-pink", "butterfly-lilac", "butterfly-gold"], large: ["basket", "sun", "tree"] },
  { tint: "#d5cafc", motion: "glow", small: ["burst-pink", "burst-gold", "star-white", "burst-mint", "burst-red"], large: [] },
  { tint: "#c9f0fa", motion: "float", small: ["wave", "shell", "wave", "starfish"], large: ["ball", "starfish", "shell"] },
  { tint: "#f6efc3", motion: "drift", small: ["leaf-green", "apple", "leaf-olive"], large: ["apple-tree", "apple"] },
  { tint: "#d9cbfb", motion: "float", small: ["bat", "star-pale", "bat", "star-white"], large: ["pumpkin", "moon", "pumpkin"] },
  { tint: "#ffe6c4", motion: "drift", small: ["maple-red", "leaf-gold", "leaf-orange", "maple-gold"], large: ["autumn-orange", "autumn-gold", "autumn-red"] },
  { tint: "#cbd9ff", motion: "drift", small: ["snowflake", "snowball", "snowflake", "star-gold"], large: ["house-pink", "pine-green", "house-lilac"] },
];

/** The scene of a month like "2026-12". Dates without a day have none. */
function sceneOf(monthKey: string): Scene | undefined {
  return SCENES[Number(monthKey.slice(5, 7)) - 1];
}

/** The colour of a month's stretch of the page, as strong as --season-strength says. */
export function monthTint(monthKey: string): string {
  const scene = sceneOf(monthKey);
  if (!scene) return "var(--color-lavender)";
  return `color-mix(in srgb, ${scene.tint} var(--season-strength), var(--color-lavender))`;
}

export type Decoration = {
  picture: Picture;
  /** Its middle, from the top left of the month's stretch of the page. */
  x: number;
  y: number;
  scale: number;
  motion: Motion | null;
  /** Seconds into its movement that it starts, so they don't all move together. */
  delay: number;
};

/** A few of a month's pictures for the settings page, around the middle of a 176px tall box. */
export function previewDecorations(monthKey: string): Decoration[] {
  const scene = sceneOf(monthKey);
  if (!scene) return [];
  const small = [[-136, 34], [-54, 38], [-58, 142], [68, 38], [138, 56], [66, 146], [-200, 96], [204, 120]];
  const large = [[-108, 92], [116, 114]];
  const place = (pictures: Picture[], spots: number[][], motion: Motion | null, scale: number) =>
    spots.flatMap(([x, y], i) =>
      pictures.length > 0
        ? [{ picture: pictures[i % pictures.length], x, y, scale, motion, delay: i * 1.3 }]
        : [],
    );
  return [...place(scene.large, large, null, 1.15), ...place(scene.small, small, scene.motion, 0.95)];
}

/** Always the same numbers for the same seed, so a month looks the same on every visit. */
function randomFrom(seed: number): () => number {
  let state = (seed * 48271) % 2147483647;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** The most that a month grows on phones to fit open details, which are never taller than the screen. */
const MAX_GROWTH = 650;

/**
 * Scatters a month's pictures over the page, clear of its banner, the trail, and the dates and
 * their text. With `isGrowth` they're for the part that's added under its rows on phones while a
 * date is open, where there's only the slim trail on the left.
 */
export function decorate(
  monthKey: string,
  { trailStart, rows, width, isGrowth }: { trailStart: number; rows: number; width: number; isGrowth: boolean },
): Decoration[] {
  const scene = sceneOf(monthKey);
  if (!scene || width === 0) return [];
  const random = randomFrom(Number(monthKey.replace("-", "")) + (isGrowth ? 1 : 0));
  const rowsEnd = BANNER + rows * ROW;
  const start = isGrowth ? rowsEnd : BANNER;
  const height = isGrowth ? rowsEnd + MAX_GROWTH : rowsEnd;
  const middle = width / 2;
  const bannerHalf = Math.min(width - 32, 448) / 2;
  const placed: (Decoration & { room: number })[] = [];

  function isFree(x: number, y: number, room: number): boolean {
    if (isGrowth) return x > 74 + room / 2 || x < 18;
    const isBesideBanner = Math.abs(x - middle) > bannerHalf + room;
    if (!isBesideBanner && (y < BANNER + room + 6 || y > height - room)) return false;
    const row = (y - BANNER) / ROW;
    if (Math.abs(x - middle - SWING * trailX(trailStart + row)) < room + 15) return false;
    const date = Math.min(Math.max(Math.floor(row), 0), rows - 1);
    if (Math.abs(row - date - 0.5) * ROW > 50 + room) return true;
    const dateX = trailX(trailStart + date + 0.5);
    // How far it is from the date, towards the side that its text is on.
    const across = (x - middle - SWING * dateX) * (dateX > 0 ? -1 : 1);
    return across < -NODE / 2 - room || across > NODE / 2 + 12 + textWidth(dateX) + room / 2;
  }

  function scatter(pictures: Picture[], count: number, gap: number, room: number, motion: Motion | null) {
    if (pictures.length === 0) return;
    const edge = motion ? 0 : 24;
    let left = count;
    for (let tries = count * 25; tries > 0 && left > 0; tries--) {
      const x = edge + random() * (width - 2 * edge);
      const y = start + random() * (height - start - room);
      if (!isFree(x, y, room)) continue;
      if (placed.some((other) => Math.hypot(other.x - x, other.y - y) < gap + other.room)) continue;
      left--;
      placed.push({
        picture: pictures[left % pictures.length],
        x: Math.round(x),
        y: Math.round(y),
        scale: Math.round((motion ? 0.75 + random() * 0.4 : 1.05 + random() * 0.25) * 100) / 100,
        motion,
        delay: Math.round(random() * 80) / 10,
        room: motion ? 0 : 16,
      });
    }
  }

  const area = (width * (height - start)) / ROW;
  scatter(scene.large, Math.round(area / 180) + 1, 110, 28, null);
  scatter(scene.small, Math.round(area / 26), 50, 18, scene.motion);
  return placed;
}
