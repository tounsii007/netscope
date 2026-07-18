import { describe, it, expect } from "vitest";
import {
  CENTROIDS,
  isMappable,
  groupByRegion,
  countAnycast,
  type PropRow,
} from "@/lib/propagation-regions";

const row = (resolver: string, region: string, ok: boolean): PropRow => ({
  resolver,
  region,
  ip: `ip-${resolver}`,
  ok,
});

describe("isMappable", () => {
  it("accepts known country codes and rejects anycast/unknown", () => {
    expect(isMappable("US")).toBe(true);
    expect(isMappable("DE")).toBe(true);
    expect(isMappable("Global")).toBe(false);
    expect(isMappable("ZZ")).toBe(false);
  });
});

describe("groupByRegion", () => {
  it("groups mappable resolvers by region with a valid centroid", () => {
    const groups = groupByRegion([
      row("Google", "US", true),
      row("OpenDNS", "US", true),
      row("DNS.WATCH", "DE", true),
      row("Cloudflare", "Global", true), // anycast — dropped
    ]);
    const us = groups.find((g) => g.region === "US");
    expect(groups.map((g) => g.region).sort()).toEqual(["DE", "US"]);
    expect(us?.rows).toHaveLength(2);
    expect(us?.coord).toEqual(CENTROIDS.US);
    expect(groups.some((g) => g.region === "Global")).toBe(false);
  });

  it("marks a region allOk only when every resolver there succeeded", () => {
    const groups = groupByRegion([
      row("Google", "US", true),
      row("OpenDNS", "US", false),
      row("DNS.WATCH", "DE", true),
    ]);
    expect(groups.find((g) => g.region === "US")?.allOk).toBe(false);
    expect(groups.find((g) => g.region === "DE")?.allOk).toBe(true);
  });

  it("returns nothing when no resolver is mappable", () => {
    expect(groupByRegion([row("Cloudflare", "Global", true)])).toEqual([]);
  });
});

describe("countAnycast", () => {
  it("counts resolvers whose region can't be placed on the map", () => {
    expect(
      countAnycast([
        row("Cloudflare", "Global", true),
        row("NextDNS", "Global", true),
        row("Google", "US", true),
        row("Weird", "ZZ", true),
      ]),
    ).toBe(3); // 2 Global + 1 unknown
  });

  it("is zero when every resolver is mappable", () => {
    expect(countAnycast([row("Google", "US", true), row("DNS.WATCH", "DE", true)])).toBe(0);
  });
});
