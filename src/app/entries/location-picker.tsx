"use client";

import dynamic from "next/dynamic";
import { type FormEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Coordinates } from "@/lib/location";
import { type Bounds, type Place, searchPlaces } from "@/lib/place-search";

// The map is a big download, so it only loads once someone opens this.
const LocationMap = dynamic(() => import("./location-map"), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center text-sm text-muted">Loading the map…</p>,
});

/** A dialog to choose a location, by searching or by tapping the map. Fills the screen on phones. */
export function LocationPicker({
  start,
  startQuery,
  onPick,
  onClose,
}: {
  /** The location so far, if there is one. */
  start: Coordinates | null;
  /** Filled in as the search, but not searched for yet. */
  startQuery: string;
  onPick: (location: Coordinates) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = useRef<Bounds | null>(null);
  const [pin, setPin] = useState(start);
  const [area, setArea] = useState<Bounds | null>(null);
  const [query, setQuery] = useState(startQuery);
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    // Not the search box, which would bring up the keyboard over the map.
    dialog.current?.focus({ preventScroll: true });
  }, []);

  // The browser's back button changes the page behind it, so don't stay open on top of that.
  const leave = useEffectEvent(onClose);
  useEffect(() => {
    const onPopState = () => leave();
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const wanted = query.trim();
    if (!wanted || searching) return;
    setSearching(true);
    setMessage(null);
    setPlaces(null);
    try {
      const results = await searchPlaces(wanted, shown.current);
      if (results.length > 0) setPlaces(results);
      else setMessage("Nothing found. Try another name, or tap the map.");
    } catch {
      setMessage("Search isn't working right now. Try again, or tap the map.");
    } finally {
      setSearching(false);
    }
  }

  function choose(place: Place) {
    setPin({ latitude: place.latitude, longitude: place.longitude });
    setArea([...place.bounds]);
    setPlaces(null);
  }

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-labelledby="location-picker-title"
      onClose={onClose}
      className="m-auto h-dvh max-h-none w-full max-w-none overflow-hidden bg-card text-ink outline-none backdrop:bg-ink/40 sm:h-[min(44rem,90dvh)] sm:max-w-2xl sm:rounded-[22px]"
    >
      <div className="flex h-full flex-col">
        <div className="p-4 pb-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="location-picker-title" className="font-display text-2xl font-semibold">
              Pick a location
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="btn-round text-lg"
            >
              ✕
            </button>
          </div>
          <form onSubmit={search} role="search" className="mt-3 flex gap-2">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Place or address"
              aria-label="Place or address"
              enterKeyHint="search"
              autoComplete="off"
              className="input min-w-0 flex-1"
            />
            <button type="submit" disabled={searching} aria-busy={searching} className="btn-secondary">
              Search
            </button>
          </form>
          <p role="status" className="text-sm font-semibold text-coral-dark not-empty:mt-2">
            {message}
          </p>
        </div>

        <div className="relative min-h-0 flex-1">
          <LocationMap
            pin={pin}
            area={area}
            onPin={setPin}
            onMove={(bounds) => {
              shown.current = bounds;
            }}
          />
          {places && (
            <ul
              aria-label="Search results"
              className="absolute inset-x-0 top-0 z-10 max-h-full divide-y divide-ink/10 overflow-y-auto overscroll-contain border-y border-ink/10 bg-card shadow-lg"
            >
              {places.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => choose(place)}
                    className="w-full cursor-pointer px-4 py-2.5 text-left -outline-offset-3 hover:bg-lavender"
                  >
                    <span className="block font-semibold">{place.name}</span>
                    <span className="line-clamp-2 text-sm text-muted">{place.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <p className="text-sm text-muted">{pin ? "Drag the pin to adjust." : "Tap the map to drop a pin."}</p>
          <button
            type="button"
            disabled={!pin}
            onClick={() => {
              if (pin) onPick(pin);
              dialog.current?.close();
            }}
            className="btn-primary"
          >
            Use location
          </button>
        </div>
      </div>
    </dialog>
  );
}
