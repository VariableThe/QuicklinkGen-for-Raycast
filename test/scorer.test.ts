import { describe, expect, it } from "vitest";
import { scoreEntries, normalizeWeights } from "../src/history/scorer";
import { NormalizedHistoryEntry } from "../src/history/types";

describe("normalizeWeights", () => {
  it("normalizes positive weights", () => {
    expect(normalizeWeights({ frequency: 2, recency: 1, typed: 1, repeatUsage: 0 })).toEqual({
      frequency: 0.5,
      recency: 0.25,
      typed: 0.25,
      repeatUsage: 0,
    });
  });
});

describe("scoreEntries", () => {
  it("ranks frequent, recent, typed entries higher", () => {
    const now = new Date("2026-07-15T00:00:00Z");
    const [top] = scoreEntries(
      [
        entry("old.example.com", 100, 1, "2025-01-01T00:00:00Z"),
        entry("fresh.example.com", 70, 20, "2026-07-14T00:00:00Z"),
      ],
      { frequency: 0.35, recency: 0.4, typed: 0.2, repeatUsage: 0.05 },
      now,
    );

    expect(top.host).toBe("fresh.example.com");
  });

  it("adds categories", () => {
    const [entryWithCategory] = scoreEntries([entry("github.com", 10, 2, "2026-07-14T00:00:00Z")]);

    expect(entryWithCategory.category).toBe("Development");
  });
});

function entry(
  host: string,
  visitCount: number,
  typedCount: number,
  lastVisitTime: string,
): NormalizedHistoryEntry {
  return {
    canonicalUrl: `https://${host}`,
    displayUrl: host,
    host,
    title: host,
    visitCount,
    typedCount,
    profileCount: 1,
    browserNames: ["Chrome"],
    profileNames: ["Chrome / Default"],
    lastVisitTime: new Date(lastVisitTime),
    sourceUrls: [`https://${host}`],
  };
}
