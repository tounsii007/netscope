"use client";

import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import { groupByRegion, type PropRow } from "@/lib/propagation-regions";

/**
 * World map of DNS-propagation results. The backend tags each public
 * resolver with a home region (ISO country code, or "Global" for anycast).
 * We plot the country-located resolvers at country centroids, coloured by
 * whether every resolver in that region agreed (green) or any failed/
 * diverged (red). Anycast resolvers have no meaningful single location and
 * are handled by the caller (listed separately), not placed on the map.
 *
 * Region → coordinate mapping lives in lib/propagation-regions.ts (pure +
 * unit-tested). CircleMarker is used instead of a pin so we don't depend on
 * Leaflet's marker-icon image assets. Tiles follow the active theme.
 */
export default function PropagationMap({ results }: { results: PropRow[] }) {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const attr = document.documentElement.getAttribute("data-theme");
    setDark(attr ? attr === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);

  const groups = groupByRegion(results);
  const tiles = dark ? "dark_all" : "light_all";

  return (
    <div className="h-[380px] w-full overflow-hidden rounded-xl border border-border">
      <MapContainer
        center={[25, 8]}
        zoom={2}
        minZoom={1}
        worldCopyJump
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={`https://{s}.basemaps.cartocdn.com/${tiles}/{z}/{x}/{y}{r}.png`}
        />
        {groups.map((g) => (
            <CircleMarker
              key={g.region}
              center={g.coord}
              radius={8}
              pathOptions={{
                color: "#ffffff",
                weight: 1.5,
                fillColor: g.allOk ? "#22c55e" : "#ef4444",
                fillOpacity: 0.9,
              }}
            >
              <Popup>
                <div style={{ minWidth: 150 }}>
                  <strong>{g.region}</strong>
                  <ul style={{ margin: "6px 0 0", padding: 0, listStyle: "none" }}>
                    {g.rows.map((r) => (
                      <li key={r.ip} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <span style={{ color: r.ok ? "#16a34a" : "#dc2626" }}>{r.ok ? "✓" : "✗"}</span>
                        <span>{r.resolver}</span>
                        <code style={{ fontSize: 11, opacity: 0.7 }}>{r.ip}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              </Popup>
            </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
