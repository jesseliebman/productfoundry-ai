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
  /** The strongest fact that points somewhere else, and what fixing this problem would not change. */
  against?: { id: string; still: string };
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
  /** What is still true for people if this is left out. Set only where the checks should say so. */
  without?: string;
  /** The part of its option that goes at the problem. Leaving it out weakens the whole decision. */
  main?: true;
}

/** What a test's result will mean, settled before anybody sees one. Counts are people out of `of`. */
export interface TestRule {
  of: number;
  /** The share that finishes today, and how many of the group that makes. */
  rate: string;
  today: number;
  /** This many or more means build. */
  build: number;
  /** This many or more, but under `build`, means test again. Fewer means stop. */
  again: number;
  /** What a group this size can show, and what it can't. */
  shows: string;
  limit: string;
  caution: string;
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
  /** Set on an option that finds something out and builds nothing. */
  test?: TestRule;
}

export interface Scenario {
  product: string;
  brief: string;
  statements: Statement[];
  framings: Framing[];
  options: Option[];
  /** The number the work should move. A made-up fact like the others, kept apart because nobody is asked to judge it. */
  outcome?: Statement;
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
  /**
   * `how` is set only where a reason can be either typed or pressed. `fact` is the statement a person pointed to as their
   * reason, and then `rationale` holds only the words they added, if any.
   */
  decision: { optionId: string | null; rationale: string; how?: "typed" | "pressed"; fact?: string };
  reviews: Record<string, Review>;
  verified: Record<string, boolean>;
  riskActions: Record<string, "mitigate" | "accept">;
  /**
   * Values the visitor didn't choose, by key (see `KEY` in flow.ts). Absent in the first version.
   * "demo" was filled in. "unreviewed" came with a link somebody opened. A person setting a value takes its key out.
   */
  filled?: Record<string, "demo" | "unreviewed">;
  /** Requirements whose part of the prototype was used. Tracked only where saying "it works" needs it. */
  tried?: Record<string, true>;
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
  without?: string;
  main?: true;
  text: string; // effective text (edited if modified)
  originalText: string;
  review?: Review;
  feature: string;
  evidence: { id: string; counted: boolean }[];
  criteria: Criterion[];
  trace: { problemId: string | null; problemStatement: string; decisionId: string | null };
}
