"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Coordinates } from "@/lib/location";
import type { Bounds } from "@/lib/place-search";

// The library looks for its worker next to itself, which isn't where the bundler puts it.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

// OpenFreeMap: free, without a key or an account.
const STYLE = "https://tiles.openfreemap.org/styles/bright";
/** Shown when there's no pin yet: Toronto. */
const START = { center: [-79.3832, 43.6532] as [number, number], zoom: 10 };
const PIN_ZOOM = 15;

/** A map with one pin. Tap to place it, or drag it. */
export default function LocationMap({
  pin,
  area,
  onPin,
  onMove,
}: {
  pin: Coordinates | null;
  /** Moves the map here whenever it changes. */
  area: Bounds | null;
  onPin: (pin: Coordinates) => void;
  /** Called with the area on screen, at the start and after each move. */
  onMove: (bounds: Bounds) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const [failed, setFailed] = useState(false);

  const create = useEffectEvent((element: HTMLDivElement) => {
    const created = new MapLibreMap({
      container: element,
      style: STYLE,
      ...(pin ? { center: [pin.longitude, pin.latitude], zoom: PIN_ZOOM } : START),
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
    });
    created.touchZoomRotate.disableRotation();
    created.addControl(new NavigationControl({ showCompass: false }), "top-right");
    return created;
  });
  const placed = useEffectEvent((lngLat: { wrap(): { lng: number; lat: number } }) => {
    const { lng, lat } = lngLat.wrap();
    onPin({ latitude: lat, longitude: lng });
  });
  const moved = useEffectEvent((current: MapLibreMap) => {
    onMove(current.getBounds().toArray().flat() as Bounds);
  });

  useEffect(() => {
    if (!container.current) return;
    let created: MapLibreMap;
    try {
      created = create(container.current);
    } catch {
      queueMicrotask(() => setFailed(true)); // e.g. the browser can't draw it
      return;
    }
    let isLoaded = false;
    created.on("load", () => {
      isLoaded = true;
      setFailed(false);
      moved(created);
    });
    // Later errors are single tiles that didn't load. The map still works without them.
    created.on("error", () => {
      if (!isLoaded) setFailed(true);
    });
    created.on("click", (event) => placed(event.lngLat));
    created.on("moveend", () => moved(created));
    setMap(created);
    return () => {
      created.remove();
      marker.current = null;
      setMap(null);
    };
  }, []);

  useEffect(() => {
    if (!map || !pin) return;
    if (!marker.current) {
      const added = new Marker({ color: "#ff4d5e", draggable: true });
      added.on("dragend", () => placed(added.getLngLat()));
      marker.current = added.setLngLat([pin.longitude, pin.latitude]).addTo(map);
    } else {
      marker.current.setLngLat([pin.longitude, pin.latitude]);
    }
  }, [map, pin]);

  useEffect(() => {
    if (map && area) map.fitBounds(area, { padding: 40, maxZoom: 16, duration: 900 });
  }, [map, area]);

  return (
    <div className="relative h-full">
      {/* The library's own styles set the position, so the size comes from the parent. */}
      <div ref={container} className="h-full w-full" />
      {failed && (
        <p className="absolute inset-x-4 top-4 rounded-xl bg-card p-3 text-center text-sm font-semibold text-muted">
          The map didn&apos;t load. You can still search.
        </p>
      )}
    </div>
  );
}
