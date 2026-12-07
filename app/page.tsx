"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  FileText,
  KeyRound,
} from "lucide-react";
import { BriefLoadingScreen } from "@/components/BriefLoadingScreen";
import { ElephantMemoryPanel } from "@/components/ElephantMemoryPanel";
import { PromptLanding } from "@/components/PromptLanding";
import { WorkspaceBriefView } from "@/components/WorkspaceBriefView";
import { briefToMarkdown, questionsToEmailText } from "@/lib/brief-utils";
import {
  BRIEF_WORKFLOW_AGENTS,
  WorkflowProgressManager,
  type ProgressSnapshot,
} from "@/lib/progress-manager";
import { DEFAULT_ELEPHANT_PREFERENCES } from "@/lib/samples";
import type { BriefStreamEvent } from "@/app/api/brief/route";
import type {
  BriefDocument,
  ClarificationRound,
  ElephantPreferences,
} from "@/types/brief";

const PREFS_STORAGE_KEY = "briefready.elephant.v1";
const DRAFT_STORAGE_KEY = "briefready.draft.v1";

type PageStage = "compose" | "loading" | "brief";

export default function BriefReadyPage() {
  const [stage, setStage] = useState<PageStage>("compose");
  const [requestText, setRequestText] = useState("");
  const [brief, setBrief] = useState<BriefDocument | null>(null);
  const [savedDraft, setSavedDraft] = useState<BriefDocument | null>(null);
  const [preferences, setPreferences] = useState<ElephantPreferences>(
    DEFAULT_ELEPHANT_PREFERENCES
  );
  const [showElephantMemory, setShowElephantMemory] = useState(false);

  const [progressSnapshot, setProgressSnapshot] = useState<ProgressSnapshot>(
    () => new WorkflowProgressManager(BRIEF_WORKFLOW_AGENTS).getSnapshot()
  );
  const [isRefining, setIsRefining] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [apiHealth, setApiHealth] = useState<{
    checked: boolean;
    configured: boolean;
    model: string;
  }>({ checked: false, configured: false, model: "gemini-3.5-flash-lite" });

  const [briefCopied, setBriefCopied] = useState(false);
  const [questionsCopied, setQuestionsCopied] = useState(false);

  function navigateStage(next: PageStage, updateHistory = true) {
    const apply = () => {
      setStage(next);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "instant" });
        if (updateHistory) {
          const targetHash = next === "brief" ? "#brief" : "#";
          if (window.location.hash !== targetHash) {
            window.history.pushState({ stage: next }, "", targetHash);
          }
        }
      }
    };

    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };
    if (
      typeof docWithVT.startViewTransition === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      docWithVT.startViewTransition(apply);
    } else {
      apply();
    }
  }

  // Restore Elephant Memory & offer previous draft without crowding landing page
  useEffect(() => {
    try {
      const savedPrefs = localStorage.getItem(PREFS_STORAGE_KEY);
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs) as Partial<ElephantPreferences>;
        setPreferences({
          roleStyle:
            parsed.roleStyle ?? DEFAULT_ELEPHANT_PREFERENCES.roleStyle,
          strictness:
            parsed.strictness ?? DEFAULT_ELEPHANT_PREFERENCES.strictness,
          briefTone:
            parsed.briefTone ?? DEFAULT_ELEPHANT_PREFERENCES.briefTone,
          customRules: Array.isArray(parsed.customRules)
            ? parsed.customRules
            : DEFAULT_ELEPHANT_PREFERENCES.customRules,
        });
      }

      const rawDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (rawDraft) {
        const parsedBrief = JSON.parse(rawDraft) as BriefDocument;
        if (parsedBrief?.originalRequest) {
          const normalized: BriefDocument = {
            ...parsedBrief,
            clarificationRounds: Array.isArray(parsedBrief.clarificationRounds)
              ? parsedBrief.clarificationRounds
              : [],
            agentNotes: {
              ...parsedBrief.agentNotes,
              round: parsedBrief.agentNotes?.round || 1,
            },
          };
          setSavedDraft(normalized);
          if (window.location.hash === "#brief") {
            setBrief(normalized);
            setRequestText(normalized.originalRequest);
            setStage("brief");
          }
        }
      }
    } catch {
      // Ignore corrupted local storage
    }
  }, []);

  // Support browser Back/Forward between prompt and brief pages
  useEffect(() => {
    function handlePopState() {
      if (window.location.hash === "#brief" && (brief || savedDraft)) {
        if (!brief && savedDraft) {
          setBrief(savedDraft);
          setRequestText(savedDraft.originalRequest);
        }
        setStage("brief");
      } else {
        setStage("compose");
      }
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [brief, savedDraft]);

  // Persist Elephant preferences
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage quota issues
    }
  }, [preferences]);

  // Persist active edited draft
  useEffect(() => {
    try {
      if (brief) {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(brief));
        setSavedDraft(brief);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [brief]);

  // Check API key health on mount
  useEffect(() => {
    let cancelled = false;
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { configured?: boolean; model?: string }) => {
        if (!cancelled) {
          setApiHealth({
            checked: true,
            configured: Boolean(data.configured),
            model: data.model || "gemini-3.5-flash-lite",
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiHealth((prev) => ({ ...prev, checked: true }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function runBriefGeneration(
    sourceText: string,
    clarificationRounds: ClarificationRound[],
    refining: boolean
  ) {
    const progressManager = new WorkflowProgressManager(BRIEF_WORKFLOW_AGENTS);
    setErrorMessage(null);
    setShowElephantMemory(false);
    setIsRefining(refining);
    setProgressSnapshot(progressManager.getSnapshot());
    navigateStage("loading", false);

    try {
      const response = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestText: sourceText,
          preferences,
          clarificationRounds,
        }),
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          errPayload?.error || "Could not generate brief. Please try again."
        );
      }

      if (!response.body) {
        throw new Error("Streaming response unavailable.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let generatedBrief: BriefDocument | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (value) {
          buffer += decoder.decode(value, { stream: !done });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue;

            let event: BriefStreamEvent;
            try {
              event = JSON.parse(line) as BriefStreamEvent;
            } catch {
              throw new Error(
                "Received an incomplete response segment from the server. Please try again."
              );
            }
            if (event.type === "progress") {
              if (progressManager.updateAgent(event.update)) {
                setProgressSnapshot(progressManager.getSnapshot());
              }
            } else if (event.type === "complete") {
              generatedBrief = event.brief;
            } else if (event.type === "error") {
              throw new Error(event.error);
            }
          }
        }
        if (done) break;
      }

      const trailing = buffer.trim();
      if (trailing) {
        let event: BriefStreamEvent;
        try {
          event = JSON.parse(trailing) as BriefStreamEvent;
        } catch {
          throw new Error(
            "Server response stream ended early with an incomplete JSON segment. Please try again."
          );
        }
        if (event.type === "progress") {
          if (progressManager.updateAgent(event.update)) {
            setProgressSnapshot(progressManager.getSnapshot());
          }
        } else if (event.type === "complete") {
          generatedBrief = event.brief;
        } else if (event.type === "error") {
          throw new Error(event.error);
        }
      }

      if (!generatedBrief) {
        throw new Error("Brief generation finished without a brief payload.");
      }

      setProgressSnapshot(progressManager.getSnapshot());
      // Brief pause so the 100% completed state renders cleanly before transitioning
      await new Promise((resolve) => window.setTimeout(resolve, 420));

      setBrief(generatedBrief);
      setSavedDraft(generatedBrief);
      navigateStage("brief");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unexpected error generating brief.";
      const snap = progressManager.getSnapshot();
      if (!snap.hasFailed && snap.activeAgentId) {
        progressManager.updateAgent({
          agentId: snap.activeAgentId,
          status: "failed",
          errorMessage: msg,
          detail: msg,
        });
        setProgressSnapshot(progressManager.getSnapshot());
      }
      setErrorMessage(msg);
      navigateStage(refining && brief ? "brief" : "compose", false);
    } finally {
      setIsRefining(false);
    }
  }

  async function handleGenerate() {
    if (!requestText.trim() || stage === "loading") return;
    await runBriefGeneration(requestText, [], false);
  }

  async function handleSubmitAnswers() {
    if (!brief || stage === "loading") return;

    const answeredItems = brief.clientQuestions
      .filter((q) => (q.answer || "").trim().length > 0)
      .map((q) => ({
        question: q.question.trim(),
        answer: (q.answer || "").trim(),
        linkedTo: q.linkedTo,
      }));

    if (answeredItems.length === 0) return;

    const existingRounds = brief.clarificationRounds || [];
    const nextRound: ClarificationRound = {
      round: existingRounds.length + 1,
      answeredAt: new Date().toISOString(),
      items: answeredItems,
    };

    const source = brief.originalRequest || requestText;
    await runBriefGeneration(source, [...existingRounds, nextRound], true);
  }

  function handleBackToPrompt() {
    setErrorMessage(null);
    navigateStage("compose");
  }

  function handleResumeDraft() {
    if (!savedDraft) return;
    setBrief(savedDraft);
    setRequestText(savedDraft.originalRequest);
    setErrorMessage(null);
    navigateStage("brief");
  }

  async function handleCopyFullBrief() {
    if (!brief) return;
    const md = briefToMarkdown(brief);
    await navigator.clipboard.writeText(md);
    setBriefCopied(true);
    window.setTimeout(() => setBriefCopied(false), 2000);
  }

  async function handleCopyQuestions() {
    if (!brief) return;
    const text = questionsToEmailText(brief);
    await navigator.clipboard.writeText(text);
    setQuestionsCopied(true);
    window.setTimeout(() => setQuestionsCopied(false), 2000);
  }

  function handleDownloadMarkdown() {
    if (!brief) return;
    const md = briefToMarkdown(brief);
    const slug = (brief.projectTitle || "project-brief")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${slug || "project-brief"}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const isWorkspaceStage = stage === "brief" && Boolean(brief);

  return (
    <div className="min-h-screen bg-[#0B0C0C] text-[#F4F4F4]">
      {/* Minimal Top Bar (hidden on Workspace view, which renders its own sidebar + top breadcrumb bar) */}
      {!isWorkspaceStage && (
        <header
          className={`sticky top-0 z-20 transition-colors ${
            stage === "compose"
              ? "border-b border-transparent bg-[#0B0C0C]/40 backdrop-blur-md"
              : "border-b border-white/10 bg-[#0B0C0C]/85 backdrop-blur-xl"
          }`}
        >
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <FileText
                  className="h-4 w-4 text-[#FA3A5C]"
                  strokeWidth={1.75}
                />
                <h1 className="font-serif text-base font-semibold tracking-[-0.01em] text-[#F4F4F4] sm:text-lg">
                  BriefReady
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {apiHealth.checked && !apiHealth.configured && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FA3A5C]/45 bg-[#FA3A5C]/12 px-2.5 py-1 text-xs font-medium text-[#FF7A91]">
                  <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} />
                  API Key Needed
                </span>
              )}

              {stage !== "loading" && (
                <button
                  type="button"
                  onClick={() => setShowElephantMemory((prev) => !prev)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium backdrop-blur-md transition-colors ${
                    showElephantMemory
                      ? "border-[#FA3A5C]/55 bg-[#FA3A5C]/15 text-[#F4F4F4]"
                      : "border-white/12 bg-[#18181C]/75 text-[#D6D6DC] hover:border-[#FA3A5C]/50 hover:text-[#F4F4F4]"
                  }`}
                >
                  <Bookmark
                    className="h-3.5 w-3.5 text-[#FA3A5C]"
                    strokeWidth={1.75}
                  />
                  <span className="tabular-nums">
                    Context Vault ({preferences.customRules.length})
                  </span>
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Optional Setup / Error Notices */}
      {(errorMessage || (apiHealth.checked && !apiHealth.configured)) && (
        <div className="relative z-20 mx-auto max-w-[840px] space-y-3 px-4 pt-5 sm:px-6">
          {apiHealth.checked && !apiHealth.configured && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#18181C]/90 px-4 py-3 text-xs text-[#D9AE70] backdrop-blur-xl"
            >
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#D9AE70]" />
              <div>
                <p className="font-medium text-[#F4F4F4]">
                  One quick setup step: add your Google AI Studio key
                </p>
                <p className="mt-0.5 leading-relaxed text-[#C8C8D0]">
                  Open{" "}
                  <code className="rounded bg-[#0B0C0C] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#F4F4F4]">
                    briefready/.env.local
                  </code>
                  , paste your key after{" "}
                  <code className="rounded bg-[#0B0C0C] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#F4F4F4]">
                    GEMINI_API_KEY=
                  </code>
                  , and restart the server.
                </p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#18181C]/95 px-4 py-3 text-xs text-[#D98282] backdrop-blur-xl"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D98282]" />
              <div className="space-y-0.5">
                <p className="font-medium text-[#F4F4F4]">
                  Could not generate brief
                </p>
                <p className="text-[#D98282]">{errorMessage}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {showElephantMemory && (
        <ElephantMemoryPanel
          preferences={preferences}
          onChange={setPreferences}
          onClose={() => setShowElephantMemory(false)}
        />
      )}

      {/* Stage-based View */}
      <main>
        {stage === "compose" && (
          <PromptLanding
            requestText={requestText}
            onChangeRequest={setRequestText}
            onGenerate={handleGenerate}
            resumeDraftTitle={savedDraft ? savedDraft.projectTitle : null}
            onResumeDraft={handleResumeDraft}
          />
        )}

        {stage === "loading" && (
          <BriefLoadingScreen
            progress={progressSnapshot}
            requestPreview={
              isRefining && brief ? brief.originalRequest : requestText
            }
            isRefining={isRefining}
          />
        )}

        {stage === "brief" && brief && (
          <WorkspaceBriefView
            brief={brief}
            onChangeBrief={setBrief}
            onBackToHome={handleBackToPrompt}
            onCopyBrief={handleCopyFullBrief}
            briefCopied={briefCopied}
            onDownloadMarkdown={handleDownloadMarkdown}
            onCopyQuestions={handleCopyQuestions}
            questionsCopied={questionsCopied}
            onSubmitAnswers={handleSubmitAnswers}
            onAnalyzeNewRequest={(nextText) => {
              setRequestText(nextText);
              void runBriefGeneration(nextText, [], false);
            }}
            isGenerating={false}
            strictness={preferences.strictness}
            onToggleStrictness={() =>
              setPreferences((prev) => ({
                ...prev,
                strictness:
                  prev.strictness === "strict" ? "balanced" : "strict",
              }))
            }
            customRulesCount={preferences.customRules.length}
            showContextVault={showElephantMemory}
            onToggleContextVault={() =>
              setShowElephantMemory((prev) => !prev)
            }
          />
        )}
      </main>
    </div>
  );
}
