"use client";

import { useEffect, useState } from "react";
import { LineIcon } from "./line-icon";

/** How far down the page it appears, in px. */
const SHOW_AFTER = 300;

/** An arrow in the corner of the screen that scrolls back to the top. Hidden while already there. */
export function BackToTop() {
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    const update = () => setIsShown(window.scrollY > SHOW_AFTER);
    update(); // the browser may bring back an earlier scroll position
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <button
      type="button"
      onClick={() => {
        const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: isCalm ? "instant" : "smooth" });
      }}
      aria-label="Back to top"
      title="Back to top"
      className={`fixed right-4 bottom-5 z-20 grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-plum text-white shadow-[0_4px_0_var(--color-plum-dark),0_8px_16px_rgb(43_27_90/0.25)] transition-[opacity,translate,visibility] duration-200 active:translate-y-0.5 [&>svg]:h-6 [&>svg]:w-6 [&>svg]:stroke-[2.8] motion-reduce:transition-none ${
        isShown ? "" : "invisible translate-y-3 opacity-0"
      }`}
    >
      <LineIcon>
        <path d="M12 19V5.5M5.5 11.5 12 5l6.5 6.5" />
      </LineIcon>
    </button>
  );
}
