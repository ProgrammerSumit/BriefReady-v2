import assert from "node:assert/strict";
import { test } from "node:test";
import {
  callGroqJson,
  DEFAULT_GROQ_MODEL,
  DEFAULT_MODEL,
  getGroqModelName,
  getModelName,
  isRetryableModelError,
  parseModelJson,
} from "../lib/gemini-json.ts";

test("getModelName and getGroqModelName default to gemini-3.5-flash-lite and openai/gpt-oss-120b", () => {
  const prevModel = process.env.GEMINI_MODEL;
  const prevGroq = process.env.GROQ_MODEL;
  delete process.env.GEMINI_MODEL;
  delete process.env.GROQ_MODEL;

  try {
    assert.equal(getModelName(), DEFAULT_MODEL);
    assert.equal(getModelName(), "gemini-3.5-flash-lite");
    assert.equal(getGroqModelName(), DEFAULT_GROQ_MODEL);
    assert.equal(getGroqModelName(), "openai/gpt-oss-120b");
  } finally {
    if (prevModel !== undefined) process.env.GEMINI_MODEL = prevModel;
    if (prevGroq !== undefined) process.env.GROQ_MODEL = prevGroq;
  }
});

test("isRetryableModelError retries transient/JSON errors and fails fast on auth errors", () => {
  assert.equal(
    isRetryableModelError(new SyntaxError("Unterminated string in JSON")),
    true
  );
  assert.equal(
    isRetryableModelError(new Error("503 UNAVAILABLE high demand")),
    true
  );
  assert.equal(
    isRetryableModelError(new Error("400 API_KEY_INVALID: API key not valid")),
    false
  );
  assert.equal(isRetryableModelError(new Error("403 PERMISSION_DENIED")), false);
});

test("parseModelJson parses valid and fenced JSON and flags incomplete JSON clearly", () => {
  assert.deepEqual(
    parseModelJson<{ ok: boolean }>('```json\n{"ok": true}\n```', "Goldfish audit"),
    { ok: true }
  );

  assert.throws(
    () => parseModelJson('{"auditSummary": "unfinished', "Goldfish audit"),
    /Goldfish audit received incomplete or invalid JSON/
  );
});

test("callGroqJson sends openai/gpt-oss-120b request with strict json_schema and parses output", async () => {
  const prevFetch = globalThis.fetch;
  let capturedUrl = "";
  let capturedAuth = "";
  let capturedBody: Record<string, unknown> = {};

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    capturedAuth = headers.Authorization ?? "";
    capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<
      string,
      unknown
    >;

    return new Response(
      JSON.stringify({
        choices: [
          {
            finish_reason: "stop",
            message: { content: '{"auditSummary":"All good"}' },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    const result = await callGroqJson<{ auditSummary: string }>({
      apiKey: "test-groq-key",
      model: "openai/gpt-oss-120b",
      systemInstruction: "You are Goldfish.",
      userPrompt: "Analyze request",
      temperature: 0.2,
      schemaName: "goldfish_audit",
      jsonSchema: {
        type: "object",
        additionalProperties: false,
        properties: { auditSummary: { type: "string" } },
        required: ["auditSummary"],
      },
      stageLabel: "Goldfish audit",
    });

    assert.equal(
      capturedUrl,
      "https://api.groq.com/openai/v1/chat/completions"
    );
    assert.equal(capturedAuth, "Bearer test-groq-key");
    assert.equal(capturedBody.model, "openai/gpt-oss-120b");
    assert.deepEqual(result, { auditSummary: "All good" });
  } finally {
    globalThis.fetch = prevFetch;
  }
});
