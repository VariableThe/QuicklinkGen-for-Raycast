import { useEffect, useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Clipboard,
  Color,
  Detail,
  Icon,
  List,
  Toast,
  environment,
  open,
  showToast,
} from "@raycast/api";
import { loadRankedHistory, HistoryLoadResult } from "../history/parser";
import { BrowserProfile, ScoredHistoryEntry } from "../history/types";
import { serializeExport, saveExport, ExportFormat } from "../quicklinks/exporter";
import { generateQuicklinkName } from "../quicklinks/generator";
import { getSettings } from "./settings";
import { PreviewQuicklinks } from "./preview";

type LimitMode = "25" | "50" | "100" | "custom" | "all";
type TimeRangeMode = "7" | "30" | "all";

const CUSTOM_LIMIT = 75;

export default function GenerateQuicklinksCommand() {
  const [result, setResult] = useState<HistoryLoadResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [limitMode, setLimitMode] = useState<LimitMode>("50");
  const [timeRangeMode, setTimeRangeMode] = useState<TimeRangeMode>("all");
  const [profileFilter, setProfileFilter] = useState("all");

  useEffect(() => {
    void refresh();
  }, [timeRangeMode]);

  async function refresh() {
    setIsLoading(true);
    setError(null);
    const settings = getSettings();

    try {
      const rankedHistory = await loadRankedHistory({
        ignoredHosts: settings.ignoreHosts,
        timeRangeDays: timeRangeMode === "all" ? undefined : Number(timeRangeMode),
        weights: settings.weights,
      });
      setResult(rankedHistory);
      setSelectedIds(new Set(rankedHistory.entries.slice(0, limitFor(limitMode)).map(entryId)));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setIsLoading(false);
    }
  }

  const visibleEntries = useMemo(() => {
    const entries = result?.entries ?? [];
    const profileEntries = filterEntriesByProfile(entries, profileFilter);
    return profileEntries.slice(0, limitFor(limitMode));
  }, [result?.entries, profileFilter, limitMode]);

  const selectedEntries = useMemo(
    () => visibleEntries.filter((entry) => selectedIds.has(entryId(entry))),
    [visibleEntries, selectedIds],
  );

  function toggleEntry(entry: ScoredHistoryEntry) {
    setSelectedIds((current) => {
      const next = new Set(current);
      const id = entryId(entry);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function selectVisible() {
    setSelectedIds(new Set(visibleEntries.map(entryId)));
  }

  function deselectVisible() {
    setSelectedIds(new Set());
  }

  async function copyExport(format: ExportFormat) {
    await Clipboard.copy(serializeExport(selectedEntries, format));
    await showToast({
      style: Toast.Style.Success,
      title: "Copied export",
      message: labelForFormat(format),
    });
  }

  async function saveSelectedExport(format: ExportFormat) {
    const filePath = await saveExport(selectedEntries, format, environment.supportPath);
    await showToast({ style: Toast.Style.Success, title: "Saved export", message: filePath });
  }

  if (error) {
    return (
      <Detail
        markdown={`# Unable to load history\n\n${error}`}
        actions={
          <ActionPanel>
            <Action title="Retry" icon={Icon.ArrowClockwise} onAction={refresh} />
          </ActionPanel>
        }
      />
    );
  }

  const subtitle = result
    ? `${selectedEntries.length} selected from ${visibleEntries.length} shown · ${result.summary.scannedProfiles}/${result.summary.totalProfiles} profiles scanned`
    : "Scanning Chromium history";

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search ranked websites..."
      throttle
      navigationTitle="Quicklinks AI"
      searchBarAccessory={
        <List.Dropdown
          tooltip="Limit"
          value={limitMode}
          onChange={(value) => {
            const nextLimit = value as LimitMode;
            setLimitMode(nextLimit);
            if (result) {
              setSelectedIds(new Set(result.entries.slice(0, limitFor(nextLimit)).map(entryId)));
            }
          }}
        >
          <List.Dropdown.Section title="Quicklink Count">
            <List.Dropdown.Item title="Top 25" value="25" />
            <List.Dropdown.Item title="Top 50" value="50" />
            <List.Dropdown.Item title="Top 100" value="100" />
            <List.Dropdown.Item title={`Custom (${CUSTOM_LIMIT})`} value="custom" />
            <List.Dropdown.Item title="All" value="all" />
          </List.Dropdown.Section>
        </List.Dropdown>
      }
    >
      <List.Section title={subtitle}>
        <List.Item
          title="Filters"
          subtitle={filterSubtitle(timeRangeMode, profileFilter, result?.profiles ?? [])}
          icon={Icon.Gear}
          actions={
            <ActionPanel>
              <ActionPanel.Section title="Time Range">
                <Action
                  title="Last 7 Days"
                  icon={Icon.Calendar}
                  onAction={() => setTimeRangeMode("7")}
                />
                <Action
                  title="Last 30 Days"
                  icon={Icon.Calendar}
                  onAction={() => setTimeRangeMode("30")}
                />
                <Action
                  title="All Time"
                  icon={Icon.Clock}
                  onAction={() => setTimeRangeMode("all")}
                />
              </ActionPanel.Section>
              <ActionPanel.Section title="Selection">
                <Action title="Select Visible" icon={Icon.CheckCircle} onAction={selectVisible} />
                <Action title="Deselect Visible" icon={Icon.Circle} onAction={deselectVisible} />
              </ActionPanel.Section>
              <ProfileActions
                profiles={result?.profiles ?? []}
                setProfileFilter={setProfileFilter}
              />
              <ExportActions
                disabled={selectedEntries.length === 0}
                copyExport={copyExport}
                saveSelectedExport={saveSelectedExport}
                selectedEntries={selectedEntries}
              />
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={refresh} />
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Ranked Websites">
        {visibleEntries.map((entry, index) => {
          const selected = selectedIds.has(entryId(entry));
          return (
            <List.Item
              key={entryId(entry)}
              title={generateQuicklinkName(entry)}
              subtitle={entry.displayUrl}
              icon={selected ? { source: Icon.CheckCircle, tintColor: Color.Green } : Icon.Circle}
              accessories={[
                { text: `#${index + 1}` },
                { tag: entry.category },
                { text: `${Math.round(entry.score * 100)}%` },
                { icon: Icon.Eye, text: String(entry.visitCount) },
              ]}
              detail={<EntryDetail entry={entry} selected={selected} />}
              actions={
                <ActionPanel>
                  <Action
                    title={selected ? "Deselect Quicklink" : "Select Quicklink"}
                    icon={selected ? Icon.XMarkCircle : Icon.CheckCircle}
                    onAction={() => toggleEntry(entry)}
                  />
                  <Action.OpenInBrowser title="Open Website" url={entry.canonicalUrl} />
                  <Action.Push
                    title="Preview Quicklinks"
                    icon={Icon.Eye}
                    target={<PreviewQuicklinks entries={selectedEntries} />}
                  />
                  <ExportActions
                    disabled={selectedEntries.length === 0}
                    copyExport={copyExport}
                    saveSelectedExport={saveSelectedExport}
                    selectedEntries={selectedEntries}
                  />
                  <Action title="Select Visible" icon={Icon.CheckCircle} onAction={selectVisible} />
                  <Action title="Deselect Visible" icon={Icon.Circle} onAction={deselectVisible} />
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
    </List>
  );
}

function EntryDetail({ entry, selected }: { entry: ScoredHistoryEntry; selected: boolean }) {
  return (
    <List.Item.Detail
      markdown={[
        `# ${generateQuicklinkName(entry)}`,
        ``,
        selected ? `Selected for export.` : `Not selected.`,
        ``,
        `**URL:** ${entry.canonicalUrl}`,
        ``,
        `**Category:** ${entry.category}`,
        ``,
        `**Score:** ${entry.score.toFixed(3)}`,
        ``,
        `**Visits:** ${entry.visitCount}`,
        ``,
        `**Typed Visits:** ${entry.typedCount}`,
        ``,
        `**Last Visit:** ${entry.lastVisitTime?.toLocaleString() ?? "Unknown"}`,
        ``,
        `**Profiles:** ${entry.profileNames.join(", ")}`,
      ].join("\n")}
    />
  );
}

function ProfileActions({
  profiles,
  setProfileFilter,
}: {
  profiles: BrowserProfile[];
  setProfileFilter: (profileId: string) => void;
}) {
  return (
    <ActionPanel.Section title="Profiles">
      <Action title="All Profiles" icon={Icon.Globe} onAction={() => setProfileFilter("all")} />
      {profiles.map((profile) => (
        <Action
          key={profileKey(profile)}
          title={`${profile.browserName} / ${profile.profileName}`}
          icon={Icon.Person}
          onAction={() => setProfileFilter(profileKey(profile))}
        />
      ))}
    </ActionPanel.Section>
  );
}

function ExportActions({
  disabled,
  copyExport,
  saveSelectedExport,
  selectedEntries,
}: {
  disabled: boolean;
  copyExport: (format: ExportFormat) => Promise<void>;
  saveSelectedExport: (format: ExportFormat) => Promise<void>;
  selectedEntries: ScoredHistoryEntry[];
}) {
  return (
    <ActionPanel.Section title="Export">
      <Action.Push
        title="Preview Quicklinks"
        icon={Icon.Eye}
        target={<PreviewQuicklinks entries={selectedEntries} />}
      />
      <Action
        title="Copy Raycast JSON"
        icon={Icon.Clipboard}
        onAction={() => copyExport("raycast-json")}
      />
      <Action title="Copy Generic JSON" icon={Icon.Code} onAction={() => copyExport("json")} />
      <Action title="Copy Csv" icon={Icon.Document} onAction={() => copyExport("csv")} />
      <Action
        title="Save Raycast JSON"
        icon={Icon.SaveDocument}
        onAction={() => saveSelectedExport("raycast-json")}
      />
      <Action
        title="Save Generic JSON"
        icon={Icon.SaveDocument}
        onAction={() => saveSelectedExport("json")}
      />
      <Action
        title="Save Csv"
        icon={Icon.SaveDocument}
        onAction={() => saveSelectedExport("csv")}
      />
      <Action
        title="Open Raycast Quicklinks Settings"
        icon={Icon.Gear}
        onAction={() => open("raycast://extensions/raycast/raycast/quicklinks")}
      />
      {disabled ? (
        <Action
          title="No Entries Selected"
          icon={Icon.ExclamationMark}
          onAction={() => undefined}
        />
      ) : null}
    </ActionPanel.Section>
  );
}

function filterEntriesByProfile(
  entries: ScoredHistoryEntry[],
  profileFilter: string,
): ScoredHistoryEntry[] {
  if (profileFilter === "all") {
    return entries;
  }

  return entries.filter((entry) =>
    entry.profileNames.some((profileName) => profileName === profileFilter),
  );
}

function filterSubtitle(
  timeRangeMode: TimeRangeMode,
  profileFilter: string,
  profiles: BrowserProfile[],
): string {
  const range = timeRangeMode === "all" ? "All time" : `Last ${timeRangeMode} days`;
  const profile =
    profileFilter === "all"
      ? "All profiles"
      : (profiles.find((candidate) => profileKey(candidate) === profileFilter)?.profileName ??
        profileFilter);

  return `${range} · ${profile}`;
}

function profileKey(profile: BrowserProfile): string {
  return `${profile.browserName} / ${profile.profileName}`;
}

function entryId(entry: ScoredHistoryEntry): string {
  return entry.canonicalUrl;
}

function limitFor(limitMode: LimitMode): number {
  if (limitMode === "all") {
    return Number.POSITIVE_INFINITY;
  }

  if (limitMode === "custom") {
    return CUSTOM_LIMIT;
  }

  return Number(limitMode);
}

function labelForFormat(format: ExportFormat): string {
  switch (format) {
    case "raycast-json":
      return "Raycast Quicklinks JSON";
    case "json":
      return "Generic JSON";
    case "csv":
      return "CSV";
  }
}
