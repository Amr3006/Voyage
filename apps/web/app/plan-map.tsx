import tokens from "../../../docs/05-design/design-tokens.json";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  Map as Atlas,
  Marker,
  LngLatBounds,
  NavigationControl,
  ScaleControl,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Point } from "./plan-data";

export type Pin = Point & { id: string; name: string; number?: number };
type Town = [number, number, string];
function labels(map: Atlas, pins: () => Pin[]) {
  const files = new Map<string, Promise<Town[]>>();
  let version = 0;
  let markers: Marker[] = [];
  async function draw() {
    const request = ++version;
    const bounds = map.getBounds();
    const bands = new Set<string>();
    if (map.getZoom() < 5) bands.add("world");
    else
      for (
        let n = Math.floor((bounds.getWest() + 180) / 20);
        n <= Math.floor((bounds.getEast() + 180) / 20);
        n++
      )
        bands.add(String(((n % 18) + 18) % 18));
    const chunks = await Promise.all(
      [...bands].map((key) => {
        if (!files.has(key))
          files.set(
            key,
            fetch("/atlas/cities-" + key)
              .then((r) => r.json())
              .catch(() => {
                files.delete(key);
                return [];
              }),
          );
        return files.get(key)!;
      }),
    );
    if (version !== request) return;
    markers.forEach((m) => m.remove());
    markers = [];
    const el = map.getContainer();
    const spots: { x: number; y: number }[] = pins().map((p) =>
      map.project([p.lng, p.lat]),
    );
    for (const rows of chunks)
      for (const [lng, lat, name] of rows) {
        if (markers.length >= 20) return;
        if (!bounds.contains([lng, lat])) continue;
        const point = map.project([lng, lat]);
        if (
          point.x < name.length * 4 ||
          point.x > el.clientWidth - name.length * 4 ||
          point.y < 20 ||
          point.y > el.clientHeight - 25 ||
          spots.some(
            (p) => Math.abs(p.x - point.x) < 95 && Math.abs(p.y - point.y) < 32,
          )
        )
          continue;
        spots.push(point);
        const label = document.createElement("span");
        label.className = "town";
        label.setAttribute("aria-hidden", "true");
        label.textContent = name;
        markers.push(
          new Marker({ element: label }).setLngLat([lng, lat]).addTo(map),
        );
      }
  }
  map.on("moveend", draw);
  map.on("load", draw);
  return () => {
    version++;
    map.off("moveend", draw);
    map.off("load", draw);
    markers.forEach((m) => m.remove());
  };
}
export default function PlanMap({
  pins,
  dayRoute,
  selected,
  onSelect,
  onPoint,
  center,
}: {
  pins: Pin[];
  dayRoute?: boolean;
  selected: string;
  onSelect: (id: string) => void;
  onPoint?: (point: Point) => void;
  center?: Point;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Atlas>();
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const getPins = useEffectEvent(() => pins);
  const choose = useEffectEvent((id: string) => onSelect(id));
  const drop = useEffectEvent((p: Point) => onPoint?.(p));
  useEffect(() => {
    const el = element.current!;
    let atlas: Atlas;
    try {
      setWorkerUrl(
        new URL("/atlas/maplibre-gl-worker.mjs", location.origin).href,
      );
      atlas = new Atlas({
        container: el,
        center: [10, 36],
        zoom: 1,
        attributionControl: false,
        style: {
          version: 8,
          sources: { earth: { type: "geojson", data: "/atlas/land" } },
          layers: [
            {
              id: "water",
              type: "background",
              paint: { "background-color": tokens.color.light.water },
            },
            {
              id: "earth",
              type: "fill",
              source: "earth",
              paint: {
                "fill-color": tokens.color.light.background,
                "fill-outline-color": tokens.color.light.borderStrong,
              },
            },
            {
              id: "coast",
              type: "line",
              source: "earth",
              paint: {
                "line-color": tokens.color.light.textMutedStrong,
                "line-width": 1.3,
              },
            },
          ],
        },
      });
    } catch {
      setError(true);
      return;
    }
    atlas.addControl(
      new NavigationControl({ showCompass: false }),
      "top-right",
    );
    atlas.addControl(new ScaleControl(), "bottom-left");
    atlas.on("load", () => setReady(true));
    atlas.on("error", () => setError(true));
    atlas.on("contextmenu", (e) => {
      e.preventDefault();
      drop({ lat: e.lngLat.lat, lng: e.lngLat.wrap().lng });
    });
    let hold: ReturnType<typeof setTimeout>;
    atlas.on("touchstart", (e) => {
      clearTimeout(hold);
      if (e.points.length === 1)
        hold = setTimeout(
          () => drop({ lat: e.lngLat.lat, lng: e.lngLat.wrap().lng }),
          600,
        );
    });
    for (const event of ["touchmove", "touchend", "touchcancel"] as const)
      atlas.on(event, () => clearTimeout(hold));
    const observer = new ResizeObserver(() => atlas.resize());
    observer.observe(el);
    const clearLabels = labels(atlas, getPins);
    setMap(atlas);
    return () => {
      clearTimeout(hold);
      observer.disconnect();
      clearLabels();
      atlas.remove();
    };
  }, []);
  function fit() {
    if (!map) return;
    if (!pins.length) {
      map.jumpTo({
        center: center ? [center.lng, center.lat] : [10, 36],
        zoom: center ? 6 : 1,
      });
      return;
    }
    const bounds = new LngLatBounds();
    for (const p of pins) bounds.extend([p.lng, p.lat]);
    map.fitBounds(bounds, {
      padding: { top: 86, bottom: 48, left: 45, right: 60 },
      maxZoom: 11,
      duration: 0,
    });
  }
  const signature = JSON.stringify(
    pins.map((p) => [p.id, p.lat, p.lng, p.number, p.name]),
  );
  useEffect(() => {
    if (!map) return;
    const draw = () => {
      if (map.getLayer("day-route")) map.removeLayer("day-route");
      if (map.getSource("day-route")) map.removeSource("day-route");
      const coordinates = pins
        .filter((p) => p.number)
        .map((p) => [p.lng, p.lat]);
      if (!dayRoute || coordinates.length < 2) return;
      map.addSource("day-route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates },
        },
      });
      map.addLayer({
        id: "day-route",
        type: "line",
        source: "day-route",
        paint: {
          "line-color": tokens.color.light.primary,
          "line-width": 4,
          "line-dasharray": [2, 1],
        },
      });
    };
    if (map.isStyleLoaded()) draw();
    else map.once("idle", draw);
    return () => {
      map.off("idle", draw);
    };
  }, [pins, dayRoute, map]);
  const reset = useEffectEvent(fit);
  useEffect(() => {
    reset();
  }, [signature, center?.lat, center?.lng, map]);
  useEffect(() => {
    if (!map) return;
    const at = new Map<string, number>();
    const markers = pins.map((p) => {
      const key = p.lng + "," + p.lat;
      const stack = at.get(key) ?? 0;
      at.set(key, stack + 1);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pin" + (p.number ? "" : " saved-pin");
      button.textContent = p.number ? String(p.number) : "★";
      button.setAttribute(
        "aria-label",
        (p.number ? "Stop " + p.number : "Saved place") + " · " + p.name,
      );
      button.setAttribute("aria-pressed", String(selected === p.id));
      button.title = p.name;
      button.onclick = () => choose(p.id);
      return new Marker({
        element: button,
        offset: [
          stack % 2 === 1 ? -37 * Math.ceil(stack / 2) : 37 * (stack / 2),
          0,
        ],
      })
        .setLngLat([p.lng, p.lat])
        .addTo(map);
    });
    return () => markers.forEach((m) => m.remove());
  }, [map, pins, selected]);
  useEffect(() => {
    const p = pins.find((pin) => pin.id === selected);
    if (map && p && !map.getBounds().contains([p.lng, p.lat]))
      map.jumpTo({ center: [p.lng, p.lat] });
  }, [map, selected, pins]);
  return (
    <div className="map-frame">
      <div className="plan-map" ref={element} aria-label="Itinerary map" />
      {error ? (
        <p role="status">
          Map unavailable. Use the list and coordinate fields.
        </p>
      ) : !ready ? (
        <p role="status">Loading map…</p>
      ) : (
        <button className="fit" onClick={fit}>
          Fit map
        </button>
      )}
      <small>
        Natural Earth · GeoNames · Regional map
        {onPoint ? " · Hold or right-click to save a point" : ""}
      </small>
    </div>
  );
}
