import { describe, expect, it } from "vitest";
import { generateRaycastQuicklinksExport } from "../src/quicklinks/generator";
import { ScoredHistoryEntry } from "../src/history/types";

describe("generateRaycastQuicklinksExport", () => {
  it("produces the top-level array of { name, link } objects that Import Quicklinks reads", () => {
    const exported = generateRaycastQuicklinksExport([
      entry("github.com", "GitHub"),
      entry("docs.example.com/guide", "Guide - Example Docs"),
    ]);

    expect(JSON.parse(JSON.stringify(exported))).toEqual([
      { name: "GitHub", link: "https://github.com" },
      { name: "Guide", link: "https://docs.example.com/guide" },
    ]);
  });
});

function entry(displayUrl: string, title: string): ScoredHistoryEntry {
  const host = displayUrl.split("/")[0];
  return {
    canonicalUrl: `https://${displayUrl}`,
    displayUrl,
    host,
    title,
    visitCount: 10,
    typedCount: 1,
    profileCount: 1,
    browserNames: ["Chrome"],
    profileNames: ["Chrome / Default"],
    lastVisitTime: new Date("2026-07-14T00:00:00Z"),
    sourceUrls: [`https://${displayUrl}`],
    score: 1,
    scoreParts: { frequency: 1, recency: 1, typed: 1, repeatUsage: 1 },
    category: "Other",
  };
}
