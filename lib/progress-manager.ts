export type AgentLifecycleStatus =
  | "pending"
  | "waiting"
  | "running"
  | "completed"
  | "failed";

export interface AgentDefinition {
  id: string;
  order: number;
  name: string;
  description: string;
  weight: number; // Relative weight; normalized across all registered agents
  initialStatus?: AgentLifecycleStatus;
}

export interface AgentProgressState {
  id: string;
  order: number;
  name: string;
  description: string;
  weight: number;
  normalizedWeight: number;
  status: AgentLifecycleStatus;
  progress: number; // 0..100
  detail: string;
  errorMessage?: string;
}

export interface ProgressSnapshot {
  agents: AgentProgressState[];
  overallProgress: number; // 0..100
  allCompleted: boolean;
  hasFailed: boolean;
  activeAgentId: string | null;
  statusText: string;
}

export interface AgentProgressUpdate {
  agentId: string;
  status: AgentLifecycleStatus;
  progress?: number;
  detail?: string;
  errorMessage?: string;
}

export const BRIEF_WORKFLOW_AGENTS: readonly AgentDefinition[] = [
  {
    id: "goldfish",
    order: 1,
    name: "Goldfish Audit",
    description:
      "Separating confirmed requirements and exact quotes from unclear wording and missing decisions.",
    weight: 45,
    initialStatus: "pending",
  },
  {
    id: "elephant",
    order: 2,
    name: "Elephant Synthesizer",
    description:
      "Building your editable deliverables checklist and prioritized client questions using your saved rules.",
    weight: 55,
    initialStatus: "waiting",
  },
];

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Centralized progress state manager supporting any number of weighted agents.
 * Guarantees monotonic progress per agent, prevents duplicate updates, and
 * ensures overall progress hits 100% only when every agent is completed.
 */
export class WorkflowProgressManager {
  private agents: AgentProgressState[];
  private totalWeight: number;

  constructor(definitions: readonly AgentDefinition[]) {
    const positiveWeights = definitions.map((d) => Math.max(0, d.weight));
    const sum = positiveWeights.reduce((acc, w) => acc + w, 0);
    if (definitions.length === 0 || sum <= 0) {
      throw new Error(
        "WorkflowProgressManager requires at least one agent with positive weight."
      );
    }

    this.totalWeight = sum;
    this.agents = definitions
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((def) => {
        const w = Math.max(0, def.weight);
        return {
          id: def.id,
          order: def.order,
          name: def.name,
          description: def.description,
          weight: w,
          normalizedWeight: w / sum,
          status: def.initialStatus ?? "pending",
          progress: 0,
          detail:
            def.initialStatus === "waiting"
              ? "Waiting for previous stage"
              : "Queued",
        };
      });
  }

  /**
   * Apply a progress update for a single agent. Returns true if state changed,
   * or false if ignored as a duplicate, regression, or post-completion edit.
   */
  updateAgent(update: AgentProgressUpdate): boolean {
    const idx = this.agents.findIndex((a) => a.id === update.agentId);
    if (idx === -1) return false;

    const current = this.agents[idx];

    // Completed agents stay locked at 100%
    if (current.status === "completed") {
      return false;
    }

    // Failed agents remain failed unless explicitly reset
    if (current.status === "failed" && update.status !== "failed") {
      return false;
    }

    let nextProgress = current.progress;
    if (update.status === "completed") {
      nextProgress = 100;
    } else if (typeof update.progress === "number") {
      const clamped = clampPercent(update.progress);
      // Only completed agents can reach 100%; running/waiting cap at 99%
      const capped = update.status === "running" ? Math.min(99, clamped) : clamped;
      // Prevent progress regressions
      nextProgress = Math.max(current.progress, capped);
    }

    const nextDetail = update.detail ?? current.detail;
    const nextError =
      update.status === "failed"
        ? update.errorMessage ?? current.errorMessage ?? "Agent failed."
        : current.errorMessage;

    if (
      current.status === update.status &&
      current.progress === nextProgress &&
      current.detail === nextDetail &&
      current.errorMessage === nextError
    ) {
      return false;
    }

    const nextAgents = this.agents.slice();
    nextAgents[idx] = {
      ...current,
      status: update.status,
      progress: nextProgress,
      detail: nextDetail,
      errorMessage: nextError,
    };
    this.agents = nextAgents;
    return true;
  }

  getSnapshot(): ProgressSnapshot {
    const allCompleted = this.agents.every((a) => a.status === "completed");
    const hasFailed = this.agents.some((a) => a.status === "failed");

    const weightedSum = this.agents.reduce(
      (sum, agent) => sum + agent.normalizedWeight * agent.progress,
      0
    );

    const overallProgress = allCompleted
      ? 100
      : Math.min(99, Math.max(0, Math.round(weightedSum)));

    const activeAgent =
      this.agents.find((a) => a.status === "running") ??
      this.agents.find((a) => a.status === "failed") ??
      this.agents.find((a) => a.status !== "completed") ??
      null;

    let statusText = "Initializing workflow…";
    if (hasFailed) {
      const failed = this.agents.find((a) => a.status === "failed");
      statusText = failed
        ? `${failed.name} failed`
        : "Brief generation failed";
    } else if (allCompleted) {
      statusText = "All tasks completed";
    } else if (activeAgent && activeAgent.status === "running") {
      statusText = activeAgent.detail;
    }

    return {
      agents: this.agents.map((a) => ({ ...a })),
      overallProgress,
      allCompleted,
      hasFailed,
      activeAgentId: activeAgent?.id ?? null,
      statusText,
    };
  }
}
