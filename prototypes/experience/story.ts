/**
 * The worked example. The rules come from the live app's engine and the facts from ./scenario;
 * this file only adds the example product manager's choices, so the page reads complete before anyone touches it.
 */
import { scenario } from "./scenario";
import { adoptFraming, aiRecommendation, chooseOption, classify, initialState, optionOf, reliedOn, requirements, review, setDecisionRationale, setDisposition, setProblemRationale, setRiskAction, stepStatus, toggleCite } from "../../src/core/flow";
import { readiness, validate } from "../../src/core/validate";
import type { Kind, State } from "../../src/core/types";

export const statement = (id: string) => scenario.statements.find((x) => x.id === id)!;
/** Repeated in meetings; none of the three rests on an observation. */
export const MEETING_CLAIMS = ["S05", "S10", "S06"];
export const TESTED_CLAIM = "S05";
export const SHORT: Record<string, string> = { F1: "Nobody can see how much is left", F2: "The product list won't load", F3: "They never see it work" };
/** The number each problem would have to move. No targets: nobody in the scenario has set one. */
export const BASELINE: Record<string, string> = { F1: "S03", F2: "S02", F3: "S04" };
const REASON: Record<string, string> = {
  F1: "Three separate sources show people getting stuck or lost partway through. This is the option aimed at that.",
  F2: "People gave up when the same list failed twice. This fixes that directly, and it is worth the bigger build.",
  F3: "People did all that work and never saw anything for sale. This shows them on the first day.",
};

/** Everything after the choice of option: kept drafts, tests planned, mitigations adopted. Nothing is marked as verified. */
function fillIn(s: State): State {
  for (const id of reliedOn(s)) s = setDisposition(s, id, "validate");
  for (const r of requirements(s)) s = review(s, r.id, { status: "accepted" });
  for (const k of optionOf(s)!.risks) s = setRiskAction(s, k.id, "mitigate");
  return s;
}

export function withFraming(framingId: string, claimIsEvidence = false): State {
  let s = initialState();
  for (const st of scenario.statements) s = classify(s, st.id, st.kind);
  if (claimIsEvidence) s = classify(s, TESTED_CLAIM, "evidence");
  const f = scenario.framings.find((x) => x.id === framingId)!;
  s = adoptFraming(s, scenario, f.id);
  for (const id of f.supports) s = toggleCite(s, id);
  s = setProblemRationale(s, `${f.supports.length} separate observations support it.`);
  return withOption(s, aiRecommendation(f.id)!.optionId);
}

/** Following the suggestion keeps the example reason. Overriding it clears the reason: the visitor has to give one. */
export function withOption(s: State, optionId: string): State {
  const same = aiRecommendation(s.problem.framingId)!.optionId === optionId;
  return fillIn(setDecisionRationale(chooseOption(s, optionId), same ? REASON[s.problem.framingId!]! : ""));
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
