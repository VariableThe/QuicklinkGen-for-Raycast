import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import { promisify } from "node:util";
import { BrowserProfile, HistoryRow } from "../history/types";
import { copyToTemp } from "../utils/temp";

const execFileAsync = promisify(execFile);

type UrlTableRow = {
  url: string;
  title: string | null;
  visit_count: number | null;
  typed_count?: number | null;
  last_visit_time: number | null;
};

export async function readHistoryDatabase(profile: BrowserProfile): Promise<HistoryRow[]> {
  const tempPath = await copyToTemp(profile.historyPath, "sqlite");

  try {
    const hasTypedCount = await hasColumn(tempPath, "urls", "typed_count");
    const typedColumn = hasTypedCount ? "typed_count" : "0 AS typed_count";
    const rows = await queryJson<UrlTableRow>(
      tempPath,
      `
        SELECT url, title, visit_count, ${typedColumn}, last_visit_time
        FROM urls
        WHERE url IS NOT NULL AND url != ''
      `,
    );

    return rows.map((row) => ({
      url: row.url,
      title: row.title,
      visitCount: row.visit_count ?? 0,
      typedCount: row.typed_count ?? 0,
      lastVisitTime: chromeTimestampToDate(row.last_visit_time),
      browserName: profile.browserName,
      profileName: profile.profileName,
    }));
  } finally {
    await fs.rm(tempPath, { force: true });
  }
}

export function chromeTimestampToDate(timestamp: number | null): Date | null {
  if (!timestamp || timestamp <= 0) {
    return null;
  }

  const windowsEpochOffsetMs = 11644473600000;
  const unixMs = timestamp / 1000 - windowsEpochOffsetMs;
  const date = new Date(unixMs);

  return Number.isNaN(date.getTime()) ? null : date;
}

async function hasColumn(
  databasePath: string,
  tableName: string,
  columnName: string,
): Promise<boolean> {
  const rows = await queryJson<{ name: string }>(
    databasePath,
    `PRAGMA table_info(${quoteIdentifier(tableName)})`,
  );
  return rows.some((row) => row.name === columnName);
}

async function queryJson<T>(databasePath: string, sql: string): Promise<T[]> {
  const { stdout } = await execFileAsync("sqlite3", ["-readonly", "-json", databasePath, sql], {
    maxBuffer: 64 * 1024 * 1024,
  });
  const trimmedOutput = stdout.trim();

  if (!trimmedOutput) {
    return [];
  }

  return JSON.parse(trimmedOutput) as T[];
}

function quoteIdentifier(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}
