// Path geometry in px. The trail is a sine wave that runs on behind the banners. Every date sits on it, one per row.
export const WIDTH = 320;
export const ROW = 300;
export const SWING = 76;
export const NODE = 76;
/** How tall a month's banner is. */
export const BANNER = 72;
const ROWS_PER_WAVE = 8;

/**
 * Where the trail is, `row` rows down the whole path: -1 is far left, 1 is far right.
 * Rounded because the server and browser can disagree on the last digits of Math.sin, which
 * React reports as a hydration mismatch.
 */
export function trailX(row: number): number {
  return Math.round(Math.sin((row * 2 * Math.PI) / ROWS_PER_WAVE) * 1000) / 1000;
}

/** How wide a date's text can be, on whichever side of it has more room. */
export function textWidth(x: number): number {
  return Math.round(WIDTH / 2 + Math.abs(x) * SWING - NODE / 2 - 12);
}
