export type BrowserId = "chrome" | "brave" | "arc" | "edge" | "opera" | "vivaldi" | "chromium";

export type BrowserProfile = {
  browserId: BrowserId;
  browserName: string;
  profileName: string;
  profilePath: string;
  historyPath: string;
};

export type HistoryRow = {
  url: string;
  title: string | null;
  visitCount: number;
  typedCount: number;
  lastVisitTime: Date | null;
  browserName: string;
  profileName: string;
};

export type NormalizedHistoryEntry = {
  canonicalUrl: string;
  displayUrl: string;
  host: string;
  title: string;
  visitCount: number;
  typedCount: number;
  profileCount: number;
  browserNames: string[];
  profileNames: string[];
  lastVisitTime: Date | null;
  sourceUrls: string[];
};

export type ScoringWeights = {
  frequency: number;
  recency: number;
  typed: number;
  repeatUsage: number;
};

export type ScoredHistoryEntry = NormalizedHistoryEntry & {
  score: number;
  scoreParts: {
    frequency: number;
    recency: number;
    typed: number;
    repeatUsage: number;
  };
  category: WebsiteCategory;
};

export type WebsiteCategory =
  | "Development"
  | "AI"
  | "Finance"
  | "Entertainment"
  | "Shopping"
  | "Productivity"
  | "Social"
  | "Reference"
  | "Other";
