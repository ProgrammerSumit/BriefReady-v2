"use client";

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
} from "lucide-react";
import type {
  AgentLifecycleStatus,
  AgentProgressState,
  ProgressSnapshot,
} from "@/lib/progress-manager";

interface BriefLoadingScreenProps {
  progress: ProgressSnapshot;
  requestPreview: string;
  isRefining: boolean;
}

const STATUS_LABELS: Record<AgentLifecycleStatus, string> = {
  pending: "Pending",
  waiting: "Pending",
  running: "In progress",
  completed: "Confirmed",
  failed: "Needs attention",
};

function getAgentIndicatorClasses(status: AgentLifecycleStatus) {
  switch (status) {
    case "completed":
      // Muted sage green — #78B99A (indicators only)
      return {
        card: "border-white/12 bg-[#18181C]/65",
        title: "text-[#F4F4F4]",
        icon: "text-[#78B99A]",
        badge: "border-[#78B99A]/35 bg-[#78B99A]/10 text-[#78B99A]",
        percent: "text-[#78B99A]",
        bar: "bg-[#78B99A]",
        body: "text-[#B6B6C0]",
      };
    case "running":
      // Soft lavender — #A99AE0 (indicators only)
      return {
        card: "border-white/16 bg-[#18181C]/80",
        title: "text-[#F4F4F4]",
        icon: "text-[#A99AE0]",
        badge: "border-[#A99AE0]/35 bg-[#A99AE0]/10 text-[#A99AE0]",
        percent: "text-[#A99AE0]",
        bar: "bg-[#A99AE0]",
        body: "text-[#C8C8D2]",
      };
    case "failed":
      // Muted coral — #D98282 (indicators only)
      return {
        card: "border-white/12 bg-[#18181C]/65",
        title: "text-[#F4F4F4]",
        icon: "text-[#D98282]",
        badge: "border-[#D98282]/35 bg-[#D98282]/10 text-[#D98282]",
        percent: "text-[#D98282]",
        bar: "bg-[#D98282]",
        body: "text-[#C8C8D2]",
      };
    case "waiting":
    case "pending":
    default:
      // Muted amber — #D9AE70 (indicators only)
      return {
        card: "border-white/10 bg-transparent",
        title: "text-[#9E9EA6]",
        icon: "text-[#D9AE70]",
        badge: "border-[#D9AE70]/35 bg-[#D9AE70]/10 text-[#D9AE70]",
        percent: "text-[#D9AE70]",
        bar: "bg-[#D9AE70]",
        body: "text-[#8E8E96]",
      };
  }
}

function renderAgentIcon(agent: AgentProgressState, iconClass: string) {
  if (agent.status === "completed") {
    return (
      <CheckCircle2
        className={`h-4 w-4 shrink-0 ${iconClass}`}
        strokeWidth={1.75}
      />
    );
  }
  if (agent.status === "failed") {
    return (
      <AlertCircle
        className={`h-4 w-4 shrink-0 ${iconClass}`}
        strokeWidth={1.75}
      />
    );
  }
  if (agent.status === "running") {
    return (
      <Loader2
        className={`h-4 w-4 shrink-0 animate-spin ${iconClass}`}
        strokeWidth={1.75}
      />
    );
  }
  if (agent.status === "waiting") {
    return (
      <Clock className={`h-4 w-4 shrink-0 ${iconClass}`} strokeWidth={1.75} />
    );
  }
  return (
    <Layers className={`h-4 w-4 shrink-0 ${iconClass}`} strokeWidth={1.75} />
  );
}

export function BriefLoadingScreen({
  progress,
  requestPreview,
  isRefining,
}: BriefLoadingScreenProps) {
  const excerpt =
    requestPreview.trim().length > 220
      ? `${requestPreview.trim().slice(0, 220)}…`
      : requestPreview.trim();

  const activeAgent =
    progress.agents.find((a) => a.id === progress.activeAgentId) ?? null;

  let mainHeading = "Auditing request with zero assumptions";
  if (progress.hasFailed) {
    mainHeading = "Could not complete brief generation";
  } else if (progress.allCompleted) {
    mainHeading = "All tasks completed successfully";
  } else if (activeAgent?.id === "elephant") {
    mainHeading = "Applying Elephant Memory & structuring brief";
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-page-arrive mx-auto flex min-h-[calc(100vh-84px)] max-w-[560px] flex-col justify-center px-4 pb-16 pt-8 sm:px-6"
    >
      <div className="rounded-2xl border border-white/10 bg-[#18181C]/75 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl sm:p-8">
        {/* Header with Top-Right Overall Percentage */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-[#9E9EA6]">
              {progress.allCompleted ? (
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-[#78B99A]"
                  strokeWidth={1.75}
                />
              ) : progress.hasFailed ? (
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0 text-[#D98282]"
                  strokeWidth={1.75}
                />
              ) : (
                <Loader2
                  className="h-3.5 w-3.5 shrink-0 animate-spin text-[#A99AE0]"
                  strokeWidth={1.75}
                />
              )}
              <span>
                {progress.allCompleted
                  ? "Opening your generated brief…"
                  : isRefining
                    ? "Refining brief with your answers…"
                    : "Drafting your project brief…"}
              </span>
            </div>

            <h2 className="mt-2.5 font-serif text-[22px] font-semibold leading-snug tracking-[-0.015em] text-[#F4F4F4] sm:text-2xl">
              {mainHeading}
            </h2>
          </div>

          <div className="shrink-0 text-right">
            <span
              aria-label={`Overall progress ${progress.overallProgress}%`}
              className={`tabular-nums font-mono text-lg font-medium ${
                progress.allCompleted
                  ? "text-[#78B99A]"
                  : progress.hasFailed
                    ? "text-[#D98282]"
                    : "text-[#A99AE0]"
              }`}
            >
              {progress.overallProgress}%
            </span>
            <span className="block text-[11px] text-[#8E8E96]">Overall</span>
          </div>
        </div>

        {/* Dynamic Overall Progress Bar */}
        <div className="mt-4">
          <div
            role="progressbar"
            aria-valuenow={progress.overallProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall brief generation progress"
            className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-300 ease-out ${
                progress.allCompleted
                  ? "bg-[#78B99A]"
                  : progress.hasFailed
                    ? "bg-[#D98282]"
                    : "bg-[#A99AE0]"
              }`}
              style={{ width: `${progress.overallProgress}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-[#8E8E96]">
            {progress.statusText}
          </p>
        </div>

        {/* Individual Agent Progress Cards */}
        <div className="mt-5 space-y-3">
          {progress.agents.map((agent) => {
            const styles = getAgentIndicatorClasses(agent.status);
            return (
              <div
                key={agent.id}
                className={`rounded-xl border px-3.5 py-3 transition-colors ${styles.card}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {renderAgentIcon(agent, styles.icon)}
                    <p
                      className={`truncate text-[13px] font-medium ${styles.title}`}
                    >
                      {String(agent.order).padStart(2, "0")} / {agent.name}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${styles.badge}`}
                    >
                      {STATUS_LABELS[agent.status]}
                    </span>
                    <span
                      className={`tabular-nums w-9 text-right font-mono text-xs font-medium ${styles.percent}`}
                    >
                      {agent.progress}%
                    </span>
                  </div>
                </div>

                <p className={`mt-1.5 text-[12px] leading-relaxed ${styles.body}`}>
                  {agent.status === "failed" && agent.errorMessage
                    ? agent.errorMessage
                    : agent.status === "running" || agent.status === "waiting"
                      ? agent.detail
                      : agent.description}
                </p>

                <div
                  role="progressbar"
                  aria-valuenow={agent.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${agent.name} progress`}
                  className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-black/40"
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ease-out ${styles.bar}`}
                    style={{ width: `${agent.progress}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {excerpt && (
          <blockquote className="mt-6 border-t border-white/10 pt-4 font-mono text-[12px] leading-relaxed text-[#9E9EA6]">
            &ldquo;{excerpt}&rdquo;
          </blockquote>
        )}
      </div>
    </div>
  );
}
