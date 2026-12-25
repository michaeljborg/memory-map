import type { CSSProperties } from "react";

/** How a month looks on the path: its banner's picture, and the colours its dates share. */
type MonthLook = {
  /** Drawn at 448x72 with the main subject right of the middle, clear of the title. */
  art: string | null;
  background: string;
  /** The darker raised edge under the banner and the dates. */
  edge: string;
  /** Night scenes are dark, so they need white text. */
  isNight?: boolean;
};

/** January to December, the same every year. */
const LOOKS: MonthLook[] = [
  { art: "january", background: "#a9c9f7", edge: "#6f95cf" },
  { art: "february", background: "#ffcadb", edge: "#e58aa8" },
  { art: "march", background: "#c5ebfb", edge: "#7fbcd6" },
  { art: "april", background: "#bccff0", edge: "#8099c9" },
  { art: "may", background: "#ffeeb8", edge: "#e0bd62" },
  { art: "june", background: "#b5e6ff", edge: "#74b8dd" },
  { art: "july", background: "#5a4bb0", edge: "#352a78", isNight: true },
  { art: "august", background: "#a6e4f7", edge: "#5fb4cf" },
  { art: "september", background: "#ffe5b8", edge: "#dcb268" },
  { art: "october", background: "#6a4fb8", edge: "#3f2c80", isNight: true },
  { art: "november", background: "#ffe0b0", edge: "#dca763" },
  { art: "december", background: "#4d6cb5", edge: "#2c4582", isNight: true },
];

/** For dates without a day, which have no month. */
const NO_DAY: MonthLook = {
  art: null,
  background: "var(--color-card)",
  edge: "var(--color-trail)",
};

/** The look of a month like "2026-12", as CSS variables for its section of the path. */
export function monthStyle(key: string): CSSProperties {
  const look = LOOKS[Number(key.slice(5, 7)) - 1] ?? NO_DAY;
  return {
    "--month": look.background,
    "--month-edge": look.edge,
    "--month-text": look.isNight ? "#fff" : "var(--color-ink)",
    "--month-art": look.art ? `url(/banners/${look.art}.svg)` : "none",
  } as CSSProperties;
}
