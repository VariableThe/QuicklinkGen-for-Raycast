import { Action, ActionPanel, Detail, Icon } from "@raycast/api";
import { ScoredHistoryEntry } from "../history/types";
import { serializeExport } from "../quicklinks/exporter";

type PreviewProps = {
  entries: ScoredHistoryEntry[];
};

export function PreviewQuicklinks({ entries }: PreviewProps) {
  const markdown = [
    `# Quicklinks Preview`,
    ``,
    `Generated ${entries.length} Quicklinks.`,
    ``,
    "```json",
    serializeExport(entries, "raycast-json").trim(),
    "```",
  ].join("\n");

  return (
    <Detail
      markdown={markdown}
      actions={
        <ActionPanel>
          <Action.CopyToClipboard
            title="Copy Raycast JSON"
            content={serializeExport(entries, "raycast-json")}
            icon={Icon.Clipboard}
          />
          <Action.CopyToClipboard
            title="Copy Generic JSON"
            content={serializeExport(entries, "json")}
            icon={Icon.Code}
          />
          <Action.CopyToClipboard
            title="Copy Csv"
            content={serializeExport(entries, "csv")}
            icon={Icon.Document}
          />
        </ActionPanel>
      }
    />
  );
}
