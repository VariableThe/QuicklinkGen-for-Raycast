import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const TEMP_PREFIX = "quicklinks-ai";

export async function createTempFilePath(extension = "tmp"): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), `${TEMP_PREFIX}-`));
  const filename = `${crypto.randomUUID()}.${extension.replace(/^\./, "")}`;
  return path.join(dir, filename);
}

export async function copyToTemp(sourcePath: string, extension = "sqlite"): Promise<string> {
  const tempPath = await createTempFilePath(extension);
  await fs.copyFile(sourcePath, tempPath);
  return tempPath;
}
