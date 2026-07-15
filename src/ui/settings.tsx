import { getPreferenceValues } from "@raycast/api";
import { DEFAULT_SCORING_WEIGHTS, parseWeight } from "../history/scorer";
import { ScoringWeights } from "../history/types";

type Preferences = {
  frequencyWeight: string;
  recencyWeight: string;
  typedWeight: string;
  repeatUsageWeight: string;
  ignoreHosts?: string;
};

export function getSettings(): { weights: ScoringWeights; ignoreHosts?: string } {
  const preferences = getPreferenceValues<Preferences>();

  return {
    weights: {
      frequency: parseWeight(preferences.frequencyWeight, DEFAULT_SCORING_WEIGHTS.frequency),
      recency: parseWeight(preferences.recencyWeight, DEFAULT_SCORING_WEIGHTS.recency),
      typed: parseWeight(preferences.typedWeight, DEFAULT_SCORING_WEIGHTS.typed),
      repeatUsage: parseWeight(preferences.repeatUsageWeight, DEFAULT_SCORING_WEIGHTS.repeatUsage),
    },
    ignoreHosts: preferences.ignoreHosts,
  };
}
