import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BRIEF_WORKFLOW_AGENTS,
  WorkflowProgressManager,
} from "../lib/progress-manager.ts";

test("WorkflowProgressManager initializes at 0% and calculates weighted progress", () => {
  const manager = new WorkflowProgressManager(BRIEF_WORKFLOW_AGENTS);
  let snap = manager.getSnapshot();
  assert.equal(snap.overallProgress, 0);
  assert.equal(snap.allCompleted, false);

  // Goldfish weight is 45 out of 100 -> at 50% progress, overall is 23%
  assert.equal(
    manager.updateAgent({
      agentId: "goldfish",
      status: "running",
      progress: 50,
      detail: "Auditing",
    }),
    true
  );
  snap = manager.getSnapshot();
  assert.equal(snap.overallProgress, 23);

  // Goldfish completes -> 45% overall
  manager.updateAgent({
    agentId: "goldfish",
    status: "completed",
    progress: 100,
    detail: "Done",
  });
  snap = manager.getSnapshot();
  assert.equal(snap.overallProgress, 45);
  assert.equal(snap.allCompleted, false);

  // Elephant running at 99% -> overall never reaches 100% until completed
  manager.updateAgent({
    agentId: "elephant",
    status: "running",
    progress: 100, // should cap at 99 while running
    detail: "Almost done",
  });
  snap = manager.getSnapshot();
  assert.equal(snap.agents[1].progress, 99);
  assert.equal(snap.overallProgress, 99);
  assert.equal(snap.allCompleted, false);

  // Elephant completes -> 100% overall
  manager.updateAgent({
    agentId: "elephant",
    status: "completed",
    progress: 100,
    detail: "Brief ready",
  });
  snap = manager.getSnapshot();
  assert.equal(snap.overallProgress, 100);
  assert.equal(snap.allCompleted, true);
});

test("WorkflowProgressManager prevents regressions, duplicate updates, and post-completion edits", () => {
  const manager = new WorkflowProgressManager(BRIEF_WORKFLOW_AGENTS);

  assert.equal(
    manager.updateAgent({
      agentId: "goldfish",
      status: "running",
      progress: 40,
      detail: "Streaming",
    }),
    true
  );

  // Duplicate event ignored
  assert.equal(
    manager.updateAgent({
      agentId: "goldfish",
      status: "running",
      progress: 40,
      detail: "Streaming",
    }),
    false
  );

  // Regression ignored (progress stays 40)
  manager.updateAgent({
    agentId: "goldfish",
    status: "running",
    progress: 20,
    detail: "Streaming",
  });
  assert.equal(manager.getSnapshot().agents[0].progress, 40);

  // Complete and lock at 100%
  manager.updateAgent({
    agentId: "goldfish",
    status: "completed",
  });
  assert.equal(
    manager.updateAgent({
      agentId: "goldfish",
      status: "running",
      progress: 50,
    }),
    false
  );
  assert.equal(manager.getSnapshot().agents[0].status, "completed");
  assert.equal(manager.getSnapshot().agents[0].progress, 100);
});

test("WorkflowProgressManager supports 3+ agents and Failed states accurately", () => {
  const manager = new WorkflowProgressManager([
    { id: "a", order: 1, name: "A", description: "A", weight: 20 },
    { id: "b", order: 2, name: "B", description: "B", weight: 30 },
    { id: "c", order: 3, name: "C", description: "C", weight: 50 },
  ]);

  manager.updateAgent({ agentId: "a", status: "completed" });
  manager.updateAgent({
    agentId: "b",
    status: "failed",
    progress: 60,
    errorMessage: "Quota exceeded",
  });

  const snap = manager.getSnapshot();
  assert.equal(snap.hasFailed, true);
  assert.equal(snap.allCompleted, false);
  // 0.2*100 + 0.3*60 + 0.5*0 = 38
  assert.equal(snap.overallProgress, 38);
  assert.equal(snap.agents[1].status, "failed");
  assert.equal(snap.agents[2].status, "pending");
});
