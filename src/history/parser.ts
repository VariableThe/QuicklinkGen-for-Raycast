import { detectInstalledBrowsers } from "../browser/detect";
import { detectProfiles } from "../browser/profiles";
import { readHistoryDatabase } from "../browser/sqlite";
import { parseIgnoreHosts } from "./filters";
import { normalizeAndMergeHistory } from "./normalize";
import { DEFAULT_SCORING_WEIGHTS, parseWeight, scoreEntries } from "./scorer";
import { BrowserProfile, ScoredHistoryEntry, ScoringWeights } from "./types";
import { logger } from "../utils/logger";

export type HistoryLoadOptions = {
  profiles?: BrowserProfile[];
  ignoredHosts?: string;
  timeRangeDays?: number;
  weights?: Partial<ScoringWeights>;
};

export type HistoryLoadResult = {
  profiles: BrowserProfile[];
  entries: ScoredHistoryEntry[];
  errors: Array<{ profile: BrowserProfile; message: string }>;
  summary: {
    totalProfiles: number;
    scannedProfiles: number;
    totalEntries: number;
    generatedAt: Date;
  };
};

export async function loadRankedHistory(
  options: HistoryLoadOptions = {},
): Promise<HistoryLoadResult> {
  const profiles = options.profiles ?? (await detectProfiles(await detectInstalledBrowsers()));
  const rows = [];
  const errors: HistoryLoadResult["errors"] = [];

  for (const profile of profiles) {
    try {
      const profileRows = await readHistoryDatabase(profile);
      rows.push(...profileRows);
    } catch (error) {
      logger.warn("Failed to read browser history", {
        profile: profile.profilePath,
        error: String(error),
      });
      errors.push({ profile, message: error instanceof Error ? error.message : String(error) });
    }
  }

  const cutoff = options.timeRangeDays ? Date.now() - options.timeRangeDays * 86_400_000 : null;
  const filteredRows = cutoff
    ? rows.filter((row) => !row.lastVisitTime || row.lastVisitTime.getTime() >= cutoff)
    : rows;
  const entries = normalizeAndMergeHistory(filteredRows, {
    ignoredHosts: parseIgnoreHosts(options.ignoredHosts),
    reduceToMeaningfulPath: true,
  });

  return {
    profiles,
    entries: scoreEntries(entries, mergeWeights(options.weights)),
    errors,
    summary: {
      totalProfiles: profiles.length,
      scannedProfiles: profiles.length - errors.length,
      totalEntries: entries.length,
      generatedAt: new Date(),
    },
  };
}

function mergeWeights(weights?: Partial<ScoringWeights>): ScoringWeights {
  return {
    frequency: parseWeight(String(weights?.frequency ?? ""), DEFAULT_SCORING_WEIGHTS.frequency),
    recency: parseWeight(String(weights?.recency ?? ""), DEFAULT_SCORING_WEIGHTS.recency),
    typed: parseWeight(String(weights?.typed ?? ""), DEFAULT_SCORING_WEIGHTS.typed),
    repeatUsage: parseWeight(
      String(weights?.repeatUsage ?? ""),
      DEFAULT_SCORING_WEIGHTS.repeatUsage,
    ),
  };
}
