import { scenario as defaultScenario } from "../data/scenario";
import { activeRequirements, aiRecommendation, contributions, optionOf, problemOrigin, reliedOn, requirements } from "./flow";
import { md } from "./markdown";
import { filledRecord } from "./record";
import { READINESS_LABEL, canExport, readiness, validate } from "./validate";
import type { Scenario, State } from "./types";

export { md };

const ORIGIN = { none: "n/a", "ai-accepted": "Simulated AI draft, accepted by human", "ai-modified": "Simulated AI draft, modified by human" } as const;

/** Returns null while any check fails (export blocked). Pure function of state. */
export function exportMarkdown(s: State, sc: Scenario = defaultScenario): string | null {
  const checks = validate(s, sc);
  if (!canExport(checks)) return null;
  // This layout credits a person with every value. When some were filled in for them, a different one says which.
  if (s.filled) return filledRecord(s, checks, sc);
  const opt = optionOf(s, sc)!;
  const framing = sc.framings.find((f) => f.id === s.problem.framingId)!;
  const rec = aiRecommendation(framing.id, sc)!;
  const ct = contributions(s, sc);
  const reqs = requirements(s, sc);
  const lines: string[] = [];
  const L = (x = "") => lines.push(x);

  L(`# Decision record: ${md(sc.product)}`);
  L();
  L("> Fictional scenario and synthetic data. AI contributions are simulated (deterministic); no model was called.");
  L();
  L(`**Brief:** ${md(sc.brief)}`);
  L(`**Readiness:** ${READINESS_LABEL[readiness(checks)]}`);
  L();
  L("## Who did what");
  L(`- Simulated AI drafted: ${ct.ai.suggestions} classification suggestions, ${ct.ai.framings} problem framings, ${ct.ai.options} options, ${ct.ai.draftedRequirements} requirements for the chosen option.`);
  L(`- Human: classified ${ct.human.classified} statements (differed from the AI suggestion on ${ct.human.overridesOfAi}); problem definition: ${ORIGIN[ct.human.problem]}; decision ${ct.human.decisionFollowedAi ? "followed" : "overrode"} the AI recommendation; requirements accepted ${ct.human.accepted}, modified ${ct.human.modified}, rejected ${ct.human.rejected}; acceptance criteria verified ${ct.human.verified}.`);
  L();
  L("## Statements");
  L("| Id | Statement | Source | AI suggested | Human classified |");
  L("|---|---|---|---|---|");
  for (const st of sc.statements) L(`| ${st.id} | ${md(st.text)} | ${md(st.source)} (${st.sourceType}) | ${st.aiSuggestion} | ${s.classifications[st.id]} |`);
  L();
  L("## Problem definition (P1)");
  L(`${md(s.problem.statement)}`);
  L();
  L(`- Origin: ${ORIGIN[problemOrigin(s, sc)]}`);
  L(`- Rationale (human): ${md(s.problem.rationale)}`);
  L(`- Cited statements: ${s.problem.cited.map((id) => `${id}${s.classifications[id] === "evidence" ? "" : " (not counted)"}`).join(", ")}`);
  L();
  L(`## Decision (D-${opt.id})`);
  L(`- Chosen option: **${md(opt.name)}** (fit for problem: ${opt.fit[framing.id]}, effort: ${opt.effort}, reach: ${opt.reach})`);
  L(`- Simulated AI recommendation: ${md(sc.options.find((o) => o.id === rec.optionId)!.name)}. ${md(rec.explanation)}`);
  L(`- Human decision: ${ct.human.decisionFollowedAi ? "followed the recommendation" : "overrode the recommendation"}`);
  L(`- Rationale (human): ${md(s.decision.rationale)}`);
  L();
  L("### Assumptions and hypotheses relied on");
  for (const id of reliedOn(s, sc)) {
    const st = sc.statements.find((x) => x.id === id)!;
    L(`- ${id}: ${md(st.text)} → ${s.dispositions[id] === "validate" ? "plan to validate (open)" : "accepted as risk"}`);
  }
  L();
  L("## Requirements");
  L("| Id | Requirement | Review | Reason | Origin |");
  L("|---|---|---|---|---|");
  for (const r of reqs) {
    const st = r.review!;
    L(`| ${r.id} | ${md(r.text)} | ${st.status} | ${md(st.reason ?? "")} | ${st.status === "modified" ? "Simulated AI draft, modified by human" : "Simulated AI draft"} |`);
  }
  L();
  L("## Traceability matrix (kept requirements)");
  L("| Requirement | Problem | Decision | Evidence | Acceptance criteria |");
  L("|---|---|---|---|---|");
  for (const r of activeRequirements(s, sc)) {
    L(`| ${r.id} | P1 | ${r.trace.decisionId} | ${r.evidence.map((e) => e.id + (e.counted ? "" : " (not counted)")).join(", ")} | ${r.criteria.map((a) => a.id).join(", ")} |`);
  }
  L();
  L("## Acceptance criteria");
  for (const r of activeRequirements(s, sc)) {
    for (const a of r.criteria) L(`- **${a.id}** (${s.verified[a.id] ? "verified in prototype" : "not yet verified"}): Given ${md(a.given)}, when ${md(a.when)}, then ${md(a.then)}.`);
  }
  L();
  L("## Validation");
  for (const k of checks) L(`- [${k.status.toUpperCase()}] ${k.code} ${md(k.title)}: ${md(k.message)}`);
  L();
  L("## Remaining risks");
  for (const k of opt.risks) L(`- ${k.id}: ${md(k.text)} → ${s.riskActions[k.id] === "mitigate" ? `mitigation adopted (${md(k.mitigation)})` : "remaining"}`);
  return lines.join("\n") + "\n";
}
