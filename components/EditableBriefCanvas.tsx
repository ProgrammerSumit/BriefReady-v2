"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type TextareaHTMLAttributes,
} from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  History,
  ListChecks,
  Loader2,
  MessageSquareMore,
  Plus,
  Quote,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import type {
  BriefDocument,
  ClientQuestion,
  ConfirmedRequirement,
  DeliverableItem,
  MissingDecision,
  UnclearWording,
} from "@/types/brief";

interface EditableBriefCanvasProps {
  brief: BriefDocument;
  onChangeBrief: (next: BriefDocument) => void;
  onCopyQuestions: () => void;
  questionsCopied: boolean;
  onSubmitAnswers: () => void;
  isGenerating: boolean;
}

function makeClientId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function AutoTextarea({
  value,
  rows = 2,
  className = "",
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      rows={rows}
      className={`overflow-hidden ${className}`}
      {...rest}
    />
  );
}

export function EditableBriefCanvas({
  brief,
  onChangeBrief,
  onCopyQuestions,
  questionsCopied,
  onSubmitAnswers,
  isGenerating,
}: EditableBriefCanvasProps) {
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [showClarifications, setShowClarifications] = useState(false);
  const highlightRef = useRef<HTMLSpanElement | null>(null);
  const quoteSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!activeQuote) return;
    if (highlightRef.current) {
      highlightRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    } else if (quoteSectionRef.current) {
      quoteSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeQuote]);

  const highlightedParts = useMemo(() => {
    const source = brief.originalRequest;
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
  }, [brief.originalRequest, activeQuote]);

  const completedDeliverables = brief.deliverables.filter(
    (d) => d.completed
  ).length;
  const totalQuestions = brief.clientQuestions.length;
  const answeredQuestionsCount = brief.clientQuestions.filter(
    (q) => (q.answer || "").trim().length > 0
  ).length;
  const allQuestionsAnswered =
    totalQuestions > 0 && answeredQuestionsCount === totalQuestions;
  const roundNumber = brief.agentNotes.round || 1;
  const clarificationRounds = brief.clarificationRounds || [];

  function updateConfirmed(
    id: string,
    patch: Partial<ConfirmedRequirement>
  ) {
    onChangeBrief({
      ...brief,
      confirmedRequirements: brief.confirmedRequirements.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function updateUnclear(id: string, patch: Partial<UnclearWording>) {
    onChangeBrief({
      ...brief,
      unclearWording: brief.unclearWording.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function updateMissing(id: string, patch: Partial<MissingDecision>) {
    onChangeBrief({
      ...brief,
      missingDecisions: brief.missingDecisions.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function updateDeliverable(id: string, patch: Partial<DeliverableItem>) {
    onChangeBrief({
      ...brief,
      deliverables: brief.deliverables.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function updateQuestion(id: string, patch: Partial<ClientQuestion>) {
    onChangeBrief({
      ...brief,
      clientQuestions: brief.clientQuestions.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <article
      aria-label="Editable draft brief"
      className="animate-page-arrive mx-auto max-w-[840px] space-y-10 px-4 pb-24 pt-8 sm:px-6"
    >
      {/* 1. Brief Header & Quick Navigation */}
      <header className="space-y-4 border-b border-[#24242A] pb-8">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8E8E96]">
          <span className="tabular-nums rounded-full border border-[#2A2A30] bg-[#18181C] px-2.5 py-0.5 font-medium text-[#D8D8DC]">
            {roundNumber === 1
              ? "Initial Draft (Round 1)"
              : `Refined Brief (Round ${roundNumber})`}
          </span>
          <span className="tabular-nums font-mono text-[11px] text-[#8E8E96]">
            Model: {brief.agentNotes.modelUsed}
          </span>
        </div>

        <AutoTextarea
          value={brief.projectTitle}
          onChange={(e) =>
            onChangeBrief({ ...brief, projectTitle: e.target.value })
          }
          rows={1}
          aria-label="Project title"
          className="w-full resize-none rounded-lg border border-transparent bg-transparent px-1 py-1 font-sans text-2xl font-medium leading-snug tracking-[-0.02em] text-[#F4F4F4] transition-colors hover:border-[#2A2A30] focus:border-[#FA3A5C]/55 focus:bg-[#18181C] focus:outline-none sm:text-3xl"
        />

        <AutoTextarea
          value={brief.executiveSummary}
          onChange={(e) =>
            onChangeBrief({ ...brief, executiveSummary: e.target.value })
          }
          rows={11}
          aria-label="Executive summary"
          placeholder="Brief summary..."
          className="min-h-[260px] w-full resize-y rounded-xl border border-[#2A2A30] bg-[#18181C] px-4 py-3.5 text-[14px] leading-relaxed text-[#E4E4E7] placeholder:text-[#6E6E74] transition-colors hover:border-[#46464C] focus:border-[#FA3A5C]/55 focus:outline-none"
        />

        {/* Section jump links */}
        <nav
          aria-label="Brief sections"
          className="flex flex-wrap gap-1.5 pt-2"
        >
          {[
            { id: "sec-quote", label: "Original Quote" },
            { id: "sec-trace", label: "Agent Trace" },
            {
              id: "sec-confirmed",
              label: `Confirmed (${brief.confirmedRequirements.length})`,
            },
            {
              id: "sec-unclear",
              label: `Unclear (${brief.unclearWording.length})`,
            },
            {
              id: "sec-missing",
              label: `Missing (${brief.missingDecisions.length})`,
            },
            {
              id: "sec-deliverables",
              label: `Deliverables (${completedDeliverables}/${brief.deliverables.length})`,
            },
            {
              id: "sec-questions",
              label: `Questions (${brief.clientQuestions.length})`,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="tabular-nums rounded-full border border-[#2A2A30] bg-[#18181C] px-3 py-1 text-xs font-medium text-[#C8C8CC] transition-colors hover:border-[#FA3A5C]/55 hover:text-[#D98282]"
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* 2. Agent Trace (Goldfish + Elephant) */}
      <section
        id="sec-trace"
        aria-label="Agent trace"
        className="scroll-mt-24 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-medium text-[#9E9EA6]">
            Agent Trace
          </h2>
        </div>

        <div className="grid gap-4 rounded-xl border border-[#2A2A30] bg-[#18181C] p-5 sm:grid-cols-2 sm:gap-6">
          <div>
            <p className="text-xs font-medium text-[#78B99A]">
              Goldfish Audit Summary
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#C8C8CC]">
              {brief.agentNotes.goldfishAuditSummary ||
                "Audited original text strictly for explicit facts vs. gaps."}
            </p>
          </div>
          <div className="border-t border-[#24242A] pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <p className="text-xs font-medium text-[#FA3A5C]">
              Elephant Preferences Applied (
              {brief.agentNotes.elephantAppliedPreferences.length})
            </p>
            {brief.agentNotes.elephantAppliedPreferences.length > 0 ? (
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-[#C8C8CC]">
                {brief.agentNotes.elephantAppliedPreferences.map((pref, i) => (
                  <li key={i}>{pref}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-[13px] text-[#8E8E96]">
                Standard brief defaults applied.
              </p>
            )}
          </div>
        </div>

        {clarificationRounds.length > 0 && (
          <div className="rounded-xl border border-[#6D2333] bg-[#221418]/65">
            <button
              type="button"
              onClick={() => setShowClarifications((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-[#D98282]"
            >
              <span className="inline-flex items-center gap-1.5">
                <History className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="tabular-nums">
                  Answered Clarifications ({clarificationRounds.length}{" "}
                  {clarificationRounds.length === 1 ? "round" : "rounds"}{" "}
                  folded into brief)
                </span>
              </span>
              {showClarifications ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showClarifications && (
              <div className="space-y-3 border-t border-[#6D2333]/60 px-4 py-3.5 text-xs">
                {clarificationRounds.map((round) => (
                  <div key={round.round} className="space-y-1.5">
                    <p className="font-medium text-[#FA3A5C]">
                      Round {round.round}
                    </p>
                    <ul className="space-y-2">
                      {round.items.map((qa, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-[#2A2A30] bg-[#0B0C0C] px-3.5 py-2.5"
                        >
                          <p className="font-medium text-[#F4F4F4]">
                            Q: {qa.question}
                          </p>
                          <p className="mt-1 text-[#D98282]">A: {qa.answer}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. Original Request (Quoted) */}
      <section
        id="sec-quote"
        ref={quoteSectionRef}
        aria-label="Original request quoted"
        className="scroll-mt-24 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Quote className="h-4 w-4 text-[#8E8E96]" strokeWidth={1.75} />
            <h2 className="text-[15px] font-medium text-[#F4F4F4]">
              Original Request (Quoted)
            </h2>
          </div>
          {activeQuote && (
            <button
              type="button"
              onClick={() => setActiveQuote(null)}
              className="text-xs font-medium text-[#FA3A5C] underline underline-offset-4 hover:text-[#F4F4F4]"
            >
              Clear highlight
            </button>
          )}
        </div>

        <blockquote className="rounded-xl border border-[#2A2A30] bg-[#18181C] p-5 font-mono text-[13px] leading-relaxed text-[#C8C8CC] whitespace-pre-wrap">
          {highlightedParts.map((part, index) =>
            part.match ? (
              <span
                key={index}
                ref={highlightRef}
                className="rounded bg-[#221418] px-1 py-0.5 text-[#D98282] ring-1 ring-[#6D2333]"
              >
                {part.text}
              </span>
            ) : (
              <span key={index}>{part.text}</span>
            )
          )}
        </blockquote>
      </section>

      {/* 4. Confirmed Requirements */}
      <section
        id="sec-confirmed"
        aria-label="Confirmed requirements"
        className="scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-4 w-4 text-[#78B99A]"
              strokeWidth={1.75}
            />
            <h2 className="text-[15px] font-medium text-[#F4F4F4]">
              Confirmed Requirements
            </h2>
            <span className="tabular-nums rounded-full border border-[#78B99A]/40 bg-[#18181C] px-2.5 py-0.5 text-xs font-medium text-[#78B99A]">
              {brief.confirmedRequirements.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeBrief({
                ...brief,
                confirmedRequirements: [
                  ...brief.confirmedRequirements,
                  {
                    id: makeClientId("req"),
                    title: "New confirmed requirement",
                    detail: "Describe what was explicitly confirmed.",
                    quote: "",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#2A2A30] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-[#D8D8DC] transition-colors hover:border-[#4A4A50] hover:text-[#F4F4F4]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Add item
          </button>
        </div>

        <div className="space-y-3">
          {brief.confirmedRequirements.length === 0 && (
            <p className="rounded-xl border border-dashed border-[#383838] bg-[#0B0C0C] p-5 text-xs italic text-[#8E8E96]">
              No confirmed requirements yet. Click &ldquo;Add item&rdquo; to
              record one.
            </p>
          )}
          {brief.confirmedRequirements.map((item) => {
            const isFromClarification = item.quote
              .trim()
              .startsWith("[Clarification");
            return (
              <div
                key={item.id}
                className="rounded-xl border border-[#78B99A]/40/70 bg-[#18181C] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) =>
                      updateConfirmed(item.id, { title: e.target.value })
                    }
                    aria-label="Requirement title"
                    className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-medium text-[#F4F4F4] hover:border-[#78B99A]/40 focus:border-[#78B99A]/40 focus:bg-[#0B0C0C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBrief({
                        ...brief,
                        confirmedRequirements:
                          brief.confirmedRequirements.filter(
                            (r) => r.id !== item.id
                          ),
                      })
                    }
                    aria-label="Delete requirement"
                    className="shrink-0 rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#18181C] hover:text-[#D98282]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>

                <AutoTextarea
                  value={item.detail}
                  onChange={(e) =>
                    updateConfirmed(item.id, { detail: e.target.value })
                  }
                  rows={2}
                  aria-label="Requirement detail"
                  className="mt-1.5 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#C2C2C6] hover:border-[#78B99A]/40 focus:border-[#78B99A]/40 focus:bg-[#0B0C0C] focus:outline-none"
                />

                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#24242A] pt-2.5">
                  {isFromClarification ? (
                    <span className="inline-flex shrink-0 items-center rounded border border-[#6D2333] bg-[#221418] px-2 py-0.5 text-[11px] font-medium text-[#D98282]">
                      From Q&amp;A
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!item.quote.trim()}
                      onClick={() => setActiveQuote(item.quote)}
                      title="Highlight this quote in the Original Request above"
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-[#78B99A]/40 bg-[#18181C] px-2 py-0.5 text-[11px] font-medium text-[#78B99A] transition-colors hover:bg-[#313932] disabled:opacity-40"
                    >
                      <Search className="h-3 w-3" strokeWidth={1.75} />
                      Locate quote
                    </button>
                  )}
                  <input
                    type="text"
                    value={item.quote}
                    onChange={(e) =>
                      updateConfirmed(item.id, { quote: e.target.value })
                    }
                    placeholder="Verbatim quote from original request..."
                    aria-label="Source quote"
                    className="min-w-[200px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 font-mono text-[11px] text-[#78B99A] placeholder:text-[#6E6E74] hover:border-[#78B99A]/40 focus:border-[#78B99A]/40 focus:bg-[#0B0C0C] focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Unclear Wording */}
      <section
        id="sec-unclear"
        aria-label="Unclear wording"
        className="scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle
              className="h-4 w-4 text-[#FA3A5C]"
              strokeWidth={1.75}
            />
            <h2 className="text-[15px] font-medium text-[#F4F4F4]">
              Unclear Wording
            </h2>
            <span className="tabular-nums rounded-full border border-[#6D2333] bg-[#221418] px-2.5 py-0.5 text-xs font-medium text-[#D98282]">
              {brief.unclearWording.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeBrief({
                ...brief,
                unclearWording: [
                  ...brief.unclearWording,
                  {
                    id: makeClientId("unclear"),
                    phrase: "Ambiguous phrase",
                    quote: "",
                    ambiguity: "Explain what could be misinterpreted.",
                    clarificationNeeded: "What specific answer is needed?",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#2A2A30] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-[#D8D8DC] transition-colors hover:border-[#4A4A50] hover:text-[#F4F4F4]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Add item
          </button>
        </div>

        <div className="space-y-3">
          {brief.unclearWording.length === 0 && (
            <p className="rounded-xl border border-[#78B99A]/40 bg-[#18181C] px-4 py-3 text-xs text-[#78B99A]">
              No unclear wording remaining.
            </p>
          )}
          {brief.unclearWording.map((item) => {
            const isFromClarification = (item.quote || "")
              .trim()
              .startsWith("[Clarification");
            return (
              <div
                key={item.id}
                className="rounded-xl border border-[#6D2333]/80 bg-[#18181C] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-1 items-center gap-2">
                    <Quote
                      className="h-3.5 w-3.5 shrink-0 text-[#FA3A5C]"
                      strokeWidth={1.75}
                    />
                    <input
                      type="text"
                      value={item.phrase}
                      onChange={(e) =>
                        updateUnclear(item.id, { phrase: e.target.value })
                      }
                      aria-label="Unclear phrase"
                      className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 font-mono text-xs font-medium text-[#D98282] hover:border-[#6D2333] focus:border-[#FA3A5C]/60 focus:bg-[#0B0C0C] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBrief({
                        ...brief,
                        unclearWording: brief.unclearWording.filter(
                          (u) => u.id !== item.id
                        ),
                      })
                    }
                    aria-label="Delete unclear wording"
                    className="shrink-0 rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#18181C] hover:text-[#D98282]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>

                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  <div>
                    <span className="block text-[11px] font-medium text-[#8E8E96]">
                      Why it&apos;s ambiguous
                    </span>
                    <AutoTextarea
                      value={item.ambiguity}
                      onChange={(e) =>
                        updateUnclear(item.id, { ambiguity: e.target.value })
                      }
                      rows={2}
                      className="mt-1 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#C2C2C6] hover:border-[#6D2333] focus:border-[#FA3A5C]/60 focus:bg-[#0B0C0C] focus:outline-none"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-medium text-[#8E8E96]">
                      Clarification needed
                    </span>
                    <AutoTextarea
                      value={item.clarificationNeeded}
                      onChange={(e) =>
                        updateUnclear(item.id, {
                          clarificationNeeded: e.target.value,
                        })
                      }
                      rows={2}
                      className="mt-1 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#C2C2C6] hover:border-[#6D2333] focus:border-[#FA3A5C]/60 focus:bg-[#0B0C0C] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#24242A] pt-2.5">
                  {isFromClarification ? (
                    <span className="inline-flex shrink-0 items-center rounded border border-[#6D2333] bg-[#221418] px-2 py-0.5 text-[11px] font-medium text-[#D98282]">
                      From Q&amp;A
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!item.quote.trim() && !item.phrase.trim()}
                      onClick={() =>
                        setActiveQuote(item.quote || item.phrase)
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-[#6D2333] bg-[#221418] px-2 py-0.5 text-[11px] font-medium text-[#D98282] transition-colors hover:bg-[#2D191F] disabled:opacity-40"
                    >
                      <Search className="h-3 w-3" strokeWidth={1.75} />
                      Locate quote
                    </button>
                  )}
                  <input
                    type="text"
                    value={item.quote}
                    onChange={(e) =>
                      updateUnclear(item.id, { quote: e.target.value })
                    }
                    placeholder="Exact verbatim substring..."
                    aria-label="Unclear wording quote"
                    className="min-w-[200px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 font-mono text-[11px] text-[#D98282] placeholder:text-[#6E6E74] hover:border-[#6D2333] focus:border-[#FA3A5C]/60 focus:bg-[#0B0C0C] focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Missing Decisions */}
      <section
        id="sec-missing"
        aria-label="Missing decisions"
        className="scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-[#D98282]" strokeWidth={1.75} />
            <h2 className="text-[15px] font-medium text-[#F4F4F4]">
              Missing Decisions
            </h2>
            <span className="tabular-nums rounded-full border border-[#D98282]/40 bg-[#18181C] px-2.5 py-0.5 text-xs font-medium text-[#D98282]">
              {brief.missingDecisions.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeBrief({
                ...brief,
                missingDecisions: [
                  ...brief.missingDecisions,
                  {
                    id: makeClientId("missing"),
                    topic: "Undecided scope topic",
                    whyItMatters: "Explain why this blocks build/cost.",
                    suggestedOptions: "Option A vs. Option B",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#2A2A30] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-[#D8D8DC] transition-colors hover:border-[#4A4A50] hover:text-[#F4F4F4]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Add item
          </button>
        </div>

        <div className="space-y-3">
          {brief.missingDecisions.length === 0 && (
            <p className="rounded-xl border border-[#78B99A]/40 bg-[#18181C] px-4 py-3 text-xs text-[#78B99A]">
              No missing decisions remaining.
            </p>
          )}
          {brief.missingDecisions.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#D98282]/40/75 bg-[#18181C] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <input
                  type="text"
                  value={item.topic}
                  onChange={(e) =>
                    updateMissing(item.id, { topic: e.target.value })
                  }
                  aria-label="Missing decision topic"
                  className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-medium text-[#F4F4F4] hover:border-[#D98282]/40 focus:border-[#D98282]/40 focus:bg-[#0B0C0C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChangeBrief({
                      ...brief,
                      missingDecisions: brief.missingDecisions.filter(
                        (m) => m.id !== item.id
                      ),
                    })
                  }
                  aria-label="Delete missing decision"
                  className="shrink-0 rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#18181C] hover:text-[#D98282]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>

              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="block text-[11px] font-medium text-[#8E8E96]">
                    Why it matters
                  </span>
                  <AutoTextarea
                    value={item.whyItMatters}
                    onChange={(e) =>
                      updateMissing(item.id, { whyItMatters: e.target.value })
                    }
                    rows={2}
                    className="mt-1 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#C2C2C6] hover:border-[#D98282]/40 focus:border-[#D98282]/40 focus:bg-[#0B0C0C] focus:outline-none"
                  />
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-[#8E8E96]">
                    Suggested options to decide
                  </span>
                  <AutoTextarea
                    value={item.suggestedOptions}
                    onChange={(e) =>
                      updateMissing(item.id, {
                        suggestedOptions: e.target.value,
                      })
                    }
                    rows={2}
                    className="mt-1 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#C2C2C6] hover:border-[#D98282]/40 focus:border-[#D98282]/40 focus:bg-[#0B0C0C] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Deliverables Checklist */}
      <section
        id="sec-deliverables"
        aria-label="Deliverables checklist"
        className="scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-[#D8D8DC]" strokeWidth={1.75} />
            <h2 className="text-[15px] font-medium text-[#F4F4F4]">
              Deliverables Checklist
            </h2>
            <span className="tabular-nums rounded-full border border-[#2A2A30] bg-[#18181C] px-2.5 py-0.5 text-xs font-medium text-[#C8C8CC]">
              {completedDeliverables} / {brief.deliverables.length} done
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeBrief({
                ...brief,
                deliverables: [
                  ...brief.deliverables,
                  {
                    id: makeClientId("deliv"),
                    title: "New deliverable item",
                    category: "Frontend",
                    status: "confirmed",
                    completed: false,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#2A2A30] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-[#D8D8DC] transition-colors hover:border-[#4A4A50] hover:text-[#F4F4F4]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Add deliverable
          </button>
        </div>

        <ul className="space-y-2.5">
          {brief.deliverables.length === 0 && (
            <li className="rounded-xl border border-dashed border-[#383838] bg-[#0B0C0C] p-5 text-xs italic text-[#8E8E96]">
              No deliverables yet. Click &ldquo;Add deliverable&rdquo; to create
              one.
            </li>
          )}
          {brief.deliverables.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#2A2A30] bg-[#18181C] px-4 py-3"
            >
              <input
                type="checkbox"
                checked={item.completed}
                onChange={(e) =>
                  updateDeliverable(item.id, { completed: e.target.checked })
                }
                aria-label={`Mark "${item.title}" complete`}
                className="h-4 w-4 rounded border-[#46464C] bg-[#111113] accent-[#78B99A]"
              />

              <input
                type="text"
                value={item.category}
                onChange={(e) =>
                  updateDeliverable(item.id, { category: e.target.value })
                }
                aria-label="Deliverable category"
                className="w-28 rounded-md border border-[#2A2A30] bg-[#0B0C0C] px-2 py-0.5 text-[11px] font-medium text-[#C8C8CC] focus:border-[#FA3A5C]/55 focus:outline-none"
              />

              <input
                type="text"
                value={item.title}
                onChange={(e) =>
                  updateDeliverable(item.id, { title: e.target.value })
                }
                aria-label="Deliverable title"
                className={`min-w-[180px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm hover:border-[#2A2A30] focus:border-[#FA3A5C]/55 focus:bg-[#0B0C0C] focus:outline-none ${
                  item.completed
                    ? "text-[#78787E] line-through"
                    : "text-[#F4F4F4]"
                }`}
              />

              <button
                type="button"
                onClick={() =>
                  updateDeliverable(item.id, {
                    status: item.status === "confirmed" ? "tbd" : "confirmed",
                  })
                }
                title="Toggle Confirmed vs TBD status"
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  item.status === "confirmed"
                    ? "border-[#78B99A]/40 bg-[#18181C] text-[#78B99A] hover:bg-[#313932]"
                    : "border-[#6D2333] bg-[#221418] text-[#D98282] hover:bg-[#2D191F]"
                }`}
              >
                {item.status === "confirmed" ? "Confirmed" : "TBD"}
              </button>

              {item.sourceQuote &&
                !item.sourceQuote.trim().startsWith("[Clarification") && (
                  <button
                    type="button"
                    onClick={() => setActiveQuote(item.sourceQuote as string)}
                    title={`Locate source quote: "${item.sourceQuote}"`}
                    className="rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#262629] hover:text-[#F4F4F4]"
                  >
                    <Search className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                )}

              <button
                type="button"
                onClick={() =>
                  onChangeBrief({
                    ...brief,
                    deliverables: brief.deliverables.filter(
                      (d) => d.id !== item.id
                    ),
                  })
                }
                aria-label="Delete deliverable"
                className="rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#18181C] hover:text-[#D98282]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* 8. Questions for the Client (with inline Answers + Refine submit) */}
      <section
        id="sec-questions"
        aria-label="Questions for the client"
        className="scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareMore
              className="h-4 w-4 text-[#FA3A5C]"
              strokeWidth={1.75}
            />
            <h2 className="text-[15px] font-medium text-[#F4F4F4]">
              Questions for the Client
            </h2>
            <span className="tabular-nums rounded-full border border-[#6D2333] bg-[#221418] px-2.5 py-0.5 text-xs font-medium text-[#D98282]">
              {answeredQuestionsCount} / {totalQuestions} answered
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCopyQuestions}
              disabled={brief.clientQuestions.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6D2333] bg-[#221418] px-3 py-1.5 text-xs font-medium text-[#D98282] transition-colors hover:bg-[#2D191F] disabled:opacity-40"
            >
              {questionsCopied ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  Questions Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Copy Questions
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeBrief({
                  ...brief,
                  clientQuestions: [
                    ...brief.clientQuestions,
                    {
                      id: makeClientId("q"),
                      question: "New question for the client?",
                      priority: "medium",
                      linkedTo: "General scope",
                      reason: "Explain why this answer is helpful.",
                      answer: "",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-[#2A2A30] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-[#D8D8DC] transition-colors hover:border-[#4A4A50] hover:text-[#F4F4F4]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Add question
            </button>
          </div>
        </div>

        <div className="space-y-3.5">
          {brief.clientQuestions.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#78B99A]/40 bg-[#18181C] px-4 py-3.5 text-xs text-[#78B99A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>
                All clear! No open questions remain—Goldfish and Elephant found
                no unresolved gaps in this brief.
              </span>
            </div>
          ) : (
            brief.clientQuestions.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#2A2A30] bg-[#18181C] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-1 items-start gap-2">
                    <span className="tabular-nums mt-1 font-mono text-xs font-medium text-[#FA3A5C]">
                      {idx + 1}.
                    </span>
                    <AutoTextarea
                      value={item.question}
                      onChange={(e) =>
                        updateQuestion(item.id, { question: e.target.value })
                      }
                      rows={2}
                      aria-label={`Client question ${idx + 1}`}
                      className="w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-medium text-[#F4F4F4] hover:border-[#6D2333] focus:border-[#FA3A5C]/60 focus:bg-[#0B0C0C] focus:outline-none"
                    />
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuestion(item.id, {
                          priority:
                            item.priority === "high" ? "medium" : "high",
                        })
                      }
                      title="Toggle question priority"
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        item.priority === "high"
                          ? "border-[#D98282]/40 bg-[#18181C] text-[#D98282] hover:bg-[#3A2D2F]"
                          : "border-[#383838] bg-[#222225] text-[#C8C8CC] hover:bg-[#2C2C30]"
                      }`}
                    >
                      {item.priority === "high" ? "High" : "Medium"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeBrief({
                          ...brief,
                          clientQuestions: brief.clientQuestions.filter(
                            (q) => q.id !== item.id
                          ),
                        })
                      }
                      aria-label="Delete question"
                      className="rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#18181C] hover:text-[#D98282]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#24242A] pt-2 text-xs">
                  <span className="text-[11px] font-medium text-[#8E8E96]">
                    Tied to:
                  </span>
                  <input
                    type="text"
                    value={item.linkedTo}
                    onChange={(e) =>
                      updateQuestion(item.id, { linkedTo: e.target.value })
                    }
                    aria-label="Linked gap"
                    className="w-40 rounded border border-[#6D2333]/70 bg-[#221418] px-2 py-0.5 text-[11px] font-medium text-[#D98282] focus:border-[#FA3A5C]/60 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={item.reason}
                    onChange={(e) =>
                      updateQuestion(item.id, { reason: e.target.value })
                    }
                    placeholder="Why we're asking..."
                    aria-label="Reason for question"
                    className="min-w-[200px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-[11px] text-[#9E9EA6] hover:border-[#2A2A30] focus:border-[#FA3A5C]/60 focus:bg-[#0B0C0C] focus:outline-none"
                  />
                </div>

                <div className="mt-3">
                  <label className="block text-[11px] font-medium text-[#D98282]">
                    Answer
                  </label>
                  <AutoTextarea
                    value={item.answer ?? ""}
                    onChange={(e) =>
                      updateQuestion(item.id, { answer: e.target.value })
                    }
                    rows={2}
                    placeholder="Type your answer or the client's reply here..."
                    aria-label={`Answer to question ${idx + 1}`}
                    className="mt-1 w-full resize-y rounded-lg border border-[#2A2A30] bg-[#0B0C0C] px-3 py-2 text-[13px] leading-relaxed text-[#F4F4F4] placeholder:text-[#6E6E74] focus:border-[#FA3A5C]/60 focus:outline-none"
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {totalQuestions > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#6D2333] bg-[#221418]/75 px-5 py-3.5">
            <p className="tabular-nums text-xs text-[#C8C8CC]">
              {allQuestionsAnswered ? (
                <span className="font-medium text-[#78B99A]">
                  All {totalQuestions} questions answered—ready to refine your
                  brief.
                </span>
              ) : (
                <span>
                  Answered <strong>{answeredQuestionsCount}</strong> of{" "}
                  <strong>{totalQuestions}</strong> questions. Answer them above
                  and submit to resolve ambiguities.
                </span>
              )}
            </p>

            <button
              type="button"
              onClick={onSubmitAnswers}
              disabled={isGenerating || answeredQuestionsCount === 0}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FA3A5C] px-5 py-2 text-xs font-semibold text-[#F4F4F4] transition-colors hover:bg-[#FF5270] disabled:cursor-not-allowed disabled:bg-[#24242A] disabled:text-[#78787E]"
            >
              {isGenerating ? (
                <>
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    strokeWidth={1.75}
                  />
                  <span>Refining brief…</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>
                    {allQuestionsAnswered
                      ? "Submit All Answers & Refine Brief"
                      : `Submit ${answeredQuestionsCount} Answer${
                          answeredQuestionsCount === 1 ? "" : "s"
                        } & Refine Brief`}
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </section>
    </article>
  );
}
