import {
  NormalizedHistoryEntry,
  ScoredHistoryEntry,
  ScoringWeights,
  WebsiteCategory,
} from "./types";

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  frequency: 0.45,
  recency: 0.3,
  typed: 0.2,
  repeatUsage: 0.05,
};

export function scoreEntries(
  entries: NormalizedHistoryEntry[],
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
  now = new Date(),
): ScoredHistoryEntry[] {
  const maxVisitCount = Math.max(1, ...entries.map((entry) => entry.visitCount));
  const maxTypedCount = Math.max(1, ...entries.map((entry) => entry.typedCount));
  const maxProfileCount = Math.max(1, ...entries.map((entry) => entry.profileCount));
  const normalizedWeights = normalizeWeights(weights);

  return entries
    .map((entry) => {
      const scoreParts = {
        frequency: logarithmicScore(entry.visitCount, maxVisitCount),
        recency: recencyScore(entry.lastVisitTime, now),
        typed: logarithmicScore(entry.typedCount, maxTypedCount),
        repeatUsage: entry.profileCount / maxProfileCount,
      };

      const score =
        scoreParts.frequency * normalizedWeights.frequency +
        scoreParts.recency * normalizedWeights.recency +
        scoreParts.typed * normalizedWeights.typed +
        scoreParts.repeatUsage * normalizedWeights.repeatUsage;

      return {
        ...entry,
        score,
        scoreParts,
        category: categorizeHost(entry.host),
      };
    })
    .sort(
      (a, b) => b.score - a.score || b.visitCount - a.visitCount || a.host.localeCompare(b.host),
    );
}

export function normalizeWeights(weights: ScoringWeights): ScoringWeights {
  const sanitized = {
    frequency: Math.max(0, weights.frequency),
    recency: Math.max(0, weights.recency),
    typed: Math.max(0, weights.typed),
    repeatUsage: Math.max(0, weights.repeatUsage),
  };
  const total = sanitized.frequency + sanitized.recency + sanitized.typed + sanitized.repeatUsage;

  if (total === 0) {
    return DEFAULT_SCORING_WEIGHTS;
  }

  return {
    frequency: sanitized.frequency / total,
    recency: sanitized.recency / total,
    typed: sanitized.typed / total,
    repeatUsage: sanitized.repeatUsage / total,
  };
}

export function parseWeight(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function logarithmicScore(value: number, maxValue: number): number {
  if (value <= 0) {
    return 0;
  }

  return Math.log1p(value) / Math.log1p(maxValue);
}

function recencyScore(lastVisitTime: Date | null, now: Date): number {
  if (!lastVisitTime) {
    return 0;
  }

  const ageDays = Math.max(0, (now.getTime() - lastVisitTime.getTime()) / 86_400_000);
  return Math.exp(-ageDays / 30);
}

function categorizeHost(host: string): WebsiteCategory {
  if (
    matches(host, [
      "github.com",
      "gitlab.com",
      "stackoverflow.com",
      "developer.mozilla.org",
      "docs.",
    ])
  ) {
    return "Development";
  }

  if (
    matches(host, ["openai.com", "anthropic.com", "perplexity.ai", "huggingface.co", "cursor.com"])
  ) {
    return "AI";
  }

  if (matches(host, ["stripe.com", "coinbase.com", "finance.yahoo.com", "bank", "paypal.com"])) {
    return "Finance";
  }

  if (matches(host, ["youtube.com", "netflix.com", "spotify.com", "twitch.tv"])) {
    return "Entertainment";
  }

  if (matches(host, ["amazon.", "shopify.com", "etsy.com", "ebay.com"])) {
    return "Shopping";
  }

  if (matches(host, ["notion.so", "linear.app", "figma.com", "slack.com", "calendar.google.com"])) {
    return "Productivity";
  }

  if (
    matches(host, [
      "x.com",
      "twitter.com",
      "linkedin.com",
      "facebook.com",
      "instagram.com",
      "reddit.com",
    ])
  ) {
    return "Social";
  }

  if (matches(host, ["wikipedia.org", "medium.com", "substack.com", "news.ycombinator.com"])) {
    return "Reference";
  }

  return "Other";
}

function matches(host: string, needles: string[]): boolean {
  return needles.some((needle) => host === needle || host.includes(needle));
}
