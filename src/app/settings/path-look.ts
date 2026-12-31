/** How the background of the path looks. Everyone picks their own, on each device. */
export type PathLook = {
  background: "seasons" | "solid";
  isAnimated: boolean;
  /** 1 is the boldest and 4 the softest. */
  softness: number;
};

/** How much of a month's colour shows at each softness, the boldest first. The pictures match. */
const STRENGTHS = ["80%", "55%", "38%", "24%"];
export const SOFTEST = STRENGTHS.length;

const DEFAULT_LOOK: PathLook = { background: "seasons", isAnimated: true, softness: 3 };

/** For the cookie, like "seasons-moving-3". */
export function writeLook({ background, isAnimated, softness }: PathLook): string {
  return [background, isAnimated ? "moving" : "still", softness].join("-");
}

export function readLook(value: string | undefined): PathLook {
  const match = /^(seasons|solid)-(moving|still)-([1-4])$/.exec(value ?? "");
  if (!match) return DEFAULT_LOOK;
  return {
    background: match[1] as PathLook["background"],
    isAnimated: match[2] === "moving",
    softness: Number(match[3]),
  };
}

/** The CSS variables behind the seasons: how strong their colours are, and their pictures. */
export function lookStyle({ background, softness }: PathLook): Record<`--${string}`, string> {
  return {
    "--season-strength": background === "seasons" ? STRENGTHS[softness - 1] : "0%",
    "--season-pictures": `url(/seasons-${softness}.webp)`,
  };
}
