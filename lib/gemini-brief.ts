import { GoogleGenAI, Type } from "@google/genai";
import { findExactSubstring } from "@/lib/brief-utils";
import {
  callGroqJson,
  getGroqModelName,
  getModelName,
  isRetryableModelError,
  parseModelJson,
} from "@/lib/gemini-json";
import type { AgentProgressUpdate } from "@/lib/progress-manager";
import type {
  BriefDocument,
  ClarificationRound,
  ElephantPreferences,
} from "@/types/brief";

export type BriefProgressCallback = (update: AgentProgressUpdate) => void;

interface GoldfishAudit {
  auditSummary: string;
  confirmedFacts: Array<{
    title: string;
    detail: string;
    quote: string;
  }>;
  unclearPhrases: Array<{
    phrase: string;
    quote: string;
    ambiguity: string;
    clarificationNeeded: string;
  }>;
  missingDecisions: Array<{
    topic: string;
    whyItMatters: string;
    suggestedOptions: string;
  }>;
}

const GOLDFISH_SYSTEM_PROMPT = `You are GOLDFISH, a zero-assumption requirements auditor inside BriefReady.

Your core principle: Like a goldfish with no prior assumptions, NEVER fill in blanks, NEVER guess what the client "probably meant," and NEVER treat vague wishes as confirmed requirements.

Rules:
1. CONFIRMED FACTS: Include ONLY requirements explicitly stated in the pasted request OR explicitly answered in the Client Clarification Rounds.
   - If sourced from the original request, "quote" MUST be an exact, character-for-character verbatim substring from the original request.
   - If sourced from a client answer, format "quote" as: [Clarification Round N]: "<exact answer excerpt>".
2. UNCLEAR WORDING: Flag subjective, vague, or open-to-interpretation phrasing from the original request (or from vague follow-up answers) that has NOT yet been resolved by a clarification answer. Quote the exact substring verbatim.
3. MISSING DECISIONS: Identify critical project decisions still left unresolved even after considering any clarification answers. Remove decisions that were clearly settled in the clarification answers.
4. Keep every quote verbatim. Do not invent facts or assume unstated details.`;

const ELEPHANT_SYSTEM_PROMPT = `You are ELEPHANT, the preference-keeping brief architect inside BriefReady.

Your core principle: Like an elephant that never forgets, you faithfully preserve:
1. Every exact verbatim quote and strict separation between confirmed vs. unclear vs. missing facts uncovered by Goldfish.
2. Every decision settled in previous Client Clarification Rounds.
3. All of the user's standing preferences, tone, role perspective, and custom rules provided in Elephant Memory.

Rules:
- Never upgrade an unresolved unclear phrase or missing decision into a confirmed requirement.
- When clarification answers resolve a requirement or decision, include it in "confirmedRequirements" and upgrade affected deliverables from "tbd" to "confirmed".
- Apply every custom rule in Elephant Memory and list which preferences/rules shaped this draft inside "appliedPreferences".
- For the Deliverables Checklist:
  - Mark deliverables grounded in explicit requirements or resolved clarifications as status "confirmed".
  - Mark deliverables that still depend on unresolved answers or conditional rules as status "tbd".
  - Group cleanly with short category names such as "Frontend", "Backend & Data", "Content & Assets", "QA & Handover", or "Discovery".
- For Questions for the Client:
  - Include ONLY questions that are STILL unanswered or newly raised by incomplete answers.
  - Do NOT re-ask questions already clearly answered in Clarification Rounds.
  - If everything material is now clear, return an empty array [] for "clientQuestions".
  - Write crisp, non-jargon, ready-to-send questions matching the user's requested briefTone, tied directly to remaining unclear wording or missing decisions ("linkedTo").
- Preserve exact verbatim substrings in "quote" and "sourceQuote" fields (or [Clarification Round N]: "..." for answered items).`;

function makeId(prefix: string, index: number): string {
  return `${prefix}-${index + 1}-${Math.random().toString(36).slice(2, 7)}`;
}

const GOLDFISH_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  properties: {
    auditSummary: { type: "string" },
    confirmedFacts: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          detail: { type: "string" },
          quote: { type: "string" },
        },
        required: ["title", "detail", "quote"],
      },
    },
    unclearPhrases: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          phrase: { type: "string" },
          quote: { type: "string" },
          ambiguity: { type: "string" },
          clarificationNeeded: { type: "string" },
        },
        required: ["phrase", "quote", "ambiguity", "clarificationNeeded"],
      },
    },
    missingDecisions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          topic: { type: "string" },
          whyItMatters: { type: "string" },
          suggestedOptions: { type: "string" },
        },
        required: ["topic", "whyItMatters", "suggestedOptions"],
      },
    },
  },
  required: [
    "auditSummary",
    "confirmedFacts",
    "unclearPhrases",
    "missingDecisions",
  ],
};

const ELEPHANT_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  properties: {
    projectTitle: { type: "string" },
    executiveSummary: { type: "string" },
    confirmedRequirements: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          detail: { type: "string" },
          quote: { type: "string" },
        },
        required: ["title", "detail", "quote"],
      },
    },
    unclearWording: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          phrase: { type: "string" },
          quote: { type: "string" },
          ambiguity: { type: "string" },
          clarificationNeeded: { type: "string" },
        },
        required: ["phrase", "quote", "ambiguity", "clarificationNeeded"],
      },
    },
    missingDecisions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          topic: { type: "string" },
          whyItMatters: { type: "string" },
          suggestedOptions: { type: "string" },
        },
        required: ["topic", "whyItMatters", "suggestedOptions"],
      },
    },
    deliverables: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          category: { type: "string" },
          status: { type: "string", enum: ["confirmed", "tbd"] },
          sourceQuote: { type: "string" },
        },
        required: ["title", "category", "status", "sourceQuote"],
      },
    },
    clientQuestions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          question: { type: "string" },
          priority: { type: "string", enum: ["high", "medium"] },
          linkedTo: { type: "string" },
          reason: { type: "string" },
        },
        required: ["question", "priority", "linkedTo", "reason"],
      },
    },
    appliedPreferences: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: [
    "projectTitle",
    "executiveSummary",
    "confirmedRequirements",
    "unclearWording",
    "missingDecisions",
    "deliverables",
    "clientQuestions",
    "appliedPreferences",
  ],
};

async function withProgressHeartbeat<T>(
  agentId: string,
  progressRef: { value: number },
  detail: string,
  onProgress: BriefProgressCallback | undefined,
  task: () => Promise<T>
): Promise<T> {
  // Keep the NDJSON stream active while awaiting non-streamed provider calls.
  const heartbeat = setInterval(() => {
    if (progressRef.value < 82) {
      progressRef.value = Math.min(82, progressRef.value + 6);
      onProgress?.({
        agentId,
        status: "running",
        progress: progressRef.value,
        detail,
      });
    }
  }, 1200);

  try {
    return await task();
  } finally {
    clearInterval(heartbeat);
  }
}

async function callGeminiJsonStage<T>(
  ai: GoogleGenAI,
  model: string,
  params: Omit<Parameters<GoogleGenAI["models"]["generateContent"]>[0], "model">,
  stageLabel: string,
  agentId: string,
  workingDetail: string,
  progressRef: { value: number },
  onProgress?: BriefProgressCallback
): Promise<T> {
  const response = await withProgressHeartbeat(
    agentId,
    progressRef,
    workingDetail,
    onProgress,
    () => ai.models.generateContent({ ...params, model })
  );

  const raw = response.text ?? "";
  const finishReason = response.candidates?.[0]?.finishReason;

  if (!raw.trim()) {
    throw new Error(`${stageLabel} returned an empty response from ${model}.`);
  }

  if (finishReason === "MAX_TOKENS") {
    throw new Error(
      `${stageLabel} output from ${model} reached MAX_TOKENS before JSON completed.`
    );
  }

  progressRef.value = Math.max(progressRef.value, 88);
  onProgress?.({
    agentId,
    status: "running",
    progress: progressRef.value,
    detail: "Parsing structured output…",
  });

  return parseModelJson<T>(raw, stageLabel);
}

async function generateStructuredStage<T>(opts: {
  ai: GoogleGenAI | null;
  geminiModel: string;
  groqApiKey: string;
  groqModel: string;
  preferGroq: boolean;
  geminiParams: Omit<
    Parameters<GoogleGenAI["models"]["generateContent"]>[0],
    "model"
  >;
  groqParams: {
    systemInstruction: string;
    userPrompt: string;
    temperature: number;
    schemaName: string;
    jsonSchema: Record<string, unknown>;
  };
  stageLabel: string;
  agentId: string;
  workingDetail: string;
  onProgress?: BriefProgressCallback;
}): Promise<{ data: T; modelUsed: string; usedGroq: boolean }> {
  const {
    ai,
    geminiModel,
    groqApiKey,
    groqModel,
    preferGroq,
    geminiParams,
    groqParams,
    stageLabel,
    agentId,
    workingDetail,
    onProgress,
  } = opts;
  const progressRef = { value: 25 };

  if (ai && !preferGroq) {
    const geminiMaxAttempts = groqApiKey ? 1 : 2;
    let geminiError: unknown;

    for (let attempt = 1; attempt <= geminiMaxAttempts; attempt++) {
      try {
        onProgress?.({
          agentId,
          status: "running",
          progress: progressRef.value,
          detail:
            attempt === 1
              ? `Connecting to ${geminiModel}…`
              : `Retrying ${geminiModel}…`,
        });

        const data = await callGeminiJsonStage<T>(
          ai,
          geminiModel,
          geminiParams,
          stageLabel,
          agentId,
          workingDetail,
          progressRef,
          onProgress
        );
        return { data, modelUsed: geminiModel, usedGroq: false };
      } catch (error) {
        geminiError = error;
        if (groqApiKey) break;
        if (!isRetryableModelError(error) || attempt === geminiMaxAttempts) {
          throw error;
        }
        onProgress?.({
          agentId,
          status: "running",
          progress: progressRef.value,
          detail: `${geminiModel} encountered a temporary error — retrying…`,
        });
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }

    if (!groqApiKey) {
      throw geminiError instanceof Error
        ? geminiError
        : new Error(`${stageLabel} failed.`);
    }

    onProgress?.({
      agentId,
      status: "running",
      progress: progressRef.value,
      detail: `${geminiModel} unavailable — switching to Groq (${groqModel})…`,
    });
  }

  // Primary Groq path (when only GROQ_API_KEY is set) or fallback after Gemini failed.
  const groqMaxAttempts = 2;
  let groqError: unknown;

  for (let attempt = 1; attempt <= groqMaxAttempts; attempt++) {
    try {
      onProgress?.({
        agentId,
        status: "running",
        progress: progressRef.value,
        detail:
          attempt === 1
            ? `Connecting to Groq (${groqModel})…`
            : `Retrying Groq (${groqModel})…`,
      });

      const data = await withProgressHeartbeat(
        agentId,
        progressRef,
        workingDetail,
        onProgress,
        () =>
          callGroqJson<T>({
            apiKey: groqApiKey,
            model: groqModel,
            ...groqParams,
            stageLabel,
          })
      );

      progressRef.value = Math.max(progressRef.value, 88);
      onProgress?.({
        agentId,
        status: "running",
        progress: progressRef.value,
        detail: "Parsing structured output…",
      });

      return {
        data,
        modelUsed: ai
          ? `${groqModel} (Groq fallback from ${geminiModel})`
          : groqModel,
        usedGroq: true,
      };
    } catch (error) {
      groqError = error;
      if (!isRetryableModelError(error) || attempt === groqMaxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  throw groqError instanceof Error
    ? groqError
    : new Error(`${stageLabel} failed.`);
}

function formatClarificationRounds(rounds: ClarificationRound[]): string {
  if (rounds.length === 0) return "(None yet — initial draft)";
  return rounds
    .map((r) => {
      const qaLines = r.items
        .map(
          (item, idx) =>
            `  ${idx + 1}. Q: ${item.question}\n     A: ${item.answer}`
        )
        .join("\n");
      return `Round ${r.round}:\n${qaLines}`;
    })
    .join("\n\n");
}

function resolveQuote(requestText: string, candidateQuote: string): string {
  const trimmed = candidateQuote.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("[Clarification")) {
    return trimmed;
  }
  return findExactSubstring(requestText, trimmed);
}

export async function generateBriefWithAgents(
  rawRequest: string,
  preferences: ElephantPreferences,
  clarificationRounds: ClarificationRound[] = [],
  onProgress?: BriefProgressCallback
): Promise<BriefDocument> {
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const groqApiKey = process.env.GROQ_API_KEY?.trim() || "";
  if (!geminiApiKey && !groqApiKey) {
    throw new Error(
      "No AI API key configured. Add GEMINI_API_KEY and/or GROQ_API_KEY to .env.local (or Vercel Environment Variables) and restart."
    );
  }

  const requestText = rawRequest.trim();
  if (!requestText) {
    throw new Error("Please paste a project request before generating a brief.");
  }

  const ai = geminiApiKey ? new GoogleGenAI({ apiKey: geminiApiKey }) : null;
  const geminiModel = getModelName();
  const groqModel = getGroqModelName();
  let preferGroq = !ai;
  const formattedRounds = formatClarificationRounds(clarificationRounds);
  const currentRound = clarificationRounds.length + 1;

  // Pass 1: Goldfish — zero-assumption audit
  onProgress?.({
    agentId: "goldfish",
    status: "running",
    progress: 10,
    detail: "Preparing request & clarification history…",
  });
  onProgress?.({
    agentId: "elephant",
    status: "waiting",
    progress: 0,
    detail: "Waiting for Goldfish Audit",
  });

  const goldfishPrompt = [
    `Analyze this pasted project request (and any answered clarification rounds) with zero assumptions.`,
    "",
    `STRICTNESS LEVEL: ${preferences.strictness}`,
    `CURRENT BRIEF ROUND: ${currentRound}`,
    "",
    "ORIGINAL PROJECT REQUEST:",
    `"""\n${requestText}\n"""`,
    "",
    "CLIENT CLARIFICATION ROUNDS (ALREADY ANSWERED):",
    formattedRounds,
  ].join("\n");

  let goldfishAudit: GoldfishAudit;
  let goldfishModel: string;

  try {
    const goldfishResult = await generateStructuredStage<GoldfishAudit>({
      ai,
      geminiModel,
      groqApiKey,
      groqModel,
      preferGroq,
      geminiParams: {
        contents: goldfishPrompt,
        config: {
          systemInstruction: GOLDFISH_SYSTEM_PROMPT,
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              auditSummary: { type: Type.STRING },
              confirmedFacts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING },
                    quote: { type: Type.STRING },
                  },
                  required: ["title", "detail", "quote"],
                },
              },
              unclearPhrases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phrase: { type: Type.STRING },
                    quote: { type: Type.STRING },
                    ambiguity: { type: Type.STRING },
                    clarificationNeeded: { type: Type.STRING },
                  },
                  required: [
                    "phrase",
                    "quote",
                    "ambiguity",
                    "clarificationNeeded",
                  ],
                },
              },
              missingDecisions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                    suggestedOptions: { type: Type.STRING },
                  },
                  required: ["topic", "whyItMatters", "suggestedOptions"],
                },
              },
            },
            required: [
              "auditSummary",
              "confirmedFacts",
              "unclearPhrases",
              "missingDecisions",
            ],
          },
        },
      },
      groqParams: {
        systemInstruction: GOLDFISH_SYSTEM_PROMPT,
        userPrompt: goldfishPrompt,
        temperature: 0.2,
        schemaName: "goldfish_audit",
        jsonSchema: GOLDFISH_JSON_SCHEMA,
      },
      stageLabel: "Goldfish audit",
      agentId: "goldfish",
      workingDetail: "Auditing facts, ambiguities & missing decisions…",
      onProgress,
    });

    goldfishAudit = goldfishResult.data;
    goldfishModel = goldfishResult.modelUsed;
    if (goldfishResult.usedGroq) {
      preferGroq = true;
    }

    onProgress?.({
      agentId: "goldfish",
      status: "running",
      progress: 95,
      detail: "Validating audit findings…",
    });
    onProgress?.({
      agentId: "goldfish",
      status: "completed",
      progress: 100,
      detail: "Audit complete",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Goldfish audit failed.";
    onProgress?.({
      agentId: "goldfish",
      status: "failed",
      errorMessage: message,
      detail: message,
    });
    throw error;
  }

  // Pass 2: Elephant — synthesize brief with user's standing preferences + clarification history
  onProgress?.({
    agentId: "elephant",
    status: "running",
    progress: 10,
    detail: "Loading Context Vault rules & Goldfish audit…",
  });

  const elephantPrompt = [
    "Build the updated BriefReady draft brief using the original request, answered clarification rounds, Goldfish's audit, and the user's Elephant Memory preferences.",
    "",
    "ELEPHANT MEMORY (USER PREFERENCES):",
    `- Perspective / Role: ${preferences.roleStyle}`,
    `- Strictness: ${preferences.strictness}`,
    `- Tone for Client Questions & Summary: ${preferences.briefTone}`,
    `- Standing Custom Rules:\n${
      preferences.customRules.length > 0
        ? preferences.customRules.map((r, i) => `  ${i + 1}. ${r}`).join("\n")
        : "  (None)"
    }`,
    "",
    "ORIGINAL PROJECT REQUEST:",
    `"""\n${requestText}\n"""`,
    "",
    "CLIENT CLARIFICATION ROUNDS (ALREADY ANSWERED):",
    formattedRounds,
    "",
    "GOLDFISH AUDIT OUTPUT (JSON):",
    JSON.stringify(goldfishAudit, null, 2),
  ].join("\n");

  type ElephantParsed = {
    projectTitle: string;
    executiveSummary: string;
    confirmedRequirements: Array<{
      title: string;
      detail: string;
      quote: string;
    }>;
    unclearWording: Array<{
      phrase: string;
      quote: string;
      ambiguity: string;
      clarificationNeeded: string;
    }>;
    missingDecisions: Array<{
      topic: string;
      whyItMatters: string;
      suggestedOptions: string;
    }>;
    deliverables: Array<{
      title: string;
      category: string;
      status: "confirmed" | "tbd";
      sourceQuote?: string;
    }>;
    clientQuestions: Array<{
      question: string;
      priority: "high" | "medium";
      linkedTo: string;
      reason: string;
    }>;
    appliedPreferences: string[];
  };

  let parsed: ElephantParsed;
  let elephantModel: string;

  try {
    const elephantResult = await generateStructuredStage<ElephantParsed>({
      ai,
      geminiModel,
      groqApiKey,
      groqModel,
      preferGroq,
      geminiParams: {
        contents: elephantPrompt,
        config: {
          systemInstruction: ELEPHANT_SYSTEM_PROMPT,
          temperature: 0.25,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              projectTitle: { type: Type.STRING },
              executiveSummary: { type: Type.STRING },
              confirmedRequirements: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING },
                    quote: { type: Type.STRING },
                  },
                  required: ["title", "detail", "quote"],
                },
              },
              unclearWording: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phrase: { type: Type.STRING },
                    quote: { type: Type.STRING },
                    ambiguity: { type: Type.STRING },
                    clarificationNeeded: { type: Type.STRING },
                  },
                  required: [
                    "phrase",
                    "quote",
                    "ambiguity",
                    "clarificationNeeded",
                  ],
                },
              },
              missingDecisions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                    suggestedOptions: { type: Type.STRING },
                  },
                  required: ["topic", "whyItMatters", "suggestedOptions"],
                },
              },
              deliverables: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    category: { type: Type.STRING },
                    status: { type: Type.STRING, enum: ["confirmed", "tbd"] },
                    sourceQuote: { type: Type.STRING },
                  },
                  required: ["title", "category", "status"],
                },
              },
              clientQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    priority: { type: Type.STRING, enum: ["high", "medium"] },
                    linkedTo: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: ["question", "priority", "linkedTo", "reason"],
                },
              },
              appliedPreferences: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              "projectTitle",
              "executiveSummary",
              "confirmedRequirements",
              "unclearWording",
              "missingDecisions",
              "deliverables",
              "clientQuestions",
              "appliedPreferences",
            ],
          },
        },
      },
      groqParams: {
        systemInstruction: ELEPHANT_SYSTEM_PROMPT,
        userPrompt: elephantPrompt,
        temperature: 0.25,
        schemaName: "elephant_brief",
        jsonSchema: ELEPHANT_JSON_SCHEMA,
      },
      stageLabel: "Elephant synthesizer",
      agentId: "elephant",
      workingDetail: "Synthesizing brief, deliverables & client questions…",
      onProgress,
    });

    parsed = elephantResult.data;
    elephantModel = elephantResult.modelUsed;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Elephant synthesizer failed.";
    onProgress?.({
      agentId: "elephant",
      status: "failed",
      errorMessage: message,
      detail: message,
    });
    throw error;
  }

  onProgress?.({
    agentId: "elephant",
    status: "running",
    progress: 94,
    detail: "Verifying verbatim source quotes & deliverables…",
  });

  const document: BriefDocument = {
    projectTitle: parsed.projectTitle || "Untitled Project Brief",
    executiveSummary: parsed.executiveSummary || "",
    originalRequest: requestText,
    confirmedRequirements: (parsed.confirmedRequirements || []).map((item, idx) => ({
      id: makeId("req", idx),
      title: item.title,
      detail: item.detail,
      quote: resolveQuote(requestText, item.quote),
    })),
    unclearWording: (parsed.unclearWording || []).map((item, idx) => ({
      id: makeId("unclear", idx),
      phrase: item.phrase,
      quote: resolveQuote(requestText, item.quote || item.phrase),
      ambiguity: item.ambiguity,
      clarificationNeeded: item.clarificationNeeded,
    })),
    missingDecisions: (parsed.missingDecisions || []).map((item, idx) => ({
      id: makeId("missing", idx),
      topic: item.topic,
      whyItMatters: item.whyItMatters,
      suggestedOptions: item.suggestedOptions,
    })),
    deliverables: (parsed.deliverables || []).map((item, idx) => ({
      id: makeId("deliv", idx),
      title: item.title,
      category: item.category || "General",
      status: item.status === "tbd" ? "tbd" : "confirmed",
      completed: false,
      sourceQuote: item.sourceQuote
        ? resolveQuote(requestText, item.sourceQuote)
        : undefined,
    })),
    clientQuestions: (parsed.clientQuestions || []).map((item, idx) => ({
      id: makeId("q", idx),
      question: item.question,
      priority: item.priority === "high" ? "high" : "medium",
      linkedTo: item.linkedTo,
      reason: item.reason,
      answer: "",
    })),
    clarificationRounds,
    agentNotes: {
      goldfishAuditSummary: goldfishAudit.auditSummary || "",
      elephantAppliedPreferences: parsed.appliedPreferences || [],
      modelUsed:
        goldfishModel === elephantModel
          ? elephantModel
          : `${goldfishModel} / ${elephantModel}`,
      generatedAt: new Date().toISOString(),
      round: currentRound,
    },
  };

  onProgress?.({
    agentId: "elephant",
    status: "completed",
    progress: 100,
    detail: "Brief & checklist ready",
  });

  return document;
}
