export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
export const GROQ_CHAT_COMPLETIONS_URL =
  "https://api.groq.com/openai/v1/chat/completions";

export function getModelName(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

export function getGroqModelName(): string {
  return process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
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
    throw new Error(`${stageLabel} returned an empty response.`);
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Invalid JSON output.";
    throw new Error(
      `${stageLabel} received incomplete or invalid JSON: ${reason}`
    );
  }
}

export interface GroqJsonRequest {
  apiKey: string;
  model: string;
  systemInstruction: string;
  userPrompt: string;
  temperature: number;
  schemaName: string;
  jsonSchema: Record<string, unknown>;
  stageLabel: string;
}

type GroqChatResponse = {
  choices?: Array<{
    finish_reason?: string | null;
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
};

async function sendGroqChatRequest(
  req: GroqJsonRequest,
  useStrictSchema: boolean
): Promise<{ content: string; finishReason: string | null | undefined }> {
  const responseFormat = useStrictSchema
    ? {
        type: "json_schema",
        json_schema: {
          name: req.schemaName,
          strict: true,
          schema: req.jsonSchema,
        },
      }
    : { type: "json_object" };

  const systemContent = useStrictSchema
    ? req.systemInstruction
    : `${req.systemInstruction}\n\nReturn strictly valid JSON matching the requested structure.`;

  const res = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${req.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: req.model,
      temperature: req.temperature,
      ...(req.model.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
      messages: [
        { role: "system", content: systemContent },
        { role: "user", content: req.userPrompt },
      ],
      response_format: responseFormat,
    }),
  });

  const payload = (await res.json().catch(() => null)) as GroqChatResponse | null;
  if (!res.ok) {
    const apiMessage =
      payload?.error?.message || `Groq API request failed with status ${res.status}.`;
    const err = new Error(`Groq (${req.model}): ${apiMessage}`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }

  const choice = payload?.choices?.[0];
  return {
    content: choice?.message?.content ?? "",
    finishReason: choice?.finish_reason,
  };
}

export async function callGroqJson<T>(req: GroqJsonRequest): Promise<T> {
  let result: { content: string; finishReason: string | null | undefined };

  try {
    result = await sendGroqChatRequest(req, true);
  } catch (error) {
    const status = (error as { status?: number })?.status;
    const msg = error instanceof Error ? error.message.toLowerCase() : "";
    // If strict json_schema is rejected by a model/endpoint variant, retry with json_object.
    if (status === 400 && (msg.includes("json_schema") || msg.includes("response_format"))) {
      result = await sendGroqChatRequest(req, false);
    } else {
      throw error;
    }
  }

  if (result.finishReason === "length") {
    throw new Error(
      `${req.stageLabel} output from ${req.model} reached max length before JSON completed.`
    );
  }

  return parseModelJson<T>(result.content, req.stageLabel);
}
