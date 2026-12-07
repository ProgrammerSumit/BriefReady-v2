export type RoleStyle =
  | "product-studio"
  | "freelance-dev"
  | "agency-lead"
  | "student-builder";

export type StrictnessMode = "strict" | "balanced";

export type BriefTone = "direct" | "client-friendly" | "technical";

export interface ElephantPreferences {
  roleStyle: RoleStyle;
  strictness: StrictnessMode;
  briefTone: BriefTone;
  customRules: string[];
}

export interface ConfirmedRequirement {
  id: string;
  title: string;
  detail: string;
  quote: string;
}

export interface UnclearWording {
  id: string;
  phrase: string;
  quote: string;
  ambiguity: string;
  clarificationNeeded: string;
}

export interface MissingDecision {
  id: string;
  topic: string;
  whyItMatters: string;
  suggestedOptions: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  category: string;
  status: "confirmed" | "tbd";
  completed: boolean;
  sourceQuote?: string;
}

export interface ClientQuestion {
  id: string;
  question: string;
  priority: "high" | "medium";
  linkedTo: string;
  reason: string;
  answer?: string;
}

export interface ClarificationQA {
  question: string;
  answer: string;
  linkedTo?: string;
}

export interface ClarificationRound {
  round: number;
  answeredAt: string;
  items: ClarificationQA[];
}

export interface AgentNotes {
  goldfishAuditSummary: string;
  elephantAppliedPreferences: string[];
  modelUsed: string;
  generatedAt: string;
  round: number;
}

export interface BriefDocument {
  projectTitle: string;
  executiveSummary: string;
  originalRequest: string;
  confirmedRequirements: ConfirmedRequirement[];
  unclearWording: UnclearWording[];
  missingDecisions: MissingDecision[];
  deliverables: DeliverableItem[];
  clientQuestions: ClientQuestion[];
  clarificationRounds: ClarificationRound[];
  agentNotes: AgentNotes;
}

export interface SampleRequest {
  id: string;
  label: string;
  context: string;
  text: string;
}
