import { scenario as defaultScenario } from "../data/scenario";
import type { Disposition, Fit, Kind, Option, Review, Scenario, Source, State, TracedRequirement } from "./types";

export const STEPS = ["Frame", "Define", "Decide", "Specify", "Prototype", "Validate"] as const;
export const MIN_CITED = 2;
export const MIN_RATIONALE = 10;
export const MIN_OVERRIDE_RATIONALE = 20;
export const MIN_REASON = 5;

export function initialState(): State {
  return {
    classifications: {},
    problem: { framingId: null, statement: "", cited: [], rationale: "" },
    dispositions: {},
    decision: { optionId: null, rationale: "" },
    reviews: {},
    verified: {},
    riskActions: {},
  };
}

/* ---------- pure updates (each returns a new state) ---------- */
const clone = (s: State): State => structuredClone(s);

/** Names for the values whose origin is tracked. */
export const KEY = {
  statement: (id: string) => `statement:${id}`,
  problem: "problem",
  problemNote: "problem-note",
  cited: "cited",
  assumption: (id: string) => `assumption:${id}`,
  option: "option",
  reason: "reason",
  requirement: (id: string) => `requirement:${id}`,
  requirementReason: (id: string) => `requirement-reason:${id}`,
};
/** Marks values as filled in, not chosen. Every update below takes the mark off the value it sets. */
export function fill(s: State, ...keys: string[]): State {
  const n = clone(s);
  n.filled = { ...n.filled };
  for (const k of keys) n.filled[k] = "demo";
  return n;
}
/** Marks everything a person seems to have chosen as unreviewed: it came with a link, so nobody here chose it. */
export function fromLink(s: State, keys: string[]): State {
  const n = clone(s);
  n.filled = { ...n.filled };
  for (const k of keys) if (!n.filled[k]) n.filled[k] = "unreviewed";
  return n;
}
/** The visitor says the choices that came with the link are theirs. */
export function claim(s: State): State {
  const n = clone(s);
  for (const [k, v] of Object.entries(n.filled ?? {})) if (v === "unreviewed") delete n.filled![k];
  return n;
}
function own(n: State, ...keys: string[]) { if (n.filled) for (const k of keys) delete n.filled[k]; }
/** Forgets the marks on work that was just cleared. */
function drop(n: State, keep: (key: string) => boolean) { if (n.filled) for (const k of Object.keys(n.filled)) if (!keep(k)) delete n.filled[k]; }
export const isFilled = (s: State, key: string): boolean => !!s.filled?.[key];
export const sourceOf = (s: State, key: string): Source => s.filled?.[key] ?? "you";

export function classify(s: State, id: string, kind: Kind): State {
  const n = clone(s);
  n.classifications[id] = kind;
  own(n, KEY.statement(id));
  return n;
}

export function adoptFraming(s: State, sc: Scenario, framingId: string): State {
  const f = sc.framings.find((x) => x.id === framingId);
  if (!f) throw new Error(`Unknown framing ${framingId}`);
  const n = clone(s);
  const changed = n.problem.framingId !== framingId;
  n.problem.framingId = framingId;
  n.problem.statement = f.statement;
  if (changed) {
    n.problem.cited = [];
    // Everything downstream depended on the old problem.
    n.dispositions = {};
    n.decision = { optionId: null, rationale: "" };
    n.reviews = {};
    n.verified = {};
    n.riskActions = {};
    delete n.tried;
    drop(n, (k) => k.startsWith(KEY.statement("")));
  }
  own(n, KEY.problem);
  return n;
}

export const editProblem = (s: State, statement: string): State => ({ ...clone(s), problem: { ...s.problem, statement, cited: [...s.problem.cited] } });
export function setProblemRationale(s: State, rationale: string): State {
  const n = clone(s);
  n.problem.rationale = rationale;
  own(n, KEY.problemNote);
  return n;
}

export function toggleCite(s: State, id: string): State {
  const n = clone(s);
  n.problem.cited = n.problem.cited.includes(id) ? n.problem.cited.filter((x) => x !== id) : [...n.problem.cited, id];
  own(n, KEY.cited);
  return n;
}

export function chooseOption(s: State, optionId: string): State {
  const n = clone(s);
  if (n.decision.optionId !== optionId) {
    n.decision.optionId = optionId;
    n.reviews = {};
    n.verified = {};
    n.riskActions = {};
    n.dispositions = {};
    delete n.tried;
    drop(n, (k) => [KEY.statement(""), KEY.problem, KEY.cited, KEY.reason].some((x) => k.startsWith(x)));
  }
  own(n, KEY.option);
  return n;
}

export function setDecisionRationale(s: State, rationale: string, how?: "typed" | "pressed", fact?: string): State {
  const n = clone(s);
  n.decision.rationale = rationale;
  if (how) n.decision.how = how;
  else delete n.decision.how;
  if (fact) n.decision.fact = fact;
  else delete n.decision.fact;
  own(n, KEY.reason);
  return n;
}

export function setDisposition(s: State, id: string, d: Disposition): State {
  const n = clone(s);
  n.dispositions[id] = d;
  own(n, KEY.assumption(id));
  return n;
}

export function review(s: State, reqId: string, r: Review): State {
  const n = clone(s);
  n.reviews[reqId] = r;
  own(n, KEY.requirement(reqId), KEY.requirementReason(reqId));
  return n;
}

export function clearReview(s: State, reqId: string): State {
  const n = clone(s);
  delete n.reviews[reqId];
  return n;
}

export function setVerified(s: State, acId: string, v: boolean): State {
  const n = clone(s);
  n.verified[acId] = v;
  return n;
}

export function setTried(s: State, reqId: string): State {
  const n = clone(s);
  n.tried = { ...n.tried, [reqId]: true };
  return n;
}

export function setRiskAction(s: State, riskId: string, a: "mitigate" | "accept"): State {
  const n = clone(s);
  n.riskActions[riskId] = a;
  return n;
}

/* ---------- derived views ---------- */
export const optionOf = (s: State, sc: Scenario = defaultScenario): Option | undefined => sc.options.find((o) => o.id === s.decision.optionId);

export function isCounted(s: State, statementId: string): boolean {
  return s.classifications[statementId] === "evidence";
}

export function countedCitations(s: State): string[] {
  return s.problem.cited.filter((id) => isCounted(s, id));
}

export type ProblemOrigin = "none" | "ai-accepted" | "ai-modified";
export function problemOrigin(s: State, sc: Scenario = defaultScenario): ProblemOrigin {
  const f = sc.framings.find((x) => x.id === s.problem.framingId);
  if (!f) return "none";
  return s.problem.statement.trim() === f.statement ? "ai-accepted" : "ai-modified";
}

const FIT_SCORE: Record<Fit, number> = { strong: 3, partial: 2, weak: 1 };
const EFFORT_RANK = { low: 1, medium: 2, high: 3 };

/** Deterministic simulated recommendation: highest fit for the chosen problem, then lower effort, then id. */
export function aiRecommendation(framingId: string | null, sc: Scenario = defaultScenario): { optionId: string; explanation: string } | null {
  if (!framingId) return null;
  const ranked = [...sc.options].sort((a, b) => FIT_SCORE[b.fit[framingId] as Fit] - FIT_SCORE[a.fit[framingId] as Fit] || EFFORT_RANK[a.effort] - EFFORT_RANK[b.effort] || a.id.localeCompare(b.id));
  const top = ranked[0] as Option;
  return { optionId: top.id, explanation: `${top.name} has the strongest fit (${top.fit[framingId]}) for the chosen problem, with ${top.effort} effort. Rule: highest fit, then lower effort.` };
}

export function followedAi(s: State, sc: Scenario = defaultScenario): boolean | null {
  const rec = aiRecommendation(s.problem.framingId, sc);
  if (!rec || !s.decision.optionId) return null;
  return rec.optionId === s.decision.optionId;
}

/** A fact somebody pointed to is a reason. Without one it takes words, and more of them to go against the AI. */
export const hasReason = (s: State, sc: Scenario = defaultScenario): boolean => !!s.decision.fact || s.decision.rationale.trim().length >= (followedAi(s, sc) === false ? MIN_OVERRIDE_RATIONALE : MIN_RATIONALE);

/** Assumptions/hypotheses that the chosen problem and option depend on. */
export function reliedOn(s: State, sc: Scenario = defaultScenario): string[] {
  const f = sc.framings.find((x) => x.id === s.problem.framingId);
  const o = optionOf(s, sc);
  return [...new Set([...(f?.reliesOn ?? []), ...(o?.reliesOn ?? [])])];
}

export function requirements(s: State, sc: Scenario = defaultScenario): TracedRequirement[] {
  const o = optionOf(s, sc);
  if (!o || !s.problem.framingId) return []; // AC-18: no requirements without problem + decision
  return o.requirements.map((r) => {
    const rv = s.reviews[r.id];
    return {
      id: r.id,
      optionId: o.id,
      title: r.title,
      without: r.without,
      main: r.main,
      originalText: r.text,
      text: rv?.status === "modified" && rv.text ? rv.text : r.text,
      review: rv,
      feature: r.feature,
      evidence: r.evidence.map((id) => ({ id, counted: isCounted(s, id) })),
      criteria: r.criteria,
      trace: { problemId: s.problem.framingId, problemStatement: s.problem.statement, decisionId: s.decision.optionId ? `D-${s.decision.optionId}` : null },
    };
  });
}

export const activeRequirements = (s: State, sc: Scenario = defaultScenario) => requirements(s, sc).filter((r) => r.review?.status === "accepted" || r.review?.status === "modified");

export function activeCriteria(s: State, sc: Scenario = defaultScenario) {
  return activeRequirements(s, sc).flatMap((r) => r.criteria.map((c) => ({ ...c, requirementId: r.id })));
}

/** What was left out, for requirements that say what that costs. */
export const leftOut = (s: State, sc: Scenario = defaultScenario) => requirements(s, sc).filter((r) => r.review?.status === "rejected" && r.without);

/** How the fix stands now: how well all of it fits, and what is gone from it. The banner, PF006 and the record all read this. */
export interface Standing { fit: Fit; gone: "none" | "part" | "main" }
export function standing(s: State, sc: Scenario = defaultScenario): Standing | null {
  const o = optionOf(s, sc), gone = leftOut(s, sc);
  if (!o || !s.problem.framingId) return null;
  return { fit: o.fit[s.problem.framingId] as Fit, gone: gone.some((r) => r.main) ? "main" : gone.length ? "part" : "none" };
}

/** The same standing in one line. It never praises a fix whose main part is gone. */
export interface Banner { kind: "good" | "so-so" | "bad"; said: string }
export function banner(s: State, sc: Scenario = defaultScenario): Banner | null {
  const now = standing(s, sc);
  if (!now) return null;
  const { fit, gone } = now;
  if (optionOf(s, sc)!.test) return gone === "main" ? { kind: "bad", said: "A test with nobody counting who finishes." } : { kind: "so-so", said: gone === "part" ? "A test first, but part of it is gone." : "A test first. Nothing's fixed yet." };
  if (fit === "weak") return { kind: "bad", said: gone === "main" ? "This fix misses the problem, and its main part is gone." : "This fix mostly misses the problem." };
  if (gone === "main") return { kind: "bad", said: "The main part of your fix is gone." };
  if (fit === "partial") return { kind: "so-so", said: gone === "part" ? "This fix only helps a little, and part of it is gone." : "This fix only helps a little." };
  return gone === "part" ? { kind: "so-so", said: "Your fix helps, but part of it is gone." } : { kind: "good", said: "Your fix goes right at the problem." };
}

/** What a fix does about something somebody counted: a kept part goes after it, only a left-out part did, or no part ever has. */
export type Reach = "after" | "dropped" | "not";
export interface Reached { id: string; /** Whether it is evidence for the chosen problem. */ mine: boolean; reach: Reach; /** The parts that go after it, or that did. */ parts: string[] }
/** Every counted fact behind any of the problems, the chosen problem's first, against the parts still in the fix. A test goes after nothing yet. */
export function reach(s: State, sc: Scenario = defaultScenario): Reached[] {
  const o = optionOf(s, sc), f = sc.framings.find((x) => x.id === s.problem.framingId);
  if (!o || !f) return [];
  const kept = activeRequirements(s, sc), gone = leftOut(s, sc), ids = [...new Set([...f.supports, ...sc.framings.flatMap((x) => x.supports)])];
  return ids.map((id) => {
    const by = (rs: TracedRequirement[]) => (o.test ? [] : rs.filter((r) => o.requirements.find((x) => x.id === r.id)!.evidence.includes(id)).map((r) => r.title));
    const now = by(kept), was = by(gone);
    return { id, mine: f.supports.includes(id), reach: now.length ? "after" : was.length ? "dropped" : "not", parts: now.length ? now : was };
  });
}
/** What to say beside the strongest fact against the problem. A kept part that goes after it is named; otherwise it still stands. */
export function againstNow(s: State, sc: Scenario = defaultScenario): string {
  const a = sc.framings.find((x) => x.id === s.problem.framingId)?.against, r = reach(s, sc).find((x) => x.id === a?.id);
  return !a ? "" : r?.reach === "after" ? `"${r.parts[0]}" is for that.` : a.still;
}

export interface StepStatus {
  complete: boolean;
  unlocked: boolean;
  reasons: string[];
}

export function stepStatus(s: State, sc: Scenario = defaultScenario): StepStatus[] {
  const reasons: string[][] = [[], [], [], [], [], []];
  const missing = sc.statements.filter((x) => !s.classifications[x.id]).length;
  if (missing) reasons[0]!.push(`${missing} statement${missing > 1 ? "s" : ""} still to classify`);

  if (!s.problem.framingId) reasons[1]!.push("Adopt a problem framing");
  if (s.problem.statement.trim().length < 15) reasons[1]!.push("Problem statement is too short");
  const counted = countedCitations(s).length;
  if (counted < MIN_CITED) reasons[1]!.push(`Cite at least ${MIN_CITED} statements you classed as evidence (${counted} so far)`);
  if (s.problem.rationale.trim().length < MIN_RATIONALE) reasons[1]!.push("Record your rationale");

  if (!s.decision.optionId) reasons[2]!.push("Choose an option");
  else {
    const over = followedAi(s, sc) === false;
    if (!hasReason(s, sc)) reasons[2]!.push(over ? `Overriding the AI recommendation needs a rationale of ${MIN_OVERRIDE_RATIONALE}+ characters` : "Record your rationale");
    const open = reliedOn(s, sc).filter((id) => !s.dispositions[id]).length;
    if (open) reasons[2]!.push(`Set a disposition for ${open} assumption${open > 1 ? "s" : ""}`);
  }

  const reqs = requirements(s, sc);
  const unreviewed = reqs.filter((r) => !r.review).length;
  if (unreviewed) reasons[3]!.push(`${unreviewed} requirement${unreviewed > 1 ? "s" : ""} to review`);
  if (reqs.length && !reqs.some((r) => r.review?.status === "accepted" || r.review?.status === "modified")) reasons[3]!.push("Accept or modify at least one requirement");
  for (const r of reqs) {
    if (r.review && r.review.status !== "accepted") {
      if ((r.review.reason ?? "").trim().length < MIN_REASON) reasons[3]!.push(`Give a reason for ${r.id}`);
      if (r.review.status === "modified" && !(r.review.text ?? "").trim()) reasons[3]!.push(`${r.id} has no text`);
    }
  }
  if (!s.decision.optionId) reasons[3]!.push("Decide on an option first");
  else if (!reqs.length) reasons[3]!.push("No requirements available");

  const own = reasons.map((r) => r.length === 0);
  own[4] = own[3] as boolean; // prototype: nothing to enforce beyond having reviewed requirements
  if (!own[4]) reasons[4]!.push("Review the requirements first");
  const out: StepStatus[] = [];
  for (let i = 0; i < 6; i++) {
    const prior = own.slice(0, i).every(Boolean);
    // A step only counts as complete when everything before it is complete too.
    out.push({ complete: i === 5 ? false : (own[i] as boolean) && prior, unlocked: i === 0 || prior, reasons: reasons[i] as string[] });
  }
  return out;
}

export interface Contributions {
  ai: { suggestions: number; framings: number; options: number; draftedRequirements: number };
  human: { classified: number; overridesOfAi: number; problem: ProblemOrigin; decisionFollowedAi: boolean | null; accepted: number; modified: number; rejected: number; verified: number };
}

export function contributions(s: State, sc: Scenario = defaultScenario): Contributions {
  const reqs = requirements(s, sc);
  // Only what a person did. Anything filled in for them is left out of the human side.
  const count = (st: string) => reqs.filter((r) => r.review?.status === st && !isFilled(s, KEY.requirement(r.id))).length;
  const classified = Object.keys(s.classifications).filter((id) => !isFilled(s, KEY.statement(id)));
  return {
    ai: { suggestions: sc.statements.length, framings: sc.framings.length, options: sc.options.length, draftedRequirements: reqs.length },
    human: {
      classified: classified.length,
      overridesOfAi: sc.statements.filter((x) => classified.includes(x.id) && s.classifications[x.id] !== x.aiSuggestion).length,
      problem: problemOrigin(s, sc),
      decisionFollowedAi: followedAi(s, sc),
      accepted: count("accepted"),
      modified: count("modified"),
      rejected: count("rejected"),
      verified: activeCriteria(s, sc).filter((c) => s.verified[c.id]).length,
    },
  };
}

/** Test and demo helper: drives the whole journey with sensible choices. */
export function completeJourney(sc: Scenario = defaultScenario, opts: { framingId?: string; optionId?: string } = {}): State {
  let s = initialState();
  for (const st of sc.statements) s = classify(s, st.id, st.kind);
  const f = sc.framings.find((x) => x.id === (opts.framingId ?? "F1"))!;
  s = adoptFraming(s, sc, f.id);
  for (const id of f.supports) s = toggleCite(s, id);
  s = setProblemRationale(s, "Three independent data sources agree on this.");
  s = chooseOption(s, opts.optionId ?? aiRecommendation(f.id, sc)!.optionId);
  s = setDecisionRationale(s, "Strongest fit for the defined problem, and the effort is acceptable.");
  for (const id of reliedOn(s, sc)) s = setDisposition(s, id, "validate");
  for (const r of requirements(s, sc)) s = review(s, r.id, { status: "accepted" });
  for (const c of activeCriteria(s, sc)) s = setVerified(s, c.id, true);
  for (const o of optionOf(s, sc)!.risks) s = setRiskAction(s, o.id, "mitigate");
  return s;
}
