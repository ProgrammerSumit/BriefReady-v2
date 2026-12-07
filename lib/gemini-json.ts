export const DEFAULT_MODEL = "gemini-4-hydrogen";

export function getModelName(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

export function isNonRetryableAuthError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();
  return (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission_denied") ||
    lower.includes("unauthenticated") ||
    /\b401\b/.test(message) ||
    /\b403\b/.test(message)
  );
}

export function isRetryableModelError(error: unknown): boolean {
  return !isNonRetryableAuthError(error);
}

export function stripJsonMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export function parseModelJson<T>(raw: string, stageLabel: string): T {
  const cleaned = stripJsonMarkdownFences(raw);
  if (!cleaned) {
    throw new Error(`${stageLabel} returned an empty response from Gemini.`);
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Invalid JSON output.";
    throw new Error(
      `${stageLabel} received incomplete or invalid JSON from Gemini: ${reason}`
    );
  }
}
