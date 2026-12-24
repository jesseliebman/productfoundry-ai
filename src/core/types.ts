export type Kind = "evidence" | "assumption" | "hypothesis";
export type SourceType = "observation" | "opinion" | "estimate" | "none";
export type Fit = "strong" | "partial" | "weak";
export type Level = "low" | "medium" | "high";

export interface Statement {
  id: string;
  text: string;
  kind: Kind; // scenario ground truth (used for tests and the AI suggestion baseline only)
  sourceType: SourceType;
  source: string;
  aiSuggestion: Kind; // what the simulated AI suggests
  aiNote: string;
}

export interface Framing {
  id: string;
  statement: string;
  why: string;
  supports: string[]; // statement ids offered as supporting evidence
  reliesOn: string[]; // assumption/hypothesis ids
}

export interface Risk {
  id: string;
  text: string;
  mitigation: string;
}

export interface Criterion {
  id: string;
  given: string;
  when: string;
  then: string;
}

export interface RequirementDraft {
  id: string;
  title: string;
  text: string;
  evidence: string[];
  feature: string;
  criteria: Criterion[];
}

export interface Option {
  id: string;
  name: string;
  summary: string;
  benefits: string[];
  costs: string[];
  effort: Level;
  reach: Level;
  fit: Record<string, Fit>; // by framing id
  reliesOn: string[];
  risks: Risk[];
  requirements: RequirementDraft[];
}

export interface Scenario {
  product: string;
  brief: string;
  statements: Statement[];
  framings: Framing[];
  options: Option[];
}

/* ---------- visitor state ---------- */
export type Disposition = "validate" | "accept-risk";
export type ReviewStatus = "accepted" | "modified" | "rejected";

export interface Review {
  status: ReviewStatus;
  text?: string;
  reason?: string;
}

/**
 * Where a value came from. The first version asks for every value, so there everything is the visitor's.
 * The new design fills most of them in, and has to say so.
 */
export type Source = "you" | "demo" | "ai" | "unreviewed" | "unverified";

export interface State {
  classifications: Record<string, Kind>;
  problem: { framingId: string | null; statement: string; cited: string[]; rationale: string };
  dispositions: Record<string, Disposition>;
  /** `how` is set only where a reason can be either typed or picked from a list. */
  decision: { optionId: string | null; rationale: string; how?: "typed" | "pressed" };
  reviews: Record<string, Review>;
  verified: Record<string, boolean>;
  riskActions: Record<string, "mitigate" | "accept">;
  /** Values nobody chose, by key (see `KEY` in flow.ts). Absent in the first version. A person setting a value takes its key out. */
  filled?: Record<string, true>;
}

export type CheckStatus = "pass" | "warn" | "fail";
export interface Check {
  code: string;
  status: CheckStatus;
  title: string;
  message: string;
  step: number;
  /** What the check rests on. Set only when some values were filled in. */
  source?: Source;
}

export interface TracedRequirement {
  id: string;
  optionId: string;
  title: string;
  text: string; // effective text (edited if modified)
  originalText: string;
  review?: Review;
  feature: string;
  evidence: { id: string; counted: boolean }[];
  criteria: Criterion[];
  trace: { problemId: string | null; problemStatement: string; decisionId: string | null };
}
