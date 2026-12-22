"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { PRIORITIES, PRIORITY_COLORS, type Anomaly } from "@/lib/anomalies";

const SOURCE = "anomalies";
const POINTS = "anomaly-points";
const SELECTED = "anomaly-selected";
const PHILIPPINES: maplibregl.LngLatBoundsLike = [[117, 4.8], [126.8, 19.2]];

const raster = (url: string, attribution: string, maxzoom: number): maplibregl.StyleSpecification => ({
  version: 8,
  sources: { base: { type: "raster", tileSize: 256, maxzoom, tiles: [url], attribution } },
  layers: [{ id: "base", type: "raster", source: "base" }],
});

const BASEMAPS = {
  osm: {
    label: "OpenStreetMap",
    style: raster(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      19,
    ),
  },
  positron: { label: "Light map", style: "https://tiles.openfreemap.org/styles/positron" },
  liberty: { label: "Street map", style: "https://tiles.openfreemap.org/styles/liberty" },
  bright: { label: "Bright map", style: "https://tiles.openfreemap.org/styles/bright" },
  satellite: {
    label: "Satellite",
    style: raster(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      "Imagery © Esri, Maxar, Earthstar Geographics",
      18,
    ),
  },
};

type Basemap = keyof typeof BASEMAPS;

const toGeoJson = (items: Anomaly[]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: items.map((item) => ({
    type: "Feature",
    properties: { id: item.id, score: item.anomalyScore, priority: item.priority },
    geometry: { type: "Point", coordinates: [item.lng, item.lat] },
  })),
});

interface MapDashboardProps {
  data: Anomaly[];
  selectedId: number | null;
  /** A new object flies the map to that record, even if it is already selected. */
  focus: { anomaly: Anomaly } | null;
  onSelect: (id: number) => void;
}

export function MapDashboard({ data, selectedId, focus, onSelect }: MapDashboardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const latest = useRef({ data, selectedId, onSelect, basemap: "osm" as Basemap });
  const [basemap, setBasemap] = useState<Basemap>("osm");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    latest.current = { data, selectedId, onSelect, basemap };
  });

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: BASEMAPS.osm.style,
      bounds: PHILIPPINES,
      fitBoundsOptions: { padding: 24 },
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

    // Runs on first load and again after every basemap change.
    map.on("style.load", () => {
      const { data, selectedId, basemap } = latest.current;
      setFailed(false);
      map.addSource(SOURCE, { type: "geojson", data: toGeoJson(data) });
      map.addLayer({
        id: POINTS,
        type: "circle",
        source: SOURCE,
        layout: { "circle-sort-key": ["get", "score"] },
        paint: {
          "circle-color": [
            "match",
            ["get", "priority"],
            "Critical", PRIORITY_COLORS.Critical.solid,
            "High", PRIORITY_COLORS.High.solid,
            "Medium", PRIORITY_COLORS.Medium.solid,
            PRIORITY_COLORS.Low.solid,
          ],
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            4, ["match", ["get", "priority"], PRIORITIES[0], 8, PRIORITIES[1], 6, PRIORITIES[2], 4, 2.5],
            10, ["match", ["get", "priority"], PRIORITIES[0], 13, PRIORITIES[1], 11, PRIORITIES[2], 9, 7],
          ],
          "circle-stroke-width": 1,
          "circle-stroke-color": "#fff",
          "circle-opacity": 0.9,
        },
      });
      map.addLayer({
        id: SELECTED,
        type: "circle",
        source: SOURCE,
        filter: ["==", ["get", "id"], selectedId ?? -1],
        paint: {
          "circle-radius": 14,
          "circle-color": "transparent",
          "circle-stroke-width": 3,
          "circle-stroke-color": basemap === "satellite" ? "#fff" : "#0f172a",
        },
      });
    });

    map.on("error", () => {
      if (!map.getSource(SOURCE)) setFailed(true);
    });

    const topFeatureAt = (point: maplibregl.Point) => {
      if (!map.getLayer(POINTS)) return undefined;
      return map
        .queryRenderedFeatures(point, { layers: [POINTS] })
        .sort((a, b) => b.properties.score - a.properties.score)[0];
    };

    const tooltip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 10 });
    map.on("mousemove", (event) => {
      const feature = topFeatureAt(event.point);
      map.getCanvas().style.cursor = feature ? "pointer" : "";
      const item = feature && latest.current.data.find((d) => d.id === feature.properties.id);
      if (!item) {
        tooltip.remove();
        return;
      }
      const content = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = item.name;
      content.append(
        name,
        document.createElement("br"),
        `${item.municipality} · ${item.priority} ${item.anomalyScore.toFixed(1)}`,
      );
      tooltip.setLngLat([item.lng, item.lat]).setDOMContent(content).addTo(map);
    });

    map.on("click", (event) => {
      const feature = topFeatureAt(event.point);
      if (feature) latest.current.onSelect(feature.properties.id);
    });

    return () => {
      mapRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    mapRef.current?.getSource<maplibregl.GeoJSONSource>(SOURCE)?.setData(toGeoJson(data));
  }, [data]);

  useEffect(() => {
    const map = mapRef.current;
    if (map?.getLayer(SELECTED)) map.setFilter(SELECTED, ["==", ["get", "id"], selectedId ?? -1]);
  }, [selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    map.flyTo({
      center: [focus.anomaly.lng, focus.anomaly.lat],
      zoom: Math.max(map.getZoom(), 9),
      duration: 900,
    });
  }, [focus]);

  const changeBasemap = (next: Basemap) => {
    setBasemap(next);
    latest.current.basemap = next;
    mapRef.current?.setStyle(BASEMAPS[next].style, { diff: false });
  };

  const control = "absolute top-3 z-10 h-9 rounded-lg border border-border bg-white px-3 text-[13px] font-medium shadow-sm";

  return (
    <div className="relative h-full w-full">
      {/* MapLibre sets its own position on this element, so size it explicitly. */}
      <div ref={containerRef} className="h-full w-full" />
      <select
        aria-label="Map style"
        value={basemap}
        onChange={(event) => changeBasemap(event.target.value as Basemap)}
        className={`${control} left-3`}
      >
        {Object.entries(BASEMAPS).map(([key, { label }]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => mapRef.current?.fitBounds(PHILIPPINES, { padding: 24, duration: 700 })}
        className={`${control} right-3`}
      >
        Reset view
      </button>
      {failed && (
        <p role="alert" className="absolute inset-x-3 top-14 z-10 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-800">
          The map could not load. Check your connection or choose another map style.
        </p>
      )}
    </div>
  );
}
