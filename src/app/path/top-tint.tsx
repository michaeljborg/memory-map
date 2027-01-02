import { type RefObject, useEffect, useRef } from "react";
import { monthTint } from "./season-scenes";
import { BLEND, END_BLEND } from "./seasons";

const LAVENDER = "var(--color-lavender)";

/**
 * A strip along the top of a phone's screen in the colour of the page right behind it. Safari gives
 * the area around the clock the colour of whatever is pinned there, which would be the month banners.
 * It only counts something over 10px tall, at least 90% as wide as the screen and 4px from the top.
 */
export function TopTint({
  path,
  monthKeys,
}: {
  /** What holds the months' stretches of the page. */
  path: RefObject<HTMLElement | null>;
  monthKeys: string[];
}) {
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = strip.current;
    if (!element || !path.current) return;
    const scenes = Array.from(path.current.querySelectorAll<HTMLElement>("[data-scene]"));
    if (scenes.length === 0) return; // one solid colour
    const tints = monthKeys.map(monthTint);

    const update = () => {
      const y = element.offsetHeight;
      // Where each colour is on the screen. In between, one runs into the next.
      const stops: [y: number, colour: string][] = [];
      scenes.forEach((scene, i) => {
        const { top, bottom } = scene.getBoundingClientRect();
        if (i === 0) stops.push([top - scene.offsetTop, LAVENDER], [top, tints[0]]);
        else stops.push([top, tints[i - 1]], [top + BLEND, tints[i]]);
        if (i === scenes.length - 1) stops.push([bottom, tints[i]], [bottom + END_BLEND, LAVENDER]);
      });
      const next = stops.findIndex(([at]) => at > y);
      if (next <= 0) {
        element.style.backgroundColor = LAVENDER;
        return;
      }
      const [[from, above], [to, below]] = [stops[next - 1], stops[next]];
      const share = ((y - from) / (to - from)) * 100;
      element.style.backgroundColor = `color-mix(in srgb, ${below} ${share.toFixed(1)}%, ${above})`;
    };

    // Months also grow and shrink without any scrolling.
    const observer = new ResizeObserver(update);
    scenes.forEach((scene) => observer.observe(scene));
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [path, monthKeys]);

  return (
    <div
      ref={strip}
      aria-hidden
      data-top-tint
      className="pointer-events-none fixed inset-x-0 top-0 z-20 h-3 bg-lavender md:hidden"
    />
  );
}
