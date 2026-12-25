/** Our logo: the two of us on our bench, with the name. It scales with the text size. */
export function Logo() {
  return (
    <span className="flex items-center gap-[0.35em] font-display leading-[0.95] font-semibold">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG, with nothing to optimise */}
      <img src="/logo.svg" alt="" width={92} height={96} className="h-[2.2em] w-auto shrink-0" />
      <span>
        Memory{" "}
        <span className="flex items-center gap-[0.2em]">
          Map
          {/* A bit of the trail, beside the shorter word. */}
          <svg aria-hidden viewBox="0 0 30 18" className="h-[0.75em] w-auto overflow-visible fill-none">
            <path d="M3 13C9 17 11 4 17 6S21 14 26 9" className="stroke-trail" strokeWidth={6.5} strokeLinecap="round" />
            <path d="M3 13C9 17 11 4 17 6S21 14 26 9" className="stroke-white" strokeWidth={1.4} strokeDasharray="3 3.2" />
            <circle cx="27" cy="8" r="4.2" className="fill-coral" />
          </svg>
        </span>
      </span>
    </span>
  );
}
