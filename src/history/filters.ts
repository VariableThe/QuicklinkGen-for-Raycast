const BLOCKED_PROTOCOLS = new Set([
  "about:",
  "arc:",
  "brave:",
  "chrome:",
  "chrome-extension:",
  "devtools:",
  "edge:",
  "file:",
  "moz-extension:",
  "opera:",
  "vivaldi:",
]);

const BLOCKED_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);

export function shouldIgnoreUrl(rawUrl: string, ignoredHosts: Set<string> = new Set()): boolean {
  const trimmedUrl = rawUrl.trim();
  if (!trimmedUrl || trimmedUrl === "about:blank") {
    return true;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmedUrl);
  } catch {
    return true;
  }

  if (BLOCKED_PROTOCOLS.has(parsed.protocol)) {
    return true;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return true;
  }

  const host = normalizeHost(parsed.hostname);

  if (!host || BLOCKED_HOSTS.has(host) || host.endsWith(".localhost")) {
    return true;
  }

  return (
    ignoredHosts.has(host) ||
    Array.from(ignoredHosts).some((ignoredHost) => host.endsWith(`.${ignoredHost}`))
  );
}

export function normalizeHost(host: string): string {
  return host.toLowerCase().replace(/^www\./, "");
}

export function parseIgnoreHosts(value?: string): Set<string> {
  if (!value) {
    return new Set();
  }

  return new Set(
    value
      .split(",")
      .map((host) => normalizeHost(host.trim()))
      .filter(Boolean),
  );
}
