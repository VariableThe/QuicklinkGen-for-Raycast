import fs from "node:fs/promises";
import path from "node:path";
import { BrowserDefinition } from "./detect";
import { BrowserProfile } from "../history/types";

const PROFILE_DIR_PATTERNS = [/^Default$/, /^Profile \d+$/, /^Guest Profile$/, /^System Profile$/];

export async function detectProfiles(browsers: BrowserDefinition[]): Promise<BrowserProfile[]> {
  const profiles: BrowserProfile[] = [];

  for (const browser of browsers) {
    for (const userDataPath of browser.userDataPaths) {
      const candidates = await findProfileCandidates(userDataPath);

      for (const profilePath of candidates) {
        const historyPath = path.join(profilePath, "History");
        try {
          const stat = await fs.stat(historyPath);
          if (stat.isFile()) {
            profiles.push({
              browserId: browser.id,
              browserName: browser.name,
              profileName: path.basename(profilePath),
              profilePath,
              historyPath,
            });
          }
        } catch {
          // Profiles without History are ignored.
        }
      }
    }
  }

  return profiles.sort((a, b) =>
    `${a.browserName}:${a.profileName}`.localeCompare(`${b.browserName}:${b.profileName}`),
  );
}

async function findProfileCandidates(userDataPath: string): Promise<string[]> {
  const entries = await fs.readdir(userDataPath, { withFileTypes: true });
  const directHistoryPath = path.join(userDataPath, "History");
  const candidates: string[] = [];

  try {
    const directHistory = await fs.stat(directHistoryPath);
    if (directHistory.isFile()) {
      candidates.push(userDataPath);
    }
  } catch {
    // Standard Chromium profiles keep History in profile subdirectories.
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    if (PROFILE_DIR_PATTERNS.some((pattern) => pattern.test(entry.name))) {
      candidates.push(path.join(userDataPath, entry.name));
    }
  }

  return candidates;
}
