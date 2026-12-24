/**
 * What the demo fills in, and what a press changes. The rules come from the first version's engine and the facts from
 * ./scenario. Everything filled in here is marked as filled in, and only a visitor's press takes the mark off.
 */
import { scenario } from "./scenario";
import { adoptFraming, aiRecommendation, chooseOption, classify, fill, initialState, isFilled, KEY, reliedOn, requirements, review, setDecisionRationale, setDisposition, setProblemRationale, stepStatus, toggleCite } from "../../src/core/flow";
import { readiness, validate } from "../../src/core/validate";
import type { Kind, State } from "../../src/core/types";

export const statement = (id: string) => scenario.statements.find((x) => x.id === id)!;
/** Repeated in meetings; none of the three rests on an observation. */
export const MEETING_CLAIMS = ["S05", "S10", "S06"];
export const TESTED_CLAIM = "S05";
export const SHORT: Record<string, string> = { F1: "Nobody can see how much is left", F2: "The product list won't load", F3: "They never see it work" };
/** The number each problem would have to move. No targets: nobody in the scenario has set one. */
export const BASELINE: Record<string, string> = { F1: "S03", F2: "S02", F3: "S04" };
const AI_NOTE = "The AI would pick this one. Its rule is the best fit, then the smaller build.";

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
export const judged = (s: State) => !isFilled(s, KEY.statement(TESTED_CLAIM));
export const pickedProblem = (s: State) => !isFilled(s, KEY.problem);
export const pickedFix = (s: State) => !isFilled(s, KEY.option);
/** The visitor picks a problem. Their call on the claim comes along, and the fix is open again. */
export function withProblem(s: State, framingId: string): State {
  const n = withFraming(framingId);
  return adoptFraming(judged(s) ? judge(n, s.classifications[TESTED_CLAIM]!) : n, scenario, framingId);
}
/** The visitor picks a fix. Agreeing with the AI asks for nothing more. Going against it waits for a reason. */
export function withOption(s: State, optionId: string): State {
  const same = aiRecommendation(s.problem.framingId)!.optionId === optionId;
  const next = chooseOption(s, optionId);
  // Picking the fix that's already there keeps what the visitor did to it.
  const n = setDecisionRationale(s.decision.optionId === optionId ? next : fillIn(next), same ? AI_NOTE : "");
  return same ? fill(n, KEY.reason) : n;
}

export const judge = (s: State, kind: Kind): State => classify(s, TESTED_CLAIM, kind);
export const decided = (s: State) => stepStatus(s)[2]!.complete;
export const specified = (s: State) => stepStatus(s)[3]!.complete;
export const verdict = (s: State) => {
  const checks = validate(s), r = readiness(checks);
  const untested = checks.some((c) => c.code === "PF011" && c.status === "warn");
  return {
    title: r === "not-ready" ? "Not ready to propose." : untested ? "Ready to try. Not ready to pitch." : r === "ready-open" ? "Ready to pitch, with open questions." : "Ready to pitch.",
    open: checks.filter((c) => c.status !== "pass"),
  };
};
