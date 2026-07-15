import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { BrowserId } from "../history/types";
import { homePath, platformName } from "../utils/paths";

export const BrowserDefinitionSchema = z.object({
  id: z.enum(["chrome", "brave", "arc", "edge", "opera", "vivaldi", "chromium"]),
  name: z.string(),
  userDataPaths: z.array(z.string()),
});

export type BrowserDefinition = z.infer<typeof BrowserDefinitionSchema>;

const macBrowserDefinitions: BrowserDefinition[] = [
  {
    id: "chrome",
    name: "Google Chrome",
    userDataPaths: [homePath("Library", "Application Support", "Google", "Chrome")],
  },
  {
    id: "brave",
    name: "Brave",
    userDataPaths: [homePath("Library", "Application Support", "BraveSoftware", "Brave-Browser")],
  },
  {
    id: "arc",
    name: "Arc",
    userDataPaths: [homePath("Library", "Application Support", "Arc", "User Data")],
  },
  {
    id: "edge",
    name: "Microsoft Edge",
    userDataPaths: [homePath("Library", "Application Support", "Microsoft Edge")],
  },
  {
    id: "opera",
    name: "Opera",
    userDataPaths: [
      homePath("Library", "Application Support", "com.operasoftware.Opera"),
      homePath("Library", "Application Support", "Opera Software", "Opera Stable"),
    ],
  },
  {
    id: "vivaldi",
    name: "Vivaldi",
    userDataPaths: [homePath("Library", "Application Support", "Vivaldi")],
  },
  {
    id: "chromium",
    name: "Chromium",
    userDataPaths: [homePath("Library", "Application Support", "Chromium")],
  },
];

const linuxBrowserDefinitions: BrowserDefinition[] = [
  { id: "chrome", name: "Google Chrome", userDataPaths: [homePath(".config", "google-chrome")] },
  {
    id: "brave",
    name: "Brave",
    userDataPaths: [homePath(".config", "BraveSoftware", "Brave-Browser")],
  },
  { id: "edge", name: "Microsoft Edge", userDataPaths: [homePath(".config", "microsoft-edge")] },
  { id: "opera", name: "Opera", userDataPaths: [homePath(".config", "opera")] },
  { id: "vivaldi", name: "Vivaldi", userDataPaths: [homePath(".config", "vivaldi")] },
  { id: "chromium", name: "Chromium", userDataPaths: [homePath(".config", "chromium")] },
  { id: "arc", name: "Arc", userDataPaths: [] },
];

const windowsBrowserDefinitions: BrowserDefinition[] = [
  {
    id: "chrome",
    name: "Google Chrome",
    userDataPaths: [path.join(process.env.LOCALAPPDATA ?? "", "Google", "Chrome", "User Data")],
  },
  {
    id: "brave",
    name: "Brave",
    userDataPaths: [
      path.join(process.env.LOCALAPPDATA ?? "", "BraveSoftware", "Brave-Browser", "User Data"),
    ],
  },
  {
    id: "edge",
    name: "Microsoft Edge",
    userDataPaths: [path.join(process.env.LOCALAPPDATA ?? "", "Microsoft", "Edge", "User Data")],
  },
  {
    id: "opera",
    name: "Opera",
    userDataPaths: [path.join(process.env.APPDATA ?? "", "Opera Software", "Opera Stable")],
  },
  {
    id: "vivaldi",
    name: "Vivaldi",
    userDataPaths: [path.join(process.env.LOCALAPPDATA ?? "", "Vivaldi", "User Data")],
  },
  {
    id: "chromium",
    name: "Chromium",
    userDataPaths: [path.join(process.env.LOCALAPPDATA ?? "", "Chromium", "User Data")],
  },
  { id: "arc", name: "Arc", userDataPaths: [] },
];

export function getBrowserDefinitions(
  platform: NodeJS.Platform = platformName(),
): BrowserDefinition[] {
  if (platform === "darwin") {
    return macBrowserDefinitions;
  }

  if (platform === "win32") {
    return windowsBrowserDefinitions;
  }

  return linuxBrowserDefinitions;
}

export async function detectInstalledBrowsers(): Promise<BrowserDefinition[]> {
  const definitions = getBrowserDefinitions();
  const installed: BrowserDefinition[] = [];

  for (const definition of definitions) {
    const existingPaths = [];

    for (const userDataPath of definition.userDataPaths) {
      if (!userDataPath) {
        continue;
      }

      try {
        const stat = await fs.stat(userDataPath);
        if (stat.isDirectory()) {
          existingPaths.push(userDataPath);
        }
      } catch {
        // Missing browser data directories are expected.
      }
    }

    if (existingPaths.length > 0) {
      installed.push({
        ...definition,
        userDataPaths: existingPaths,
        id: definition.id as BrowserId,
      });
    }
  }

  return installed;
}
