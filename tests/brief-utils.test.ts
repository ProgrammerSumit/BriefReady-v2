import assert from "node:assert/strict";
import { test } from "node:test";
import {
  briefToMarkdown,
  findExactSubstring,
  questionsToEmailText,
} from "../lib/brief-utils.ts";
import type { BriefDocument } from "../types/brief.ts";

test("findExactSubstring recovers exact casing from original request", () => {
  const original = "We want a Fresh Modern Website for Hearth & Crumb Bakery.";
  const match = findExactSubstring(original, "fresh modern website");
  assert.equal(match, "Fresh Modern Website");
});

test("briefToMarkdown includes original quote, clarifications, separated sections, checklist, and questions", () => {
  const sample: BriefDocument = {
    projectTitle: "Hearth & Crumb Pre-Order Site",
    executiveSummary: "Website for browsing pastries and weekend pre-orders.",
    originalRequest: "Line one\nLine two",
    clarificationRounds: [
      {
        round: 1,
        answeredAt: "2026-12-05T18:05:00Z",
        items: [
          {
            question: "Should customers pay online or at pickup?",
            answer: "Customers will pay at pickup only.",
          },
        ],
      },
    ],
    confirmedRequirements: [
      {
        id: "r1",
        title: "Daily pastry catalog",
        detail: "Visitors can browse pastries and see prices.",
        quote: "browse our daily pastries, see prices",
      },
    ],
    unclearWording: [
      {
        id: "u1",
        phrase: "super simple and fast",
        quote: "super simple and fast",
        ambiguity: "No pickup slot limit specified.",
        clarificationNeeded: "Confirm pickup time window rules.",
      },
    ],
    missingDecisions: [
      {
        id: "m1",
        topic: "Pickup slot capacity",
        whyItMatters: "Prevents overbooking on busy weekends.",
        suggestedOptions: "Fixed 30-minute slots vs. open window",
      },
    ],
    deliverables: [
      {
        id: "d1",
        title: "Pastry catalog & pricing view",
        category: "Frontend",
        status: "confirmed",
        completed: true,
      },
      {
        id: "d2",
        title: "Pickup slot scheduler",
        category: "Backend & Data",
        status: "tbd",
        completed: false,
      },
    ],
    clientQuestions: [
      {
        id: "q1",
        question: "Do you want 30-minute pickup slots or an open window?",
        priority: "high",
        linkedTo: "Pickup slot capacity",
        reason: "Shapes the pre-order form.",
        answer: "",
      },
    ],
    agentNotes: {
      goldfishAuditSummary: "1 confirmed, 1 unclear, 1 missing.",
      elephantAppliedPreferences: ["Client-friendly tone"],
      modelUsed: "gemini-3.5-flash-lite",
      generatedAt: "2026-12-05T18:00:00Z",
      round: 2,
    },
  };

  const md = briefToMarkdown(sample);
  assert.match(md, /# Hearth & Crumb Pre-Order Site/);
  assert.match(md, /> Line one\n> Line two/);
  assert.match(md, /## Client Clarifications \(Answered\)/);
  assert.match(md, /Customers will pay at pickup only\./);
  assert.match(md, /## Confirmed Requirements/);
  assert.match(md, /## Unclear Wording/);
  assert.match(md, /## Missing Decisions/);
  assert.match(md, /- \[x\] \*\*\[Frontend\]\*\* Pastry catalog & pricing view/);
  assert.match(
    md,
    /- \[ \] \*\*\[Backend & Data\]\*\* Pickup slot scheduler _\(TBD\)_/
  );
  assert.match(md, /1\. \[High Priority\] Do you want 30-minute pickup slots/);

  const email = questionsToEmailText(sample);
  assert.match(email, /Subject: Quick clarifications for Hearth & Crumb/);
  assert.match(email, /1\. Do you want 30-minute pickup slots/);
});
