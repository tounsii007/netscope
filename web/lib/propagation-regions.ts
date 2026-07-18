/**
 * Pure helpers for the DNS-propagation map: map a resolver's home region
 * (ISO country code emitted by the backend) to a country centroid, group
 * results by region, and count the anycast/unmappable resolvers. Kept free
 * of react-leaflet so it's unit-testable without a DOM/canvas.
 */

export type PropRow = {
  resolver: string;
  region: string;
  ip: string;
  ok: boolean;
};

export interface RegionGroup {
  region: string;
  coord: [number, number];
  rows: PropRow[];
  /** true when every resolver in this region agreed / succeeded */
  allOk: boolean;
}

/** Country/region centroids for the regions the backend emits, plus common
 *  extras so a resolver-list change still maps sensibly. "Global" (anycast)
 *  is intentionally absent — it has no meaningful single location. */
export const CENTROIDS: Record<string, [number, number]> = {
  US: [39.8, -98.6], CA: [56.1, -106.3], GB: [54.0, -2.0], DE: [51.2, 10.4],
  FR: [46.2, 2.2], CH: [46.8, 8.2], NL: [52.1, 5.3], DK: [56.0, 10.0],
  SE: [62.0, 15.0], NO: [62.0, 10.0], FI: [64.0, 26.0], RU: [61.5, 105.3],
  CY: [35.1, 33.4], JP: [36.2, 138.3], CN: [35.9, 104.2], SG: [1.35, 103.8],
  IN: [22.0, 79.0], AU: [-25.3, 133.8], BR: [-14.2, -51.9], ES: [40.0, -4.0],
  IT: [42.8, 12.8], PL: [52.0, 19.0],
};

/** True when the region can be placed on the map. */
export function isMappable(region: string): boolean {
  return region in CENTROIDS;
}

/** Group mappable resolvers by region, preserving input order of regions. */
export function groupByRegion(results: PropRow[]): RegionGroup[] {
  const byRegion = new Map<string, RegionGroup>();
  for (const r of results) {
    const coord = CENTROIDS[r.region];
    if (!coord) continue;
    const g = byRegion.get(r.region) ?? { region: r.region, coord, rows: [], allOk: true };
    g.rows.push(r);
    g.allOk = g.allOk && r.ok;
    byRegion.set(r.region, g);
  }
  return [...byRegion.values()];
}

/** Count resolvers that can't be mapped (anycast / unknown region). */
export function countAnycast(results: PropRow[]): number {
  return results.filter((r) => !isMappable(r.region)).length;
}
