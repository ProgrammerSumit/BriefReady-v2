"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  FileText,
  Loader2,
  Quote,
  RotateCcw,
  Wand2,
} from "lucide-react";
import { SAMPLE_REQUESTS } from "@/lib/samples";

interface OriginalRequestPanelProps {
  requestText: string;
  onChangeRequest: (value: string) => void;
  quotedOriginal: string | null;
  activeQuote: string | null;
  onClearActiveQuote: () => void;
  viewMode: "edit" | "quoted";
  onChangeViewMode: (mode: "edit" | "quoted") => void;
  isGenerating: boolean;
  generationStage: "idle" | "goldfish" | "elephant";
  onGenerate: () => void;
  onClearAll: () => void;
}

export function OriginalRequestPanel({
  requestText,
  onChangeRequest,
  quotedOriginal,
  activeQuote,
  onClearActiveQuote,
  viewMode,
  onChangeViewMode,
  isGenerating,
  generationStage,
  onGenerate,
  onClearAll,
}: OriginalRequestPanelProps) {
  const highlightRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (activeQuote && viewMode === "quoted" && highlightRef.current) {
      highlightRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeQuote, viewMode]);

  const highlightedParts = useMemo(() => {
    const source = quotedOriginal ?? requestText;
    if (!activeQuote || !activeQuote.trim()) {
      return [{ text: source, match: false }];
    }

    const needle = activeQuote.trim();
    const idx = source.toLowerCase().indexOf(needle.toLowerCase());
    if (idx === -1) {
      return [{ text: source, match: false }];
    }

    const before = source.slice(0, idx);
    const matched = source.slice(idx, idx + needle.length);
    const after = source.slice(idx + needle.length);

    return [
      ...(before ? [{ text: before, match: false }] : []),
      { text: matched, match: true },
      ...(after ? [{ text: after, match: false }] : []),
    ];
  }, [quotedOriginal, requestText, activeQuote]);

  return (
    <section
      aria-label="Original project request"
      className="flex flex-col rounded-xl border border-[#2A2A30] bg-[#18181C]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#24242A] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#8E8E96]" strokeWidth={1.75} />
          <h2 className="text-sm font-medium tracking-tight text-[#F4F4F4]">
            Project Request
          </h2>
          <span className="tabular-nums text-xs text-[#8E8E96]">
            {requestText.trim().length.toLocaleString()} chars
          </span>
        </div>

        <div className="flex items-center gap-2">
          {quotedOriginal !== null && (
            <div
              role="tablist"
              aria-label="Request view mode"
              className="inline-flex rounded-lg border border-[#2A2A30] bg-[#111113] p-0.5 text-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "edit"}
                onClick={() => onChangeViewMode("edit")}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  viewMode === "edit"
                    ? "bg-[#262629] text-[#F4F4F4]"
                    : "text-[#8E8E96] hover:text-[#F4F4F4]"
                }`}
              >
                Edit Request
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "quoted"}
                onClick={() => onChangeViewMode("quoted")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
                  viewMode === "quoted"
                    ? "bg-[#262629] text-[#F4F4F4]"
                    : "text-[#8E8E96] hover:text-[#F4F4F4]"
                }`}
              >
                <Quote className="h-3 w-3" strokeWidth={1.75} />
                Quoted Source
              </button>
            </div>
          )}

          {requestText.trim().length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              disabled={isGenerating}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#8E8E96] transition-colors hover:bg-[#262629] hover:text-[#F4F4F4] disabled:opacity-40"
              title="Clear request"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Sample request quick-loaders */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#24242A] bg-[#0B0C0C] px-5 py-2.5">
        <span className="mr-1 text-xs font-medium text-[#8E8E96]">
          Try sample:
        </span>
        {SAMPLE_REQUESTS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            disabled={isGenerating}
            onClick={() => {
              onChangeRequest(sample.text);
              onChangeViewMode("edit");
            }}
            className="rounded-md border border-[#2A2A30] bg-[#1D1D20] px-2.5 py-1 text-xs font-medium text-[#C8C8CC] transition-colors hover:border-[#4A4A50] hover:text-[#F4F4F4] disabled:opacity-50"
            title={sample.context}
          >
            {sample.label}
          </button>
        ))}
      </div>

      {/* Main body: textarea OR highlighted quoted original */}
      <div className="flex-1 p-5">
        {viewMode === "edit" ? (
          <textarea
            value={requestText}
            onChange={(e) => onChangeRequest(e.target.value)}
            placeholder="Paste a client email, Slack thread, WhatsApp message, or messy project request here..."
            rows={13}
            aria-label="Paste project request"
            className="w-full resize-y rounded-lg border border-[#2A2A30] bg-[#111113] p-4 text-sm leading-relaxed text-[#F4F4F4] placeholder:text-[#6E6E74] focus:border-[#FA3A5C]/55 focus:outline-none"
          />
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-[#9E9EA6]">
                Exact verbatim text analyzed for this draft brief. Click any
                quote in the brief to highlight it here.
              </p>
              {activeQuote && (
                <button
                  type="button"
                  onClick={onClearActiveQuote}
                  className="shrink-0 text-xs font-medium text-[#FA3A5C] underline underline-offset-4 hover:text-[#F4F4F4]"
                >
                  Clear highlight
                </button>
              )}
            </div>
            <blockquote className="max-h-[380px] overflow-y-auto rounded-lg border border-[#2A2A30] bg-[#111113] p-4 font-mono text-[13px] leading-relaxed text-[#C8C8CC] whitespace-pre-wrap">
              {highlightedParts.map((part, index) =>
                part.match ? (
                  <span
                    key={index}
                    ref={highlightRef}
                    className="rounded bg-[#221418] px-1 py-0.5 text-[#FF889D] ring-1 ring-[#6D2333]"
                  >
                    {part.text}
                  </span>
                ) : (
                  <span key={index}>{part.text}</span>
                )
              )}
            </blockquote>
          </div>
        )}
      </div>

      {/* Generate bar */}
      <div className="flex flex-col gap-3 rounded-b-xl border-t border-[#24242A] bg-[#0B0C0C] px-5 py-4">
        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating || !requestText.trim()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FA3A5C] px-4 py-2.5 text-sm font-semibold text-[#F4F4F4] transition-colors hover:bg-[#FF5270] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FA3A5C] disabled:cursor-not-allowed disabled:bg-[#24242A] disabled:text-[#78787E]"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              <span>
                {generationStage === "elephant"
                  ? "Elephant structuring brief with your preferences..."
                  : "Goldfish auditing unclear wording & missing decisions..."}
              </span>
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4" strokeWidth={1.75} />
              <span>
                {quotedOriginal ? "Regenerate Draft Brief" : "Generate Draft Brief"}
              </span>
            </>
          )}
        </button>

        <div className="flex items-center justify-between text-[11px] text-[#8E8E96]">
          <span>
            <strong className="font-medium text-[#B4C5B5]">Goldfish</strong>{" "}
            finds gaps with zero assumptions
          </span>
          <span>
            <strong className="font-medium text-[#FA3A5C]">Elephant</strong>{" "}
            remembers your brief rules
          </span>
        </div>
      </div>
    </section>
  );
}
