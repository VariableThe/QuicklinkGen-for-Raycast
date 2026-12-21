import { ScoredHistoryEntry } from "../history/types";

export type Quicklink = {
  name: string;
  link: string;
};

// Raycast's Import Quicklinks command reads a top-level array of { name, link } objects.
export type RaycastQuicklinksExport = Quicklink[];

export function generateQuicklinks(entries: ScoredHistoryEntry[]): Quicklink[] {
  return entries.map((entry) => ({
    name: generateQuicklinkName(entry),
    link: entry.canonicalUrl,
  }));
}

export function generateRaycastQuicklinksExport(
  entries: ScoredHistoryEntry[],
): RaycastQuicklinksExport {
  return generateQuicklinks(entries);
}

export function generateQuicklinkName(entry: ScoredHistoryEntry): string {
  const title = cleanTitle(entry.title);

  if (title && !looksLikeUrl(title)) {
    return title;
  }

  return titleCaseHost(entry.host);
}

function cleanTitle(title: string): string {
  return title
    .replace(/\s+/g, " ")
    .replace(/\s[-|·•]\s.*$/, "")
    .trim()
    .slice(0, 80);
}

function looksLikeUrl(value: string): boolean {
  return /^https?:\/\//i.test(value) || value.includes(".com/") || value.includes(".app/");
}

function titleCaseHost(host: string): string {
  const domain = host.split(".").slice(0, -1).join(".") || host;
  return domain
    .split(/[.-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
