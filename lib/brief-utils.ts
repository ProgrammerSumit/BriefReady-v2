import type { BriefDocument } from "@/types/brief";

export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function findExactSubstring(
  originalText: string,
  candidateQuote: string
): string {
  const trimmed = candidateQuote.trim();
  if (!trimmed) return "";

  if (originalText.includes(trimmed)) {
    return trimmed;
  }

  const lowerOriginal = originalText.toLowerCase();
  const lowerCandidate = trimmed.toLowerCase();
  const directIdx = lowerOriginal.indexOf(lowerCandidate);
  if (directIdx !== -1) {
    return originalText.slice(directIdx, directIdx + trimmed.length);
  }

  // Fallback: match ignoring collapsed whitespace differences
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const escaped = words.map((w) =>
      w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    );
    const pattern = new RegExp(escaped.join("\\s+"), "i");
    const match = originalText.match(pattern);
    if (match?.[0]) {
      return match[0];
    }
  }

  return trimmed;
}

export function briefToMarkdown(brief: BriefDocument): string {
  const lines: string[] = [];

  lines.push(`# ${brief.projectTitle || "Project Brief"}`);
  lines.push("");
  if (brief.executiveSummary.trim()) {
    lines.push(brief.executiveSummary.trim());
    lines.push("");
  }

  lines.push("## Original Request (Quoted)");
  lines.push("");
  const quotedLines = brief.originalRequest
    .trim()
    .split(/\r?\n/)
    .map((line) => `> ${line}`);
  lines.push(...quotedLines);
  lines.push("");

  if (brief.clarificationRounds && brief.clarificationRounds.length > 0) {
    lines.push("## Client Clarifications (Answered)");
    lines.push("");
    for (const round of brief.clarificationRounds) {
      lines.push(`### Round ${round.round}`);
      for (const qa of round.items) {
        lines.push(`- **Q:** ${qa.question}`);
        lines.push(`  - **A:** ${qa.answer}`);
      }
      lines.push("");
    }
  }

  lines.push("## Confirmed Requirements");
  lines.push("");
  if (brief.confirmedRequirements.length === 0) {
    lines.push("_No explicitly confirmed requirements recorded yet._");
  } else {
    for (const item of brief.confirmedRequirements) {
      lines.push(`- **${item.title}**: ${item.detail}`);
      if (item.quote.trim()) {
        lines.push(`  - Source quote: "${item.quote.trim()}"`);
      }
    }
  }
  lines.push("");

  lines.push("## Unclear Wording");
  lines.push("");
  if (brief.unclearWording.length === 0) {
    lines.push("_No unclear wording flagged._");
  } else {
    for (const item of brief.unclearWording) {
      lines.push(`- **"${item.phrase}"**`);
      lines.push(`  - Why unclear: ${item.ambiguity}`);
      lines.push(`  - Needs clarification: ${item.clarificationNeeded}`);
      if (item.quote.trim() && item.quote.trim() !== item.phrase.trim()) {
        lines.push(`  - Source quote: "${item.quote.trim()}"`);
      }
    }
  }
  lines.push("");

  lines.push("## Missing Decisions");
  lines.push("");
  if (brief.missingDecisions.length === 0) {
    lines.push("_No missing decisions flagged._");
  } else {
    for (const item of brief.missingDecisions) {
      lines.push(`- **${item.topic}**: ${item.whyItMatters}`);
      if (item.suggestedOptions.trim()) {
        lines.push(`  - Decision options: ${item.suggestedOptions}`);
      }
    }
  }
  lines.push("");

  lines.push("## Deliverables Checklist");
  lines.push("");
  if (brief.deliverables.length === 0) {
    lines.push("_No deliverables listed yet._");
  } else {
    for (const item of brief.deliverables) {
      const box = item.completed ? "x" : " ";
      const statusLabel = item.status === "tbd" ? " _(TBD)_" : "";
      lines.push(
        `- [${box}] **[${item.category}]** ${item.title}${statusLabel}`
      );
    }
  }
  lines.push("");

  lines.push("## Questions for the Client");
  lines.push("");
  if (brief.clientQuestions.length === 0) {
    lines.push("_No open questions remaining._");
  } else {
    brief.clientQuestions.forEach((item, index) => {
      const tag = item.priority === "high" ? "[High Priority] " : "";
      lines.push(`${index + 1}. ${tag}${item.question}`);
      if (item.reason.trim()) {
        lines.push(`   - Context: ${item.reason}`);
      }
      if (item.answer?.trim()) {
        lines.push(`   - Answer: ${item.answer.trim()}`);
      }
    });
  }

  return lines.join("\n").trim() + "\n";
}

export function questionsToEmailText(brief: BriefDocument): string {
  const lines: string[] = [];
  lines.push(
    `Subject: Quick clarifications for ${brief.projectTitle || "your project"}`
  );
  lines.push("");
  lines.push("Hi there,");
  lines.push("");
  lines.push(
    "Thanks for sharing your project details! Before we lock in the plan, could you clarify a few quick items?"
  );
  lines.push("");

  brief.clientQuestions.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${q.question}`);
  });

  lines.push("");
  lines.push(
    "Once we have these answers, we can finalize the deliverables and next steps."
  );
  return lines.join("\n");
}
