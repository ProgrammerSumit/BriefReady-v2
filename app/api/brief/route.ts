import { NextRequest, NextResponse } from "next/server";
import { generateBriefWithAgents } from "@/lib/gemini-brief";
import type { AgentProgressUpdate } from "@/lib/progress-manager";
import { DEFAULT_ELEPHANT_PREFERENCES } from "@/lib/samples";
import type {
  BriefDocument,
  ClarificationRound,
  ElephantPreferences,
} from "@/types/brief";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export type BriefStreamEvent =
  | { type: "progress"; update: AgentProgressUpdate }
  | { type: "complete"; brief: BriefDocument }
  | { type: "error"; error: string };

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      requestText?: string;
      preferences?: Partial<ElephantPreferences>;
      clarificationRounds?: ClarificationRound[];
    };

    const requestText = body.requestText?.trim() || "";
    if (!requestText) {
      return NextResponse.json(
        { error: "Paste a project request before generating a brief." },
        { status: 400 }
      );
    }

    if (requestText.length > 20000) {
      return NextResponse.json(
        { error: "Project request is too long (max 20,000 characters)." },
        { status: 400 }
      );
    }

    const preferences: ElephantPreferences = {
      roleStyle:
        body.preferences?.roleStyle ?? DEFAULT_ELEPHANT_PREFERENCES.roleStyle,
      strictness:
        body.preferences?.strictness ?? DEFAULT_ELEPHANT_PREFERENCES.strictness,
      briefTone:
        body.preferences?.briefTone ?? DEFAULT_ELEPHANT_PREFERENCES.briefTone,
      customRules: Array.isArray(body.preferences?.customRules)
        ? body.preferences.customRules
            .map((r) => String(r).trim())
            .filter(Boolean)
        : DEFAULT_ELEPHANT_PREFERENCES.customRules,
    };

    const clarificationRounds: ClarificationRound[] = Array.isArray(
      body.clarificationRounds
    )
      ? body.clarificationRounds
          .map((round, index) => ({
            round:
              typeof round?.round === "number" ? round.round : index + 1,
            answeredAt:
              typeof round?.answeredAt === "string"
                ? round.answeredAt
                : new Date().toISOString(),
            items: Array.isArray(round?.items)
              ? round.items
                  .map((item) => ({
                    question: String(item?.question ?? "").trim(),
                    answer: String(item?.answer ?? "").trim(),
                    linkedTo: item?.linkedTo
                      ? String(item.linkedTo).trim()
                      : undefined,
                  }))
                  .filter((item) => item.question && item.answer)
              : [],
          }))
          .filter((r) => r.items.length > 0)
      : [];

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: BriefStreamEvent) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        };

        try {
          const brief = await generateBriefWithAgents(
            requestText,
            preferences,
            clarificationRounds,
            (update) => send({ type: "progress", update })
          );
          send({ type: "complete", brief });
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : "Failed to generate brief.";
          send({ type: "error", error: message });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate brief.";
    const status =
      message.includes("GEMINI_API_KEY") || message.includes("GROQ_API_KEY")
        ? 503
        : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
