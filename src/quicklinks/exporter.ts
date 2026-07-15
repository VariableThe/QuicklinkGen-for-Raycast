import fs from "node:fs/promises";
import path from "node:path";
import { environment } from "@raycast/api";
import { ScoredHistoryEntry } from "../history/types";
import { generateQuicklinks, generateRaycastQuicklinksExport } from "./generator";

export type ExportFormat = "raycast-json" | "json" | "csv";

export function serializeExport(entries: ScoredHistoryEntry[], format: ExportFormat): string {
  switch (format) {
    case "raycast-json":
      return `${JSON.stringify(generateRaycastQuicklinksExport(entries), null, 2)}\n`;
    case "json":
      return `${JSON.stringify(entries.map(toGenericJson), null, 2)}\n`;
    case "csv":
      return toCsv(entries);
  }
}

export async function saveExport(
  entries: ScoredHistoryEntry[],
  format: ExportFormat,
): Promise<string> {
  await fs.mkdir(environment.supportPath, { recursive: true });
  const filePath = path.join(
    environment.supportPath,
    `quicklinks-ai-${timestamp()}.${extensionFor(format)}`,
  );
  await fs.writeFile(filePath, serializeExport(entries, format), "utf8");
  return filePath;
}

function toGenericJson(entry: ScoredHistoryEntry) {
  return {
    name: generateQuicklinks([entry])[0]?.name ?? entry.title,
    url: entry.canonicalUrl,
    displayUrl: entry.displayUrl,
    host: entry.host,
    title: entry.title,
    category: entry.category,
    score: Number(entry.score.toFixed(4)),
    visitCount: entry.visitCount,
    typedCount: entry.typedCount,
    profileCount: entry.profileCount,
    lastVisitTime: entry.lastVisitTime?.toISOString() ?? null,
    browsers: entry.browserNames,
    profiles: entry.profileNames,
  };
}

function toCsv(entries: ScoredHistoryEntry[]): string {
  const rows = [
    [
      "name",
      "url",
      "host",
      "title",
      "category",
      "score",
      "visit_count",
      "typed_count",
      "profile_count",
      "last_visit_time",
      "browsers",
      "profiles",
    ],
    ...entries.map((entry) => {
      const generic = toGenericJson(entry);
      return [
        generic.name,
        generic.url,
        generic.host,
        generic.title,
        generic.category,
        generic.score,
        generic.visitCount,
        generic.typedCount,
        generic.profileCount,
        generic.lastVisitTime ?? "",
        generic.browsers.join("; "),
        generic.profiles.join("; "),
      ];
    }),
  ];

  return `${rows.map((row) => row.map(csvCell).join(",")).join("\n")}\n`;
}

function csvCell(value: unknown): string {
  const text = String(value ?? "");
  if (!/[",\n]/.test(text)) {
    return text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function extensionFor(format: ExportFormat): string {
  return format === "csv" ? "csv" : "json";
}

function timestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-");
}
