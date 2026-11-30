"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import Map, { Marker, type ViewStateChangeEvent } from "react-map-gl/maplibre";
import { useCallback } from "react";

import { urgencyColor, type Urgency } from "@karuna/ui";

type CasePoint = {
  _id: string;
  title: string;
  urgency: Urgency;
  geo: { lat: number; lng: number };
};

type Bounds = {
  ne: { lat: number; lng: number };
  sw: { lat: number; lng: number };
};

const STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL ??
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

export function MapCanvas({
  cases,
  center,
  onBoundsChange,
}: {
  cases: CasePoint[];
  center: { lat: number; lng: number };
  onBoundsChange: (bounds: Bounds) => void;
}) {
  const handleMoveEnd = useCallback(
    (event: ViewStateChangeEvent) => {
      const map = event.target;
      const b = map.getBounds();
      onBoundsChange({
        ne: { lat: b.getNorth(), lng: b.getEast() },
        sw: { lat: b.getSouth(), lng: b.getWest() },
      });
    },
    [onBoundsChange],
  );

  return (
    <Map
      initialViewState={{
        latitude: center.lat,
        longitude: center.lng,
        zoom: 11,
      }}
      mapStyle={STYLE_URL}
      onMoveEnd={handleMoveEnd}
      style={{ width: "100%", height: "100%" }}
    >
      {cases.map((caseItem) => (
        <Marker
          key={caseItem._id}
          latitude={caseItem.geo.lat}
          longitude={caseItem.geo.lng}
          anchor="center"
        >
          <span
            title={caseItem.title}
            className="block h-4 w-4 rounded-full border-2 border-white shadow"
            style={{ backgroundColor: urgencyColor(caseItem.urgency) }}
          />
        </Marker>
      ))}
    </Map>
  );
}
