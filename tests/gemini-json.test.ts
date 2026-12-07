import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_MODEL,
  getModelName,
  isRetryableModelError,
  parseModelJson,
} from "../lib/gemini-json.ts";

test("getModelName defaults exclusively to gemini-4-hydrogen", () => {
  const prevModel = process.env.GEMINI_MODEL;
  delete process.env.GEMINI_MODEL;

  try {
    assert.equal(getModelName(), DEFAULT_MODEL);
    assert.equal(getModelName(), "gemini-4-hydrogen");
  } finally {
    if (prevModel !== undefined) process.env.GEMINI_MODEL = prevModel;
  }
});

test("isRetryableModelError retries transient/JSON errors on the same model and fails fast on auth errors", () => {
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
