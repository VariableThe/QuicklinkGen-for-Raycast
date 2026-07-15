import { describe, expect, it } from "vitest";
import { normalizeAndMergeHistory, normalizeUrl } from "../src/history/normalize";
import { HistoryRow } from "../src/history/types";

describe("normalizeUrl", () => {
  it("removes tracking parameters and normalizes hosts", () => {
    const normalized = normalizeUrl(
      "https://www.Example.com/products/widget?utm_source=newsletter&gclid=abc&color=blue#details",
    );

    expect(normalized).toEqual({
      canonicalUrl: "https://example.com/products/widget?color=blue",
      displayUrl: "example.com/products/widget?color=blue",
      host: "example.com",
    });
  });

  it("ignores browser internal and local URLs", () => {
    expect(normalizeUrl("chrome://settings")).toBeNull();
    expect(normalizeUrl("file:///tmp/index.html")).toBeNull();
    expect(normalizeUrl("http://localhost:3000")).toBeNull();
    expect(normalizeUrl("about:blank")).toBeNull();
  });

  it("reduces noisy long paths to a meaningful path", () => {
    const normalized = normalizeUrl("https://docs.example.com/a/b/c/d?utm_campaign=test");

    expect(normalized?.canonicalUrl).toBe("https://docs.example.com/a/b");
  });
});

describe("normalizeAndMergeHistory", () => {
  it("merges duplicate canonical URLs across profiles", () => {
    const rows: HistoryRow[] = [
      row("https://www.example.com/?utm_source=email", 3, "Chrome", "Default"),
      row("https://example.com", 5, "Brave", "Profile 1"),
    ];

    const [entry] = normalizeAndMergeHistory(rows);

    expect(entry.visitCount).toBe(8);
    expect(entry.profileCount).toBe(2);
    expect(entry.browserNames).toEqual(["Chrome", "Brave"]);
  });
});

function row(
  url: string,
  visitCount: number,
  browserName: string,
  profileName: string,
): HistoryRow {
  return {
    url,
    title: "Example",
    visitCount,
    typedCount: 1,
    lastVisitTime: new Date("2026-01-01T00:00:00Z"),
    browserName,
    profileName,
  };
}
