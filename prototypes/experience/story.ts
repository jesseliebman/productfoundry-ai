/**
 * What the demo fills in, and what a press changes. The rules come from the first version's engine and the facts from
 * ./scenario. Everything filled in here is marked as filled in, and only a visitor's press takes the mark off.
 */
import { scenario } from "./scenario";
import { adoptFraming, aiRecommendation, banner, chooseOption, classify, fill, fromLink, initialState, KEY, leftOut, MIN_OVERRIDE_RATIONALE, optionOf, reliedOn, requirements, review, setDecisionRationale, setDisposition, setProblemRationale, setTried, setVerified, sourceOf, standing, stepStatus, toggleCite } from "../../src/core/flow";
import { readiness, validate } from "../../src/core/validate";
import type { Kind, Option, State } from "../../src/core/types";

export const statement = (id: string) => scenario.statements.find((x) => x.id === id)!;
/** Repeated in meetings; none of the three rests on an observation. */
export const MEETING_CLAIMS = ["S05", "S10", "S06"];
export const TESTED_CLAIM = "S05";
export const SHORT: Record<string, string> = { F1: "Nobody can see how much is left", F2: "The product list won't load", F3: "They never see it work" };
/** What somebody saw of each problem, shown on its card. Each was counted its own way, so they can't be ranked by size. */
export const BASELINE: Record<string, string> = { F1: "S11", F2: "S02", F3: "S04" };
/** The same facts in a few words. The full sentences, with their sources, are in the evidence and the record. */
export const SEEN: Record<string, string> = { F1: "31% of people who quit said so.", F2: "41 people wrote to support about it.", F3: "22% of trials never list a product." };
export const OUTCOME = "38% of free trials finish setup.";
/** Stands in for a reason when nobody gave one. Never shown as anybody's reason. */
const AI_NOTE = "Nobody gave a reason. The AI's rule is the best fit, then the smaller job.";

/** The test isn't a build, so it has its own words. */
export const isTest = (o: Option) => !!o.test;
export const headline = (o: Option) => (isTest(o) ? "Run a two-week test first." : `Build the ${o.name.toLowerCase()}.`);
export const pickLabel = (o: Option) => (isTest(o) ? "Do this first" : "Build this");
const SIZE = { low: "Small", medium: "Medium", high: "Big" };
export const size = (o: Option) => (isTest(o) ? "Two weeks, no build" : `${SIZE[o.effort]} build`);
/** A rating, shown only once a fix is picked, and one line on why. */
const FIT = { strong: "Right on the problem", partial: "Helps a little", weak: "Barely helps" };
/** Which way a fit counts, so a weak one never looks like a good one. */
export const fitKind = (o: Option, framingId: string): "good" | "so-so" | "bad" => (isTest(o) ? "so-so" : ({ strong: "good", partial: "so-so", weak: "bad" } as const)[o.fit[framingId]!]);
export const fitLine = (o: Option, framingId: string) => (isTest(o) ? "Fixes nothing yet" : FIT[o.fit[framingId]!]);

const FIT_WHY: Record<string, Record<string, string>> = {
  F1: { O1: "It shows how much is left.", O2: "It doesn't show how much is left.", O3: "It doesn't show how much is left.", O4: "It finds out what stops people." },
  F2: { O1: "It won't help a list load.", O2: "It says what's wrong with each row.", O3: "One product goes up without a list.", O4: "It finds out what stops people." },
  F3: { O1: "Nothing goes up for sale any sooner.", O2: "The list loads, but nothing's for sale.", O3: "They see one for sale on day one.", O4: "It finds out what stops people." },
};
/** The rating for the picked fix as it stands. With something left out it says that, and never the rating for all of it. */
export function rating(s: State): { kind: "good" | "so-so" | "bad"; said: string; why: string } {
  const o = optionOf(s)!, f = s.problem.framingId!;
  return standing(s)!.gone === "none" ? { kind: fitKind(o, f), said: `${fitLine(o, f)}.`, why: FIT_WHY[f]![o.id]! } : { ...banner(s)!, why: leftOut(s).map((r) => r.without).join(" ") };
}

/** Each fact in a few words, for pressing and for the proposal. The record has the full sentence and its source. */
export const FACT: Record<string, string> = {
  S01: "8 of 12 needed other websites.", S02: "41 people wrote in about their list.", S03: "58% waited on somebody else.",
  S04: "22% of trials never list a product.", S11: "31% couldn't see what was left.", S13: "5 of 9 gave up when a list failed twice.", S14: "27% never saw it do anything.",
};
/** The facts somebody could point to for a fix: the ones it answers. A test answers none, so it gets the problem's own. */
export const factsFor = (o: Option, framingId: string): string[] => (isTest(o) ? scenario.framings.find((f) => f.id === framingId)!.supports : [...new Set(o.requirements.flatMap((r) => r.evidence))]);
export const HUNCH = "It's a hunch. I haven't checked.";
/** The visitor points to a fact. Words they already added stay. */
export const pointTo = (s: State, fact: string): State => (s.decision.how === "typed" ? setDecisionRationale(s, s.decision.rationale, "typed", fact) : setDecisionRationale(s, "", "pressed", fact));
/** The visitor opens the box for their own words. A fact they picked stays. */
export const addWords = (s: State, words: string): State => setDecisionRationale(s, words, "typed", s.decision.fact);
/** What the proposal says about the reason. It can see whether a fact was picked, and nothing about the words. */
export const reasonGap = (s: State) => (!s.decision.fact ? "This reason doesn't point to a fact." : !s.problem.cited.includes(s.decision.fact) ? "That fact is about a different problem." : "");

/** The ready-made reasons from before a reason could point to a fact. Not offered any more. Links shared back then still open with theirs. */
export function reasonsFor(o: Option, framingId: string): string[] {
  if (isTest(o)) return ["I'd rather find out cheaply first.", "We don't know enough to build yet.", "It's safe, but it might slow us down."];
  const own: Record<string, string> = {
    O1: "Seeing every step always helps.",
    O2: "41 people wrote in about their list.",
    O3: "Sellers should see it work first.",
  };
  const byFit = {
    strong: ["It goes right at the problem.", "It looks direct, but I haven't checked."],
    partial: ["It helps here, and elsewhere too.", "It might not be enough."],
    weak: ["It misses this, but I'd do it first.", "It's a hunch. I haven't checked."],
  }[o.fit[framingId]!];
  return [byFit[0]!, own[o.id]!, byFit[1]!];
}

/** What nobody is asked about once there's a fix: the drafts are kept and the guesses are down to be tested. Risks stay open. */
function fillIn(s: State): State {
  for (const id of reliedOn(s)) s = fill(setDisposition(s, id, "validate"), KEY.assumption(id));
  for (const r of requirements(s)) s = fill(review(s, r.id, { status: "accepted" }), KEY.requirement(r.id));
  return s;
}

/** A complete example that nobody has touched: every value in it is marked as filled in. */
export function withFraming(framingId: string): State {
  let s = initialState();
  for (const st of scenario.statements) s = fill(classify(s, st.id, st.kind), KEY.statement(st.id));
  const f = scenario.framings.find((x) => x.id === framingId)!;
  s = adoptFraming(s, scenario, f.id);
  for (const id of f.supports) s = toggleCite(s, id);
  s = setProblemRationale(s, `${f.supports.length} separate observations support it.`);
  s = setDecisionRationale(chooseOption(s, aiRecommendation(f.id)!.optionId), AI_NOTE);
  return fillIn(fill(s, KEY.problem, KEY.cited, KEY.problemNote, KEY.option, KEY.reason));
}

/* ---------- what the visitor did ---------- */
/** Filled in by the demo doesn't count as picked. A choice that came with a link does, until the visitor changes it. */
const picked = (s: State, key: string) => sourceOf(s, key) !== "demo";
export const judged = (s: State) => picked(s, KEY.statement(TESTED_CLAIM));
export const pickedProblem = (s: State) => picked(s, KEY.problem);
export const pickedFix = (s: State) => picked(s, KEY.option);
export const cameWithLink = (s: State) => Object.values(s.filled ?? {}).includes("unreviewed");
/** The visitor picks a problem. Their call on the claim comes along, and the fix is open again. */
export function withProblem(s: State, framingId: string): State {
  const n = withFraming(framingId);
  if (!judged(s)) return adoptFraming(n, scenario, framingId);
  const key = KEY.statement(TESTED_CLAIM), said = judge(n, s.classifications[TESTED_CLAIM]!);
  return adoptFraming(sourceOf(s, key) === "unreviewed" ? fromLink(said, [key]) : said, scenario, framingId);
}
/** The visitor picks a fix. Agree with the AI or not, it waits for a reason. */
export function withOption(s: State, optionId: string): State {
  const next = chooseOption(s, optionId);
  // Picking the fix that's already there keeps what the visitor did to it.
  return setDecisionRationale(s.decision.optionId === optionId ? next : fillIn(next), "");
}
/** The visitor leaves something out, or puts it back. Nobody asks them why, so the note is marked as filled in. */
export const leaveOut = (s: State, id: string): State => fill(review(s, id, { status: "rejected", reason: "Left out of the first release" }), KEY.requirementReason(id));
export const putBack = (s: State, id: string): State => review(s, id, { status: "accepted" });
/** Saying it works counts only after that part of the phone was used. */
export function sayItWorks(s: State, id: string, works: boolean): State {
  if (!s.tried?.[id]) return s;
  return requirements(s).find((r) => r.id === id)!.criteria.reduce((a, c) => setVerified(a, c.id, works), s);
}
export const works = (s: State, id: string) => requirements(s).find((r) => r.id === id)!.criteria.every((c) => s.verified[c.id]);
export const markTried = setTried;

export const judge = (s: State, kind: Kind): State => classify(s, TESTED_CLAIM, kind);
/** Agreeing takes as good a reason as disagreeing: a fact, a hunch, or the same number of letters. */
export const lettersLeft = (s: State) => s.decision.fact ? 0 : Math.max(0, MIN_OVERRIDE_RATIONALE - s.decision.rationale.trim().length);
export const decided = (s: State) => stepStatus(s)[2]!.complete && lettersLeft(s) === 0;
export const specified = (s: State) => stepStatus(s)[3]!.complete;
export const verdict = (s: State) => {
  const checks = validate(s), r = readiness(checks);
  const untested = checks.some((c) => c.code === "PF011" && c.status === "warn");
  return {
    title: r === "not-ready" ? "Not ready to propose." : untested ? "Ready to try. Not ready to pitch." : r === "ready-open" ? "Ready to pitch, with open questions." : "Ready to pitch.",
    open: checks.filter((c) => c.status !== "pass"),
  };
};
