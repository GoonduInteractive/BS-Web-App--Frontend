"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import type { Feature, MultiPolygon, Position } from "geojson";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110 from "world-atlas/land-110m.json";

import { pulseLayer } from "@/components/community/map-pulse";
import { scatterPins } from "@/components/community/map-scatter";
import { cn } from "@/lib/utils/cn";
import type { Messages } from "@/lib/utils/messages";
import type { PlayerHotspot } from "@/types/players";

const STYLE = {
  url: process.env.NEXT_PUBLIC_MAP_STYLE ?? "https://tiles.openfreemap.org/styles/dark",
  attribution: [
    { label: "© OpenFreeMap", href: "https://openfreemap.org/" },
    { label: "© OpenMapTiles", href: "https://www.openmaptiles.org/" },
    { label: "© OpenStreetMap contributors", href: "https://www.openstreetmap.org/copyright" },
  ],
} as const;

const HOME = { center: [6.5, 20] as [number, number], zoom: 1.85, disc: 732 };
const STREET_ZOOM = 12;
const PLAYERS_FROM = 9;
const ZOOM = { min: 1, max: 17 };
const DOTS_UNTIL = 3;
const TILES_FROM = 5.5;
const PITCH = 50;
const PITCH_FROM = 7;
const BUILDINGS_FROM = 13;
const BUILDINGS_FULL = 15;

const topology = land110 as unknown as Topology<{ land: GeometryCollection }>;
const land = unwrap(feature(topology, topology.objects.land).features[0] as Feature<MultiPolygon>);

// Natural Earth splits Fiji, Wrangel Island and Chukotka at the antimeridian, which draws a line across
// a flat map. Unwrap each ring and draw anything past ±180 twice, a full turn apart.
function unwrap(input: Feature<MultiPolygon>): Feature<MultiPolygon> {
  const polygons: Position[][][] = [];
  for (const polygon of input.geometry.coordinates) {
    if (polygon[0].some(([, lat]) => lat < -80)) continue;
    let offset = 0;
    let crossed = false;
    const rings = polygon.map((ring) =>
      ring.map(([lon, lat], i, r) => {
        if (i === 0) offset = 0;
        else {
          const jump = lon - r[i - 1][0];
          if (jump > 180) offset -= 360;
          else if (jump < -180) offset += 360;
          if (offset !== 0) crossed = true;
        }
        return [lon + offset, lat];
      }),
    );
    polygons.push(rings);
    if (crossed) {
      const turn = rings[0].some(([lon]) => lon > 180) ? -360 : 360;
      polygons.push(rings.map((ring) => ring.map(([lon, lat]) => [lon + turn, lat])));
    }
  }
  return { type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: polygons } };
}

function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

function dotImage(color: string, ratio: number): ImageData {
  const size = 8 * ratio;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(4 * ratio, 4 * ratio, 2 * ratio, 0, Math.PI * 2);
  ctx.fill();
  return ctx.getImageData(0, 0, size, size);
}

function pinElement(className: string): HTMLDivElement {
  const el = document.createElement("div");
  el.className = className;
  el.innerHTML = `<img src="/assets/community/map pin.svg" alt="" width="27" height="37" draggable="false">`;
  return el;
}

export function ActiveMap({
  hotspots,
  selected,
  onSelect,
  messages,
  className,
  discClassName,
}: {
  hotspots: readonly PlayerHotspot[];
  selected: PlayerHotspot | null;
  onSelect: (spot: PlayerHotspot) => void;
  messages: Messages;
  className?: string;
  discClassName?: string;
}) {
  const t = messages.community.map;
  const disc = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const select = useRef(onSelect);
  useEffect(() => {
    select.current = onSelect;
  });

  const pinLabel = useMemo(
    () => (spot: PlayerHotspot) =>
      t.pinLabel.replace("{city}", spot.city).replace("{country}", spot.country).replace("{n}", String(spot.active)),
    [t.pinLabel],
  );

  useEffect(() => {
    const el = disc.current;
    if (!el) return;
    let cancelled = false;
    let instance: MapLibreMap | null = null;
    let visibility: IntersectionObserver | null = null;
    let onVisibility: (() => void) | null = null;
    const pins = markers.current;

    void import("maplibre-gl").then((ml) => {
      if (cancelled || !disc.current) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const css = getComputedStyle(document.documentElement);
      const globe = css.getPropertyValue("--color-globe").trim() || "#140e0e";
      const ink = css.getPropertyValue("--color-menu-fg").trim() || "#fbfbfb";
      const signal = css.getPropertyValue("--color-signal").trim() || "#fb0b01";

      try {
        instance = new ml.Map({
          container: el,
          style: STYLE.url,
          center: HOME.center,
          zoom: Math.max(ZOOM.min, HOME.zoom + Math.log2(el.clientWidth / HOME.disc)),
          minZoom: ZOOM.min,
          maxZoom: ZOOM.max,
          maxPitch: PITCH,
          attributionControl: false,
          renderWorldCopies: true,
          dragPan: !coarse,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          boxZoom: false,
          fadeDuration: reduced ? 0 : 300,
        });
      } catch {
        setFailed(true);
        return;
      }
      const m = instance;
      map.current = m;
      m.touchZoomRotate.disableRotation();
      m.keyboard.disableRotation();
      m.getCanvas().setAttribute("aria-label", t.mapLabel);

      m.on("load", () => {
        if (cancelled) return;

        const basemap = m.getStyle().layers.map((layer) => layer.id);
        let streetsOn = true;
        const streets = () => {
          const on = m.getZoom() >= DOTS_UNTIL - 0.25;
          if (on === streetsOn) return;
          streetsOn = on;
          for (const id of basemap) m.setLayoutProperty(id, "visibility", on ? "visible" : "none");
        };

        if (m.getSource("openmaptiles")) {
          m.addLayer({
            id: "buildings-3d",
            type: "fill-extrusion",
            source: "openmaptiles",
            "source-layer": "building",
            minzoom: BUILDINGS_FROM,
            paint: {
              "fill-extrusion-color": "#2a2222",
              "fill-extrusion-opacity": 0.85,
              "fill-extrusion-height": reduced
                ? ["coalesce", ["get", "render_height"], 0]
                : [
                    "interpolate",
                    ["linear"],
                    ["zoom"],
                    BUILDINGS_FROM,
                    0,
                    BUILDINGS_FULL,
                    ["coalesce", ["get", "render_height"], 0],
                  ],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
            },
          });
        }

        const fade = (from: number, to: number) =>
          ["interpolate", ["linear"], ["zoom"], DOTS_UNTIL, from, TILES_FROM, to] as unknown as number;
        m.addLayer({ id: "globe-cover", type: "background", paint: { "background-color": globe, "background-opacity": fade(1, 0) } });
        const ratio = Math.max(1, Math.round(window.devicePixelRatio || 1));
        m.addImage("map-dots", dotImage(ink, ratio), { pixelRatio: ratio });
        m.addSource("land", { type: "geojson", data: land });
        m.addLayer({
          id: "land-dots",
          type: "fill",
          source: "land",
          paint: { "fill-pattern": "map-dots", "fill-opacity": fade(1, 0), "fill-antialias": false },
        });

        const live = hotspots.filter((spot) => spot.active > 0);
        if (!reduced && live.length) {
          const pulse = pulseLayer({
            points: live.map((spot) => ({
              lon: spot.lon,
              lat: spot.lat,
              seed: seedOf(spot.id),
              size: 0.8 + 0.5 * Math.min(1, Math.log10(Math.max(1, spot.active)) / 2),
            })),
            color: signal,
            fadeFrom: PLAYERS_FROM,
            toMercator: (lngLat) => ml.MercatorCoordinate.fromLngLat(lngLat),
          });
          m.addLayer(pulse);
          let onScreen = true;
          const update = () => pulse.setRunning(onScreen && document.visibilityState === "visible");
          visibility = new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting;
            update();
          });
          visibility.observe(el);
          onVisibility = update;
          document.addEventListener("visibilitychange", update);
        }

        markers.current.clear();
        for (const spot of hotspots) {
          const pin = pinElement("map-pin");
          pin.tabIndex = 0;
          pin.setAttribute("role", "button");
          pin.setAttribute("aria-label", pinLabel(spot));
          pin.title = pinLabel(spot);
          pin.addEventListener("click", (e) => {
            e.stopPropagation();
            select.current(spot);
          });
          pin.addEventListener("keydown", (e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            select.current(spot);
          });
          const marker = new ml.Marker({ element: pin, anchor: "bottom" }).setLngLat([spot.lon, spot.lat]).addTo(m);
          markers.current.set(spot.id, marker);
        }

        const groups = new Map<string, Marker[]>();
        for (const spot of hotspots) {
          groups.set(
            spot.id,
            scatterPins(spot).map((p) => {
              const pin = pinElement("map-pin map-pin--player");
              pin.setAttribute("aria-hidden", "true");
              return new ml.Marker({ element: pin, anchor: "bottom" }).setLngLat([p.lon, p.lat]);
            }),
          );
        }
        const shown = new Set<string>();
        const regionShown = new Set(hotspots.map((spot) => spot.id));
        const sync = () => {
          const close = m.getZoom() >= PLAYERS_FROM;
          const bounds = m.getBounds();
          const lonPad = (bounds.getEast() - bounds.getWest()) / 2;
          const latPad = (bounds.getNorth() - bounds.getSouth()) / 2;
          for (const spot of hotspots) {
            const region = markers.current.get(spot.id);
            const players = groups.get(spot.id) ?? [];
            if (!region) continue;
            const near =
              spot.lon >= bounds.getWest() - lonPad &&
              spot.lon <= bounds.getEast() + lonPad &&
              spot.lat >= bounds.getSouth() - latPad &&
              spot.lat <= bounds.getNorth() + latPad;
            const showPlayers = close && near && players.length > 0;
            if (showPlayers && !shown.has(spot.id)) {
              for (const p of players) p.addTo(m);
              shown.add(spot.id);
            } else if (!showPlayers && shown.has(spot.id)) {
              for (const p of players) p.remove();
              shown.delete(spot.id);
            }
            const showRegion = !(close && players.length > 0);
            if (!showRegion && regionShown.has(spot.id)) {
              region.remove();
              regionShown.delete(spot.id);
            } else if (showRegion && !regionShown.has(spot.id)) {
              region.addTo(m);
              regionShown.add(spot.id);
            }
          }
        };

        const level = () => {
          if (m.getZoom() < PITCH_FROM && m.getPitch() > 0 && !m.isMoving())
            m.easeTo({ pitch: 0, duration: reduced ? 0 : 500 });
        };

        m.on("zoom", streets);
        m.on("moveend", () => {
          sync();
          level();
        });
        streets();
        sync();

        if (!reduced && hotspots.length) {
          void import("gsap").then(({ gsap }) => {
            if (cancelled) return;
            gsap.from(el.querySelectorAll(".map-pin:not(.map-pin--player) img"), {
              y: -18,
              opacity: 0,
              duration: 0.6,
              ease: "back.out(1.7)",
              stagger: 0.04,
              clearProps: "opacity,transform,translate,rotate,scale",
            });
          });
        }

        setReady(true);
      });
    });

    return () => {
      cancelled = true;
      visibility?.disconnect();
      if (onVisibility) document.removeEventListener("visibilitychange", onVisibility);
      instance?.remove();
      map.current = null;
      pins.clear();
      setReady(false);
    };
  }, [hotspots, pinLabel, t.mapLabel]);

  const lastSelected = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    const chosen = selected?.id ?? null;
    for (const [id, marker] of markers.current) {
      marker.getElement().classList.toggle("is-selected", id === chosen);
      marker.getElement().setAttribute("aria-pressed", String(id === chosen));
    }
    if (lastSelected.current === chosen) return;
    const first = lastSelected.current === undefined;
    lastSelected.current = chosen;
    if (first || !selected) return;
    const center: [number, number] = [selected.lon, selected.lat];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) m.jumpTo({ center, zoom: STREET_ZOOM });
    else m.flyTo({ center, zoom: STREET_ZOOM, pitch: PITCH, duration: 2200, curve: 1.5 });
  }, [selected, ready]);

  useEffect(() => {
    const el = disc.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => map.current?.resize());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const zoomBy = (delta: number) => {
    const m = map.current;
    if (!m) return;
    const center: [number, number] = selected ? [selected.lon, selected.lat] : m.getCenter().toArray();
    const zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, m.getZoom() + delta));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) m.jumpTo({ center, zoom });
    else m.flyTo({ center, zoom, pitch: zoom >= PITCH_FROM ? PITCH : 0, duration: 600 });
  };

  return (
    <div className={cn("relative", className)}>
      <div className="flex justify-center overflow-hidden">
        <div
          ref={disc}
          data-lenis-prevent
          role="region"
          aria-label={t.mapLabel}
          className={cn(
            "map-disc bg-globe relative aspect-square w-full shrink-0 overflow-hidden rounded-full select-none",
            discClassName,
          )}
        >
          {failed && (
            <p className="text-menu-fg/70 font-body text-body-sm absolute inset-0 grid place-items-center px-[18%] text-center">
              {t.unavailable}
            </p>
          )}
        </div>
      </div>

      {!failed && (
        <div className="absolute right-5 bottom-5 flex flex-col gap-1.5 lg:right-6 lg:bottom-6">
          <ZoomButton label={t.zoomIn} onClick={() => zoomBy(1)}>
            +
          </ZoomButton>
          <ZoomButton label={t.zoomOut} onClick={() => zoomBy(-1)}>
            −
          </ZoomButton>
        </div>
      )}

      <p className="text-menu-fg/45 font-body pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 text-[0.625rem] leading-none whitespace-nowrap">
        {STYLE.attribution.map((a, i) => (
          <a
            key={a.href}
            href={a.href}
            target="_blank"
            rel="noreferrer"
            className="hover:text-menu-fg focus-visible:outline-signal pointer-events-auto transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {i ? ` ${a.label}` : a.label}
          </a>
        ))}
      </p>
    </div>
  );
}

function ZoomButton({ label, onClick, children }: { label: string; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="bg-globe text-menu-fg font-body border-menu-fg/25 hover:border-menu-fg/60 focus-visible:outline-signal ease-gate grid size-9 cursor-pointer place-items-center rounded-full border text-[1.125rem] leading-none transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      {children}
    </button>
  );
}
