import os from "node:os";
import path from "node:path";

export function homePath(...parts: string[]): string {
  return path.join(os.homedir(), ...parts);
}

export function expandTilde(inputPath: string): string {
  if (inputPath === "~") {
    return os.homedir();
  }

  if (inputPath.startsWith("~/")) {
    return path.join(os.homedir(), inputPath.slice(2));
  }

  return inputPath;
}

export function platformName(): NodeJS.Platform {
  return process.platform;
}
