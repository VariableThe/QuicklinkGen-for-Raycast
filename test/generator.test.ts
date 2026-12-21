import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { generateRaycastQuicklinksExport } from "../src/quicklinks/generator";
import type { ScoredHistoryEntry } from "../src/history/types";
import { saveExport, serializeExport } from "../src/quicklinks/exporter";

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

describe("serializeExport", () => {
  const entries = [entry("example.invalid/guide", "Guide - Example Docs")];

  it("writes import-ready JSON, including an empty export", () => {
    const text = serializeExport(entries, "raycast-json");
    expect(text.endsWith("\n")).toBe(true);
    expect(JSON.parse(text)).toEqual([{ name: "Guide", link: "https://example.invalid/guide" }]);
    expect(JSON.parse(serializeExport([], "raycast-json"))).toEqual([]);
  });

  it("saves the exact import-ready JSON to disk", async () => {
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), "quicklinks-export-test-"));
    const directory = path.join(temp, "support folder");
    try {
      const file = await saveExport(entries, "raycast-json", directory);
      expect(path.dirname(file)).toBe(directory);
      expect(path.extname(file)).toBe(".json");
      expect(JSON.parse(await fs.readFile(file, "utf8"))).toEqual([
        { name: "Guide", link: "https://example.invalid/guide" },
      ]);
    } finally {
      await fs.rm(temp, { recursive: true, force: true });
    }
  });

  it("keeps generic JSON and CSV separate from Raycast's import schema", () => {
    const generic = JSON.parse(serializeExport(entries, "json"));
    expect(generic[0]).toMatchObject({
      name: "Guide",
      url: "https://example.invalid/guide",
      visitCount: 10,
    });
    expect(generic[0]).not.toHaveProperty("link");
    const [header, row] = serializeExport(entries, "csv").split("\n");
    expect(header.startsWith("name,url,host,")).toBe(true);
    expect(row.startsWith("Guide,https://example.invalid/guide,example.invalid,")).toBe(true);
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
