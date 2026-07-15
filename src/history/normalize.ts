import { HistoryRow, NormalizedHistoryEntry } from "./types";
import { normalizeHost, shouldIgnoreUrl } from "./filters";

const TRACKING_PARAMETER_PATTERNS = [/^utm_/i, /^vero_/i, /^mc_/i, /^oly_/i, /^ga_/i, /^pk_/i];

const TRACKING_PARAMETERS = new Set([
  "_hsenc",
  "_hsmi",
  "campaignid",
  "fbclid",
  "gclid",
  "gbraid",
  "igshid",
  "mc_cid",
  "mc_eid",
  "mkt_tok",
  "msclkid",
  "ocid",
  "ref",
  "scid",
  "spm",
  "twclid",
  "wbraid",
  "yclid",
]);

const MEANINGFUL_PATH_SEGMENTS = 2;

export type NormalizeOptions = {
  ignoredHosts?: Set<string>;
  reduceToMeaningfulPath?: boolean;
};

export function normalizeAndMergeHistory(
  rows: HistoryRow[],
  options: NormalizeOptions = {},
): NormalizedHistoryEntry[] {
  const merged = new Map<string, NormalizedHistoryEntry>();
  const ignoredHosts = options.ignoredHosts ?? new Set<string>();

  for (const row of rows) {
    const normalized = normalizeUrl(row.url, {
      ignoredHosts,
      reduceToMeaningfulPath: options.reduceToMeaningfulPath ?? true,
    });

    if (!normalized) {
      continue;
    }

    const existing = merged.get(normalized.canonicalUrl);
    if (!existing) {
      merged.set(normalized.canonicalUrl, {
        canonicalUrl: normalized.canonicalUrl,
        displayUrl: normalized.displayUrl,
        host: normalized.host,
        title: bestTitle(row.title, normalized.host),
        visitCount: row.visitCount,
        typedCount: row.typedCount,
        profileCount: 1,
        browserNames: [row.browserName],
        profileNames: [`${row.browserName} / ${row.profileName}`],
        lastVisitTime: row.lastVisitTime,
        sourceUrls: [row.url],
      });
      continue;
    }

    existing.visitCount += row.visitCount;
    existing.typedCount += row.typedCount;
    existing.sourceUrls.push(row.url);
    existing.title = chooseBetterTitle(existing.title, row.title, existing.host);
    existing.browserNames = addUnique(existing.browserNames, row.browserName);
    existing.profileNames = addUnique(
      existing.profileNames,
      `${row.browserName} / ${row.profileName}`,
    );
    existing.profileCount = existing.profileNames.length;

    if (isAfter(row.lastVisitTime, existing.lastVisitTime)) {
      existing.lastVisitTime = row.lastVisitTime;
    }
  }

  return Array.from(merged.values());
}

export function normalizeUrl(
  rawUrl: string,
  options: NormalizeOptions = {},
): { canonicalUrl: string; displayUrl: string; host: string } | null {
  if (shouldIgnoreUrl(rawUrl, options.ignoredHosts)) {
    return null;
  }

  const parsed = new URL(rawUrl);
  parsed.hash = "";
  parsed.hostname = normalizeHost(parsed.hostname);
  parsed.protocol = parsed.protocol.toLowerCase();
  parsed.pathname = normalizePath(parsed.pathname, options.reduceToMeaningfulPath ?? true);
  parsed.search = normalizeSearchParams(parsed.searchParams);

  const canonicalUrl = parsed.toString().replace(/\/$/, "");
  const displayUrl = canonicalUrl.replace(/^https?:\/\//, "");

  return { canonicalUrl, displayUrl, host: parsed.hostname };
}

function normalizeSearchParams(searchParams: URLSearchParams): string {
  const keptParams = new URLSearchParams();

  Array.from(searchParams.entries())
    .filter(([key]) => !isTrackingParameter(key))
    .sort(([left], [right]) => left.localeCompare(right))
    .forEach(([key, value]) => keptParams.append(key, value));

  const serialized = keptParams.toString();
  return serialized ? `?${serialized}` : "";
}

function normalizePath(pathname: string, reduceToMeaningfulPath: boolean): string {
  const decoded = safeDecode(pathname);
  const withoutTrailingSlash = decoded.replace(/\/+$/, "");

  if (!withoutTrailingSlash || withoutTrailingSlash === "/") {
    return "/";
  }

  if (!reduceToMeaningfulPath) {
    return encodeURI(withoutTrailingSlash);
  }

  const segments = withoutTrailingSlash.split("/").filter(Boolean);
  const meaningfulSegments = segments
    .filter((segment) => !looksLikeSessionOrTrackingSegment(segment))
    .slice(0, MEANINGFUL_PATH_SEGMENTS);

  return meaningfulSegments.length === 0
    ? "/"
    : `/${meaningfulSegments.map(encodeURIComponent).join("/")}`;
}

function looksLikeSessionOrTrackingSegment(segment: string): boolean {
  return /^[a-f0-9]{16,}$/i.test(segment) || /^[0-9]{8,}$/.test(segment);
}

function isTrackingParameter(key: string): boolean {
  const normalizedKey = key.toLowerCase();
  return (
    TRACKING_PARAMETERS.has(normalizedKey) ||
    TRACKING_PARAMETER_PATTERNS.some((pattern) => pattern.test(key))
  );
}

function safeDecode(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

function bestTitle(title: string | null, fallback: string): string {
  const trimmed = title?.trim();
  return trimmed || fallback;
}

function chooseBetterTitle(current: string, candidate: string | null, host: string): string {
  const normalizedCandidate = bestTitle(candidate, host);
  if (current === host || normalizedCandidate.length < current.length) {
    return normalizedCandidate;
  }

  return current;
}

function addUnique(values: string[], candidate: string): string[] {
  return values.includes(candidate) ? values : [...values, candidate];
}

function isAfter(candidate: Date | null, current: Date | null): boolean {
  if (!candidate) {
    return false;
  }

  if (!current) {
    return true;
  }

  return candidate.getTime() > current.getTime();
}
