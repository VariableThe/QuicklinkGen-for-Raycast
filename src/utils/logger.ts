export type Logger = {
  debug(message: string, context?: unknown): void;
  info(message: string, context?: unknown): void;
  warn(message: string, context?: unknown): void;
  error(message: string, context?: unknown): void;
};

function write(level: keyof Logger, message: string, context?: unknown): void {
  const suffix = context === undefined ? "" : ` ${JSON.stringify(context)}`;
  console[level](`[Quicklinks AI] ${message}${suffix}`);
}

export const logger: Logger = {
  debug: (message, context) => write("debug", message, context),
  info: (message, context) => write("info", message, context),
  warn: (message, context) => write("warn", message, context),
  error: (message, context) => write("error", message, context),
};
