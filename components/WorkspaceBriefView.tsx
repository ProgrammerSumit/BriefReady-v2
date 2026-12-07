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
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  HelpCircle,
  History,
  LayoutGrid,
  ListChecks,
  Loader2,
  MessageSquareMore,
  Plus,
  Quote,
  RotateCcw,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { briefToMarkdown, questionsToEmailText } from "@/lib/brief-utils";
import { SAMPLE_REQUESTS } from "@/lib/samples";
import type {
  BriefDocument,
  ClientQuestion,
  ConfirmedRequirement,
  DeliverableItem,
  MissingDecision,
  StrictnessMode,
  UnclearWording,
} from "@/types/brief";

export type WorkspaceTabId =
  | "overview"
  | "request-analysis"
  | "requirements"
  | "questions"
  | "checklist"
  | "history"
  | "export";

interface WorkspaceBriefViewProps {
  brief: BriefDocument;
  onChangeBrief: (next: BriefDocument) => void;
  onBackToHome: () => void;
  onCopyBrief: () => void;
  briefCopied: boolean;
  onDownloadMarkdown: () => void;
  onCopyQuestions: () => void;
  questionsCopied: boolean;
  onSubmitAnswers: () => void;
  onAnalyzeNewRequest: (newRequestText: string) => void;
  isGenerating: boolean;
  strictness: StrictnessMode;
  onToggleStrictness: () => void;
  customRulesCount: number;
  showContextVault: boolean;
  onToggleContextVault: () => void;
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

const GLASS_CARD =
  "relative overflow-hidden rounded-2xl border border-white/12 bg-[#18181C]/65 shadow-[0_20px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-2xl backdrop-saturate-150";

const GLASS_INNER_CARD =
  "rounded-xl border border-white/10 bg-[#18181C]/50 backdrop-blur-md";

export function WorkspaceBriefView({
  brief,
  onChangeBrief,
  onBackToHome,
  onCopyBrief,
  briefCopied,
  onDownloadMarkdown,
  onCopyQuestions,
  questionsCopied,
  onSubmitAnswers,
  onAnalyzeNewRequest,
  isGenerating,
  strictness,
  onToggleStrictness,
  customRulesCount,
  showContextVault,
  onToggleContextVault,
}: WorkspaceBriefViewProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [analysisDraft, setAnalysisDraft] = useState(brief.originalRequest);
  const [sampleIndex, setSampleIndex] = useState(0);

  const highlightRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    setAnalysisDraft(brief.originalRequest);
  }, [brief.originalRequest]);

  useEffect(() => {
    if (!activeQuote || !highlightRef.current) return;
    highlightRef.current.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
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
  const totalFindings =
    brief.confirmedRequirements.length +
    brief.unclearWording.length +
    brief.missingDecisions.length;

  const markdownPreview = useMemo(() => briefToMarkdown(brief), [brief]);
  const questionsEmailPreview = useMemo(
    () => questionsToEmailText(brief),
    [brief]
  );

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

  const navItems: Array<{
    id: WorkspaceTabId;
    label: string;
    icon: typeof LayoutGrid;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "request-analysis", label: "Request Analysis", icon: FileText },
    {
      id: "requirements",
      label: "Requirements",
      icon: CheckCircle2,
      badge: totalFindings,
    },
    {
      id: "questions",
      label: "Clarification Questions",
      icon: HelpCircle,
      badge: totalQuestions,
    },
    {
      id: "checklist",
      label: "Checklist & Brief",
      icon: ListChecks,
      badge: brief.deliverables.length,
    },
    {
      id: "history",
      label: "Change History",
      icon: History,
      badge: clarificationRounds.length,
    },
    { id: "export", label: "Export & Share", icon: Share2 },
  ];

  const activeNavLabel =
    navItems.find((item) => item.id === activeTab)?.label || "Overview";

  return (
    <div className="relative flex min-h-screen bg-[#0B0C0C] text-[#F4F4F4]">
      {/* Subtle ambient #FA3A5C glows matching homepage */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-[#FA3A5C]/[0.08] blur-[140px]" />
        <div className="absolute -bottom-36 left-48 h-[420px] w-[420px] rounded-full bg-[#FA3A5C]/[0.07] blur-[150px]" />
      </div>

      {/* Left Workspace Sidebar */}
      <aside
        aria-label="Workspace navigation"
        className={`sticky top-0 z-20 flex h-screen shrink-0 flex-col border-r border-white/10 bg-[#0E0E10]/85 backdrop-blur-2xl transition-[width] duration-200 ${
          sidebarCollapsed ? "w-[68px]" : "w-[244px]"
        }`}
      >
        {/* Sidebar Top Label & Collapse Toggle */}
        <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#FA3A5C]" strokeWidth={1.75} />
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#8E8E96]">
                Workspace
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={
              sidebarCollapsed ? "Expand workspace sidebar" : "Collapse workspace sidebar"
            }
            className="mx-auto rounded-lg p-1.5 text-[#8E8E96] transition-colors hover:bg-white/[0.06] hover:text-[#F4F4F4]"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition-all ${
                  isActive
                    ? "border-[#FA3A5C]/40 bg-[#221418] text-[#F4F4F4]"
                    : "border-transparent text-[#9E9EA6] hover:bg-[#18181C]/65 hover:text-[#F4F4F4]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#FA3A5C]" : "text-[#8E8E96]"
                    }`}
                    strokeWidth={1.75}
                  />
                  {!sidebarCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </span>

                {!sidebarCollapsed && typeof item.badge === "number" && (
                  <span
                    className={`tabular-nums rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      isActive
                        ? "bg-[#FA3A5C]/20 text-[#D98282]"
                        : "bg-white/[0.06] text-[#8E8E96]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Back to Homepage */}
        <div className="border-t border-white/10 p-2.5">
          <button
            type="button"
            onClick={onBackToHome}
            title="New Request"
            className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-[#18181C]/50 px-3 py-2 text-xs font-medium text-[#DCDCE2] transition-colors hover:border-[#FA3A5C]/45 hover:bg-[#D98282]/15 hover:text-[#F4F4F4]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#FA3A5C]" strokeWidth={1.75} />
            {!sidebarCollapsed && <span>New Request</span>}
          </button>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Breadcrumb & Action Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0B0C0C]/75 px-5 py-3 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onBackToHome}
              className="text-[#8E8E96] transition-colors hover:text-[#F4F4F4]"
            >
              BriefReady
            </button>
            <span className="text-[#4A4A50]">/</span>
            <span className="max-w-[240px] truncate font-medium text-[#DCDCE2]">
              {brief.projectTitle || "Untitled Project"}
            </span>
            <span className="text-[#4A4A50]">/</span>
            <span className="font-medium text-[#FA3A5C]">{activeNavLabel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleStrictness}
              title="Switch between Zero assumption mode and Balanced mode"
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors sm:inline-flex ${
                "border-white/12 bg-[#18181C]/75 text-[#DCDCE2] hover:border-white/25"
              }`}
            >
              <ShieldCheck className={`h-3.5 w-3.5 ${strictness === "strict" ? "text-[#78B99A]" : "text-[#D9AE70]"}`} strokeWidth={1.75} />
              {strictness === "strict"
                ? "Zero assumption mode"
                : "Balanced mode"}
            </button>

            <button
              type="button"
              onClick={onToggleContextVault}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition-colors ${
                showContextVault
                  ? "border-[#FA3A5C]/55 bg-[#221418] text-[#D98282]"
                  : "border-white/12 bg-[#18181C]/65 text-[#DCDCE2] hover:border-[#FA3A5C]/50 hover:text-[#F4F4F4]"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5 text-[#FA3A5C]" strokeWidth={1.75} />
              <span className="tabular-nums">
                Context Vault ({customRulesCount})
              </span>
            </button>

            <button
              type="button"
              onClick={onCopyBrief}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FA3A5C] px-4 py-1.5 text-xs font-semibold text-[#F4F4F4] transition-colors hover:bg-[#FF5270]"
            >
              {briefCopied ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                  Copied Brief
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Copy Brief
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#18181C]/65 px-3 py-1.5 text-xs font-medium text-[#F4F4F4] backdrop-blur-md transition-colors hover:border-[#FA3A5C]/50"
              title="Download edited brief as Markdown (.md)"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              .md
            </button>
          </div>
        </header>

        {/* Two-Column Workspace Content */}
        <div className="mx-auto grid w-full max-w-[1440px] flex-1 gap-6 p-5 sm:p-7 xl:grid-cols-[minmax(0,1fr)_370px] xl:items-start">
          {/* Primary Glass Tab Card */}
          <section
            aria-label={activeNavLabel}
            className={`${GLASS_CARD} animate-page-arrive min-w-0 p-6 sm:p-7`}
          >
            {/* Top specular glass rim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />

            {/* TAB 1: OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="tabular-nums rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-xs font-medium text-[#DCDCE2]">
                    {roundNumber === 1
                      ? "Initial Draft (Round 1)"
                      : `Refined Brief (Round ${roundNumber})`}
                  </span>
                  <span className="tabular-nums font-mono text-[11px] text-[#8E8E96]">
                    Model: {brief.agentNotes.modelUsed}
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#8E8E96]">
                    Project Title
                  </label>
                  <AutoTextarea
                    value={brief.projectTitle}
                    onChange={(e) =>
                      onChangeBrief({ ...brief, projectTitle: e.target.value })
                    }
                    rows={1}
                    aria-label="Project title"
                    className="mt-1 w-full resize-none rounded-xl border border-transparent bg-transparent px-2 py-1 font-serif text-2xl font-semibold leading-snug tracking-[-0.02em] text-[#F4F4F4] transition-colors hover:border-white/15 focus:border-[#FA3A5C]/55 focus:bg-[#18181C]/65 focus:outline-none sm:text-3xl"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#8E8E96]">
                    Executive Summary
                  </label>
                  <AutoTextarea
                    value={brief.executiveSummary}
                    onChange={(e) =>
                      onChangeBrief({
                        ...brief,
                        executiveSummary: e.target.value,
                      })
                    }
                    rows={8}
                    aria-label="Executive summary"
                    placeholder="Brief summary..."
                    className="mt-1.5 min-h-[190px] w-full resize-y rounded-xl border border-white/12 bg-black/35 px-4 py-3.5 text-[14px] leading-relaxed text-[#E4E4E7] placeholder:text-[#6E6E78] transition-colors hover:border-white/25 focus:border-[#FA3A5C]/55 focus:outline-none"
                  />
                </div>

                {/* Summary Stat Tiles */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab("requirements")}
                    className="rounded-xl border border-white/10 bg-[#18181C]/55 p-3.5 text-left transition-colors hover:border-white/20"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#78B99A]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#78B99A]" />
                      Confirmed
                    </span>
                    <p className="tabular-nums mt-1 font-mono text-xl font-medium text-[#F4F4F4]">
                      {brief.confirmedRequirements.length}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("requirements")}
                    className="rounded-xl border border-white/10 bg-[#18181C]/55 p-3.5 text-left transition-colors hover:border-white/20"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#D98282]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D98282]" />
                      Unclear Wording
                    </span>
                    <p className="tabular-nums mt-1 font-mono text-xl font-medium text-[#F4F4F4]">
                      {brief.unclearWording.length}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("requirements")}
                    className="rounded-xl border border-white/10 bg-[#18181C]/55 p-3.5 text-left transition-colors hover:border-white/20"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#D98282]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D98282]" />
                      Missing Decisions
                    </span>
                    <p className="tabular-nums mt-1 font-mono text-xl font-medium text-[#F4F4F4]">
                      {brief.missingDecisions.length}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("questions")}
                    className="rounded-xl border border-white/12 bg-[#18181C]/65 p-3.5 text-left transition-colors hover:border-[#FA3A5C]/45"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#A99AE0]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#A99AE0]" />
                      Client Questions
                    </span>
                    <p className="tabular-nums mt-1 font-mono text-xl font-medium text-[#F4F4F4]">
                      {answeredQuestionsCount}/{totalQuestions}
                    </p>
                  </button>
                </div>

                {/* Agent Trace Card */}
                <div
                  className={`${GLASS_INNER_CARD} grid gap-4 p-5 sm:grid-cols-2 sm:gap-6`}
                >
                  <div>
                    <p className="text-xs font-medium text-[#78B99A]">
                      Goldfish Audit Summary
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#D0D0D8]">
                      {brief.agentNotes.goldfishAuditSummary ||
                        "Audited original text strictly for explicit facts vs. gaps."}
                    </p>
                  </div>
                  <div className="border-t border-white/10 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                    <p className="text-xs font-medium text-[#FA3A5C]">
                      Elephant Preferences Applied (
                      {brief.agentNotes.elephantAppliedPreferences.length})
                    </p>
                    {brief.agentNotes.elephantAppliedPreferences.length > 0 ? (
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-[#D0D0D8]">
                        {brief.agentNotes.elephantAppliedPreferences.map(
                          (pref, i) => (
                            <li key={i}>{pref}</li>
                          )
                        )}
                      </ul>
                    ) : (
                      <p className="mt-1.5 text-[13px] text-[#8E8E96]">
                        Standard brief defaults applied.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: REQUEST ANALYSIS (Matches Reference Card Layout) */}
            {activeTab === "request-analysis" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-xl font-semibold tracking-[-0.015em] text-[#F4F4F4]">
                      What does your client need?
                    </h2>
                    <p className="mt-1 text-xs text-[#9E9EA6]">
                      Paste an email, WhatsApp thread, or rough meeting notes
                      below to run a fresh brief analysis.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextSample =
                          SAMPLE_REQUESTS[sampleIndex % SAMPLE_REQUESTS.length];
                        setAnalysisDraft(nextSample.text);
                        setSampleIndex((prev) => prev + 1);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#18181C]/65 px-3 py-1.5 text-xs font-medium text-[#DCDCE2] transition-colors hover:border-[#FA3A5C]/50 hover:text-[#F4F4F4]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#FA3A5C]" strokeWidth={1.75} />
                      Load Sample Request
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnalysisDraft("")}
                      disabled={!analysisDraft.trim()}
                      className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#18181C]/65 px-3 py-1.5 text-xs font-medium text-[#9E9EA6] transition-colors hover:border-white/25 hover:text-[#F4F4F4] disabled:opacity-40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Clear
                    </button>
                  </div>
                </div>

                <textarea
                  value={analysisDraft}
                  onChange={(e) => setAnalysisDraft(e.target.value)}
                  rows={8}
                  aria-label="Client request text"
                  placeholder="Example: Build a modern website for our local bakery. It should have a homepage, menu page, and contact page..."
                  className="w-full resize-y rounded-xl border border-white/12 bg-black/40 p-4 text-[14px] leading-relaxed text-[#F4F4F4] placeholder:text-[#6E6E78] transition-colors focus:border-[#FA3A5C]/60 focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#8E8E96]">
                    <span className="tabular-nums font-mono">
                      {analysisDraft.trim().length.toLocaleString()} / 20,000
                      characters
                    </span>
                    <span className="text-[#4A4A50]">|</span>
                    <button
                      type="button"
                      onClick={onToggleStrictness}
                      title="Click to switch strictness mode"
                      className={`inline-flex items-center gap-1.5 transition-colors hover:underline underline-offset-4 ${
                        strictness === "strict"
                          ? "text-[#78B99A]"
                          : "text-[#FA3A5C]"
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {strictness === "strict"
                        ? "Zero assumption mode"
                        : "Balanced mode"}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isGenerating || !analysisDraft.trim()}
                    onClick={() => onAnalyzeNewRequest(analysisDraft)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#FA3A5C] px-5 py-2 text-xs font-semibold text-[#F4F4F4] transition-colors hover:bg-[#FF5270] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#787882]"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          strokeWidth={1.75}
                        />
                        <span>Analyzing…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Analyze Request</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Try an Example Pills */}
                <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#8E8E96]">
                    Try an example:
                  </span>
                  {SAMPLE_REQUESTS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => setAnalysisDraft(sample.text)}
                      title={sample.context}
                      className="rounded-full border border-white/12 bg-[#18181C]/65 px-3 py-1 text-[11px] font-medium text-[#D8D3CE] transition-colors hover:border-[#FA3A5C]/50 hover:bg-[#D98282]/15 hover:text-[#F4F4F4]"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>

                {/* Analysis Pipeline Preview */}
                <div className={`${GLASS_INNER_CARD} p-4`}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#8E8E96]">
                      Analysis Pipeline Preview
                    </span>
                    <span className="text-[11px] font-medium text-[#78B99A]">
                      Ready
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[
                      {
                        label: "Reading client requirements",
                        color: "text-[#DCDCE2] border-white/12",
                      },
                      {
                        label: "Extracting confirmed information",
                        color: "text-[#78B99A] border-[#78B99A]/35 bg-[#78B99A]/10",
                      },
                      {
                        label: "Identifying ambiguous statements",
                        color: "text-[#D98282] border-[#D98282]/35 bg-[#D98282]/10",
                      },
                      {
                        label: "Detecting missing decisions",
                        color: "text-[#D9AE70] border-[#D9AE70]/35 bg-[#D9AE70]/10",
                      },
                      {
                        label: "Preparing structured brief",
                        color: "text-[#A99AE0] border-[#A99AE0]/35 bg-[#A99AE0]/10",
                      },
                    ].map((step) => (
                      <span
                        key={step.label}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${step.color}`}
                      >
                        {step.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: REQUIREMENTS (Confirmed + Unclear + Missing) */}
            {activeTab === "requirements" && (
              <div className="space-y-8">
                {/* Confirmed Requirements */}
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 text-[#78B99A]"
                        strokeWidth={1.75}
                      />
                      <h2 className="text-[15px] font-medium text-[#F4F4F4]">
                        Confirmed Requirements
                      </h2>
                      <span className="tabular-nums rounded-full border border-white/10 bg-[#18181C]/50 px-2.5 py-0.5 text-xs font-medium text-[#78B99A]">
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
                      className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#18181C]/65 px-3 py-1 text-xs font-medium text-[#DCDCE2] transition-colors hover:border-[#78B99A]/40 hover:text-[#F4F4F4]"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Add item
                    </button>
                  </div>

                  {brief.confirmedRequirements.length === 0 && (
                    <p className="rounded-xl border border-dashed border-white/15 bg-black/25 p-4 text-xs italic text-[#8E8E96]">
                      No confirmed requirements yet. Click &ldquo;Add item&rdquo;
                      to record one.
                    </p>
                  )}

                  <div className="space-y-3">
                    {brief.confirmedRequirements.map((item) => {
                      const isFromClarification = item.quote
                        .trim()
                        .startsWith("[Clarification");
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-white/10 bg-[#18181C]/50 p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <input
                              type="text"
                              value={item.title}
                              onChange={(e) =>
                                updateConfirmed(item.id, {
                                  title: e.target.value,
                                })
                              }
                              aria-label="Requirement title"
                              className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-medium text-[#F4F4F4] hover:border-[#78B99A]/40 focus:border-[#78B99A]/40 focus:bg-black/35 focus:outline-none"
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
                              className="shrink-0 rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#D98282]/15 hover:text-[#D98282]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </div>

                          <AutoTextarea
                            value={item.detail}
                            onChange={(e) =>
                              updateConfirmed(item.id, {
                                detail: e.target.value,
                              })
                            }
                            rows={2}
                            aria-label="Requirement detail"
                            className="mt-1.5 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#C8C8D2] hover:border-[#78B99A]/40 focus:border-[#78B99A]/40 focus:bg-black/35 focus:outline-none"
                          />

                          <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-2.5">
                            {isFromClarification ? (
                              <span className="inline-flex shrink-0 items-center rounded border border-[#D98282]/35 bg-[#D98282]/10 px-2 py-0.5 text-[11px] font-medium text-[#D98282]">
                                From Q&amp;A
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={!item.quote.trim()}
                                onClick={() => setActiveQuote(item.quote)}
                                title="Highlight this quote in Original Client Request"
                                className="inline-flex shrink-0 items-center gap-1 rounded border border-white/10 bg-[#18181C]/50 px-2 py-0.5 text-[11px] font-medium text-[#78B99A] transition-colors hover:bg-[#78B99A]/20 disabled:opacity-40"
                              >
                                <Search className="h-3 w-3" strokeWidth={1.75} />
                                Locate quote
                              </button>
                            )}
                            <input
                              type="text"
                              value={item.quote}
                              onChange={(e) =>
                                updateConfirmed(item.id, {
                                  quote: e.target.value,
                                })
                              }
                              placeholder="Verbatim quote from original request..."
                              aria-label="Source quote"
                              className="min-w-[200px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 font-mono text-[11px] text-[#78B99A] placeholder:text-[#6E6E78] hover:border-[#78B99A]/40 focus:border-[#78B99A]/40 focus:bg-black/35 focus:outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Unclear Wording */}
                <div className="space-y-3.5 border-t border-white/10 pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className="h-4 w-4 text-[#FA3A5C]"
                        strokeWidth={1.75}
                      />
                      <h2 className="text-[15px] font-medium text-[#F4F4F4]">
                        Unclear Wording
                      </h2>
                      <span className="tabular-nums rounded-full border border-[#D98282]/35 bg-[#D98282]/10 px-2.5 py-0.5 text-xs font-medium text-[#D98282]">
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
                              clarificationNeeded:
                                "What specific answer is needed?",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#18181C]/65 px-3 py-1 text-xs font-medium text-[#DCDCE2] transition-colors hover:border-[#FA3A5C]/55 hover:text-[#F4F4F4]"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Add item
                    </button>
                  </div>

                  {brief.unclearWording.length === 0 && (
                    <p className="rounded-xl border border-white/10 bg-[#18181C]/50 px-4 py-3 text-xs text-[#78B99A]">
                      No unclear wording remaining.
                    </p>
                  )}

                  <div className="space-y-3">
                    {brief.unclearWording.map((item) => {
                      const isFromClarification = (item.quote || "")
                        .trim()
                        .startsWith("[Clarification");
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-white/10 bg-[#18181C]/50 p-4"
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
                                  updateUnclear(item.id, {
                                    phrase: e.target.value,
                                  })
                                }
                                aria-label="Unclear phrase"
                                className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 font-mono text-xs font-medium text-[#D98282] hover:border-[#FA3A5C]/45 focus:border-[#FA3A5C]/60 focus:bg-black/35 focus:outline-none"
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
                              className="shrink-0 rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#D98282]/15 hover:text-[#D98282]"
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
                                  updateUnclear(item.id, {
                                    ambiguity: e.target.value,
                                  })
                                }
                                rows={2}
                                className="mt-1 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#C8C8D2] hover:border-[#D98282]/45 focus:border-[#FA3A5C]/60 focus:bg-black/35 focus:outline-none"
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
                                className="mt-1 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#C8C8D2] hover:border-[#D98282]/45 focus:border-[#FA3A5C]/60 focus:bg-black/35 focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-2.5">
                            {isFromClarification ? (
                              <span className="inline-flex shrink-0 items-center rounded border border-[#D98282]/35 bg-[#D98282]/10 px-2 py-0.5 text-[11px] font-medium text-[#D98282]">
                                From Q&amp;A
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={
                                  !item.quote.trim() && !item.phrase.trim()
                                }
                                onClick={() =>
                                  setActiveQuote(item.quote || item.phrase)
                                }
                                className="inline-flex shrink-0 items-center gap-1 rounded border border-[#D98282]/35 bg-[#D98282]/10 px-2 py-0.5 text-[11px] font-medium text-[#D98282] transition-colors hover:bg-[#D98282]/20 disabled:opacity-40"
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
                              className="min-w-[200px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 font-mono text-[11px] text-[#D98282] placeholder:text-[#6E6E78] hover:border-[#D98282]/45 focus:border-[#FA3A5C]/60 focus:bg-black/35 focus:outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Missing Decisions */}
                <div className="space-y-3.5 border-t border-white/10 pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <HelpCircle
                        className="h-4 w-4 text-[#D98282]"
                        strokeWidth={1.75}
                      />
                      <h2 className="text-[15px] font-medium text-[#F4F4F4]">
                        Missing Decisions
                      </h2>
                      <span className="tabular-nums rounded-full border border-[#D98282]/35 bg-[#D98282]/10 px-2.5 py-0.5 text-xs font-medium text-[#D98282]">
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
                              whyItMatters:
                                "Explain why this blocks build/cost.",
                              suggestedOptions: "Option A vs. Option B",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#18181C]/65 px-3 py-1 text-xs font-medium text-[#DCDCE2] transition-colors hover:border-[#FA3A5C]/45 hover:text-[#F4F4F4]"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Add item
                    </button>
                  </div>

                  {brief.missingDecisions.length === 0 && (
                    <p className="rounded-xl border border-white/10 bg-[#18181C]/50 px-4 py-3 text-xs text-[#78B99A]">
                      No missing decisions remaining.
                    </p>
                  )}

                  <div className="space-y-3">
                    {brief.missingDecisions.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/10 bg-[#18181C]/50 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <input
                            type="text"
                            value={item.topic}
                            onChange={(e) =>
                              updateMissing(item.id, { topic: e.target.value })
                            }
                            aria-label="Missing decision topic"
                            className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-medium text-[#F4F4F4] hover:border-[#FA3A5C]/45 focus:border-[#FA3A5C]/45 focus:bg-black/35 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onChangeBrief({
                                ...brief,
                                missingDecisions:
                                  brief.missingDecisions.filter(
                                    (m) => m.id !== item.id
                                  ),
                              })
                            }
                            aria-label="Delete missing decision"
                            className="shrink-0 rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#D98282]/15 hover:text-[#D98282]"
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
                                updateMissing(item.id, {
                                  whyItMatters: e.target.value,
                                })
                              }
                              rows={2}
                              className="mt-1 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#C8C8D2] hover:border-[#FA3A5C]/45 focus:border-[#FA3A5C]/45 focus:bg-black/35 focus:outline-none"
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
                              className="mt-1 w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#C8C8D2] hover:border-[#FA3A5C]/45 focus:border-[#FA3A5C]/45 focus:bg-black/35 focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: CLARIFICATION QUESTIONS */}
            {activeTab === "questions" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquareMore
                      className="h-4 w-4 text-[#A99AE0]"
                      strokeWidth={1.75}
                    />
                    <h2 className="text-[15px] font-medium text-[#F4F4F4]">
                      Questions for the Client
                    </h2>
                    <span className="tabular-nums rounded-full border border-[#A99AE0]/35 bg-[#A99AE0]/10 px-2.5 py-0.5 text-xs font-medium text-[#A99AE0]">
                      {answeredQuestionsCount} / {totalQuestions} answered
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onCopyQuestions}
                      disabled={brief.clientQuestions.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D98282]/35 bg-[#D98282]/10 px-3 py-1.5 text-xs font-medium text-[#D98282] transition-colors hover:bg-[#D98282]/20 disabled:opacity-40"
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
                      className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#18181C]/65 px-3 py-1.5 text-xs font-medium text-[#DCDCE2] transition-colors hover:border-[#FA3A5C]/50 hover:text-[#F4F4F4]"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Add question
                    </button>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {brief.clientQuestions.length === 0 ? (
                    <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#18181C]/50 px-4 py-3.5 text-xs text-[#78B99A]">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                      />
                      <span>
                        All clear! No open questions remain—Goldfish and
                        Elephant found no unresolved gaps in this brief.
                      </span>
                    </div>
                  ) : (
                    brief.clientQuestions.map((item, idx) => (
                      <div
                        key={item.id}
                        className={`${GLASS_INNER_CARD} p-4`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-1 items-start gap-2">
                            <span className="tabular-nums mt-1 font-mono text-xs font-medium text-[#FA3A5C]">
                              {idx + 1}.
                            </span>
                            <AutoTextarea
                              value={item.question}
                              onChange={(e) =>
                                updateQuestion(item.id, {
                                  question: e.target.value,
                                })
                              }
                              rows={2}
                              aria-label={`Client question ${idx + 1}`}
                              className="w-full resize-y rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-medium text-[#F4F4F4] hover:border-[#D98282]/45 focus:border-[#FA3A5C]/60 focus:bg-black/35 focus:outline-none"
                            />
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuestion(item.id, {
                                  priority:
                                    item.priority === "high"
                                      ? "medium"
                                      : "high",
                                })
                              }
                              title="Toggle question priority"
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                                item.priority === "high"
                                  ? "border-[#D98282]/35 bg-[#D98282]/10 text-[#D98282] hover:bg-[#D98282]/20"
                                  : "border-[#D9AE70]/35 bg-[#D9AE70]/10 text-[#D9AE70] hover:bg-[#D9AE70]/20"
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
                              className="rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#D98282]/15 hover:text-[#D98282]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-white/10 pt-2 text-xs">
                          <span className="text-[11px] font-medium text-[#8E8E96]">
                            Tied to:
                          </span>
                          <input
                            type="text"
                            value={item.linkedTo}
                            onChange={(e) =>
                              updateQuestion(item.id, {
                                linkedTo: e.target.value,
                              })
                            }
                            aria-label="Linked gap"
                            className="w-40 rounded border border-[#D98282]/35 bg-[#D98282]/10 px-2 py-0.5 text-[11px] font-medium text-[#D98282] focus:border-[#FA3A5C]/60 focus:outline-none"
                          />
                          <input
                            type="text"
                            value={item.reason}
                            onChange={(e) =>
                              updateQuestion(item.id, { reason: e.target.value })
                            }
                            placeholder="Why we're asking..."
                            aria-label="Reason for question"
                            className="min-w-[200px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-[11px] text-[#9E9EA6] hover:border-white/15 focus:border-[#FA3A5C]/60 focus:bg-black/35 focus:outline-none"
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
                            className="mt-1 w-full resize-y rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-[13px] leading-relaxed text-[#F4F4F4] placeholder:text-[#6E6E78] focus:border-[#FA3A5C]/60 focus:outline-none"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {totalQuestions > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#18181C]/65 px-5 py-3.5">
                    <p className="tabular-nums text-xs text-[#D0D0D8]">
                      {allQuestionsAnswered ? (
                        <span className="font-medium text-[#78B99A]">
                          All {totalQuestions} questions answered—ready to
                          refine your brief.
                        </span>
                      ) : (
                        <span>
                          Answered <strong>{answeredQuestionsCount}</strong> of{" "}
                          <strong>{totalQuestions}</strong> questions. Answer
                          them above and submit to resolve ambiguities.
                        </span>
                      )}
                    </p>

                    <button
                      type="button"
                      onClick={onSubmitAnswers}
                      disabled={isGenerating || answeredQuestionsCount === 0}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FA3A5C] px-5 py-2 text-xs font-semibold text-[#F4F4F4] transition-colors hover:bg-[#FF5270] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#787882]"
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
              </div>
            )}

            {/* TAB 5: CHECKLIST & BRIEF */}
            {activeTab === "checklist" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ListChecks
                      className="h-4 w-4 text-[#FA3A5C]"
                      strokeWidth={1.75}
                    />
                    <h2 className="text-[15px] font-medium text-[#F4F4F4]">
                      Deliverables Checklist
                    </h2>
                    <span className="tabular-nums rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-xs font-medium text-[#D0D0D8]">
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
                    className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#18181C]/65 px-3 py-1.5 text-xs font-medium text-[#DCDCE2] transition-colors hover:border-[#FA3A5C]/50 hover:text-[#F4F4F4]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Add deliverable
                  </button>
                </div>

                <ul className="space-y-2.5">
                  {brief.deliverables.length === 0 && (
                    <li className="rounded-xl border border-dashed border-white/15 bg-black/25 p-5 text-xs italic text-[#8E8E96]">
                      No deliverables yet. Click &ldquo;Add deliverable&rdquo; to
                      create one.
                    </li>
                  )}
                  {brief.deliverables.map((item) => (
                    <li
                      key={item.id}
                      className={`${GLASS_INNER_CARD} flex flex-wrap items-center gap-2.5 px-4 py-3`}
                    >
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={(e) =>
                          updateDeliverable(item.id, {
                            completed: e.target.checked,
                          })
                        }
                        aria-label={`Mark "${item.title}" complete`}
                        className="h-4 w-4 rounded border-white/25 bg-black accent-[#78B99A]"
                      />

                      <input
                        type="text"
                        value={item.category}
                        onChange={(e) =>
                          updateDeliverable(item.id, {
                            category: e.target.value,
                          })
                        }
                        aria-label="Deliverable category"
                        className="w-28 rounded-md border border-white/12 bg-black/35 px-2 py-0.5 text-[11px] font-medium text-[#D0D0D8] focus:border-[#FA3A5C]/55 focus:outline-none"
                      />

                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) =>
                          updateDeliverable(item.id, { title: e.target.value })
                        }
                        aria-label="Deliverable title"
                        className={`min-w-[180px] flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm hover:border-white/15 focus:border-[#FA3A5C]/55 focus:bg-black/35 focus:outline-none ${
                          item.completed
                            ? "text-[#787882] line-through"
                            : "text-[#F4F4F4]"
                        }`}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          updateDeliverable(item.id, {
                            status:
                              item.status === "confirmed" ? "tbd" : "confirmed",
                          })
                        }
                        title="Toggle Confirmed vs TBD status"
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                          item.status === "confirmed"
                            ? "border-[#78B99A]/35 bg-[#78B99A]/10 text-[#78B99A] hover:bg-[#78B99A]/20"
                            : "border-[#D9AE70]/35 bg-[#D9AE70]/10 text-[#D9AE70] hover:bg-[#D9AE70]/20"
                        }`}
                      >
                        {item.status === "confirmed" ? "Confirmed" : "TBD"}
                      </button>

                      {item.sourceQuote &&
                        !item.sourceQuote
                          .trim()
                          .startsWith("[Clarification") && (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveQuote(item.sourceQuote as string)
                            }
                            title={`Locate source quote: "${item.sourceQuote}"`}
                            className="rounded p-1 text-[#8E8E96] transition-colors hover:bg-white/10 hover:text-[#F4F4F4]"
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
                        className="rounded p-1 text-[#8E8E96] transition-colors hover:bg-[#D98282]/15 hover:text-[#D98282]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* TAB 6: CHANGE HISTORY */}
            {activeTab === "history" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History
                      className="h-4 w-4 text-[#FA3A5C]"
                      strokeWidth={1.75}
                    />
                    <h2 className="text-[15px] font-medium text-[#F4F4F4]">
                      Change History &amp; Clarification Rounds
                    </h2>
                  </div>
                  <span className="tabular-nums font-mono text-xs text-[#8E8E96]">
                    Round {roundNumber}
                  </span>
                </div>

                {clarificationRounds.length === 0 ? (
                  <div className={`${GLASS_INNER_CARD} p-5 text-xs text-[#9E9EA6]`}>
                    No clarification rounds submitted yet. Answer questions in
                    the{" "}
                    <button
                      type="button"
                      onClick={() => setActiveTab("questions")}
                      className="font-medium text-[#FA3A5C] underline underline-offset-4"
                    >
                      Clarification Questions
                    </button>{" "}
                    tab and refine the brief to build revision history.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {clarificationRounds.map((round) => (
                      <div
                        key={round.round}
                        className="rounded-xl border border-white/10 bg-[#18181C]/50 p-4"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#FA3A5C]">
                            Round {round.round}
                          </span>
                          <span className="font-mono text-[11px] text-[#8E8E96]">
                            {new Date(round.answeredAt).toLocaleString()}
                          </span>
                        </div>
                        <ul className="mt-3 space-y-2">
                          {round.items.map((qa, idx) => (
                            <li
                              key={idx}
                              className="rounded-lg border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs"
                            >
                              <p className="font-medium text-[#F4F4F4]">
                                Q: {qa.question}
                              </p>
                              <p className="mt-1 text-[#D98282]">
                                A: {qa.answer}
                              </p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 7: EXPORT & SHARE */}
            {activeTab === "export" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-medium text-[#F4F4F4]">
                      Export &amp; Share
                    </h2>
                    <p className="mt-1 text-xs text-[#9E9EA6]">
                      Copy the full structured brief as Markdown, download a
                      `.md` file, or copy client follow-up questions.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onCopyBrief}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FA3A5C] px-4 py-1.5 text-xs font-semibold text-[#F4F4F4] transition-colors hover:bg-[#FF5270]"
                    >
                      {briefCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                          Copied Brief
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Copy Brief (.md)
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onCopyQuestions}
                      disabled={brief.clientQuestions.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D98282]/35 bg-[#D98282]/10 px-3.5 py-1.5 text-xs font-medium text-[#D98282] transition-colors hover:bg-[#D98282]/20 disabled:opacity-40"
                    >
                      {questionsCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" strokeWidth={2} />
                          Questions Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Copy Client Email
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onDownloadMarkdown}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#18181C]/65 px-3.5 py-1.5 text-xs font-medium text-[#F4F4F4] transition-colors hover:border-[#FA3A5C]/50"
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Download .md
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#8E8E96]">
                    Markdown Preview
                  </span>
                  <pre className="max-h-[420px] overflow-auto rounded-xl border border-white/10 bg-black/45 p-4 font-mono text-[12px] leading-relaxed text-[#D0D0D8] whitespace-pre-wrap">
                    {markdownPreview}
                  </pre>
                </div>

                {brief.clientQuestions.length > 0 && (
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#8E8E96]">
                      Client Follow-Up Email Preview
                    </span>
                    <pre className="max-h-[260px] overflow-auto rounded-xl border border-white/10 bg-black/45 p-4 font-mono text-[12px] leading-relaxed text-[#D0D0D8] whitespace-pre-wrap">
                      {questionsEmailPreview}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Right Persistent Evidence Card: Original Client Request */}
          <aside
            aria-label="Original client request"
            className={`${GLASS_CARD} xl:sticky xl:top-[76px]`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />
            <div className="border-b border-white/10 px-5 py-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 rounded-lg border border-[#FA3A5C]/35 bg-[#221418] p-1.5 text-[#FA3A5C]">
                    <Quote className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium text-[#F4F4F4]">
                      Original Client Request
                    </h2>
                    <p className="mt-0.5 text-[11px] text-[#8E8E96]">
                      Unchanged source text · Click any requirement to trace
                      evidence
                    </p>
                  </div>
                </div>
                {activeQuote && (
                  <button
                    type="button"
                    onClick={() => setActiveQuote(null)}
                    className="shrink-0 text-[11px] font-medium text-[#FA3A5C] underline underline-offset-4 hover:text-[#F4F4F4]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="p-4">
              <blockquote className="max-h-[calc(100vh-210px)] overflow-y-auto rounded-xl border border-white/10 bg-black/40 p-4 font-mono text-[12px] leading-relaxed text-[#D0D0D8] whitespace-pre-wrap">
                {highlightedParts.map((part, index) =>
                  part.match ? (
                    <span
                      key={index}
                      ref={highlightRef}
                      className="rounded bg-[#FA3A5C]/20 px-1 py-0.5 text-[#D98282] ring-1 ring-[#FA3A5C]/60"
                    >
                      {part.text}
                    </span>
                  ) : (
                    <span key={index}>{part.text}</span>
                  )
                )}
              </blockquote>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
