import { scenario as defaultScenario } from "../data/scenario";
import { MIN_CITED, MIN_OVERRIDE_RATIONALE, MIN_RATIONALE, MIN_REASON, activeCriteria, activeRequirements, countedCitations, followedAi, optionOf, reliedOn, requirements } from "./flow";
import type { Check, Scenario, State } from "./types";

export const VAGUE = ["fast", "quick", "quickly", "easy", "easily", "intuitive", "seamless", "user-friendly", "simple", "robust", "modern", "etc", "as needed", "appropriate", "flexible", "best-in-class"];

export function vagueWords(text: string): string[] {
  const t = text.toLowerCase();
  return VAGUE.filter((w) => new RegExp(`(^|[^a-z0-9-])${w.replace(/[-]/g, "\\-")}([^a-z0-9-]|$)`).test(t));
}

const c = (code: string, status: Check["status"], step: number, title: string, message: string): Check => ({ code, status, step, title, message });

/** All checks over the visitor's current state. Pure. */
export function validate(s: State, sc: Scenario = defaultScenario): Check[] {
  const out: Check[] = [];

  // Step 1: framing
  const unclassified = sc.statements.filter((x) => !s.classifications[x.id]);
  out.push(unclassified.length ? c("PF001", "fail", 1, "Statements classified", `${unclassified.length} statement(s) not yet classified.`) : c("PF001", "pass", 1, "Statements classified", "Every statement is classified as evidence, assumption, or hypothesis."));
  const weakEvidence = sc.statements.filter((x) => s.classifications[x.id] === "evidence" && x.sourceType !== "observation");
  out.push(weakEvidence.length ? c("PF002", "warn", 1, "Evidence has an observation source", `Treated as evidence without an observation source: ${weakEvidence.map((x) => x.id).join(", ")} (${weakEvidence.map((x) => x.sourceType).join(", ")}).`) : c("PF002", "pass", 1, "Evidence has an observation source", "Everything you classed as evidence rests on an observation."));

  // Step 2: problem
  const counted = countedCitations(s);
  const problemOk = !!s.problem.framingId && counted.length >= MIN_CITED && s.problem.rationale.trim().length >= MIN_RATIONALE && s.problem.statement.trim().length >= 15;
  out.push(problemOk ? c("PF003", "pass", 2, "Problem defined with evidence", `Problem cites ${counted.length} evidence statement(s) with a recorded rationale.`) : c("PF003", "fail", 2, "Problem defined with evidence", `Needs a problem, at least ${MIN_CITED} cited evidence statements and a rationale (${counted.length} counted).`));
  const uncounted = s.problem.cited.filter((id) => !counted.includes(id));
  out.push(uncounted.length ? c("PF004", "warn", 2, "Cited statements are counted", `Cited but not classed as evidence by you, so not counted: ${uncounted.join(", ")}.`) : c("PF004", "pass", 2, "Cited statements are counted", "Every cited statement counts as evidence."));

  // Step 3: decision
  const opt = optionOf(s, sc);
  const followed = followedAi(s, sc);
  const need = followed === false ? MIN_OVERRIDE_RATIONALE : MIN_RATIONALE;
  const decisionOk = !!opt && s.decision.rationale.trim().length >= need;
  out.push(decisionOk ? c("PF005", "pass", 3, "Decision recorded with rationale", followed === false ? "You overrode the AI recommendation and recorded why." : "Decision and rationale recorded.") : c("PF005", "fail", 3, "Decision recorded with rationale", !opt ? "No option chosen." : followed === false ? `Overriding the AI recommendation needs a rationale of ${MIN_OVERRIDE_RATIONALE}+ characters.` : "Rationale is missing."));
  if (opt && s.problem.framingId) {
    const fit = opt.fit[s.problem.framingId];
    out.push(fit === "weak" ? c("PF006", "warn", 3, "Decision addresses the problem", `${opt.name} has a weak fit for the problem you defined. Expect it not to resolve the problem.`) : c("PF006", "pass", 3, "Decision addresses the problem", `${opt.name} has a ${fit} fit for the defined problem.`));
  }
  if (opt) {
    const rel = reliedOn(s, sc);
    const undecided = rel.filter((id) => !s.dispositions[id]);
    const toValidate = rel.filter((id) => s.dispositions[id] === "validate");
    if (undecided.length) out.push(c("PF007", "fail", 3, "Assumptions have a disposition", `No disposition for: ${undecided.join(", ")}.`));
    else if (toValidate.length) out.push(c("PF007", "warn", 3, "Assumptions have a disposition", `${toValidate.length} assumption(s) are planned for validation and remain open: ${toValidate.join(", ")}.`));
    else out.push(c("PF007", "pass", 3, "Assumptions have a disposition", "All assumptions are validated or accepted as risk."));
  }

  // Step 4: requirements
  const reqs = requirements(s, sc);
  if (reqs.length) {
    const unreviewed = reqs.filter((r) => !r.review);
    const active = activeRequirements(s, sc);
    out.push(unreviewed.length || !active.length ? c("PF008", "fail", 4, "Requirements reviewed", unreviewed.length ? `${unreviewed.length} requirement(s) not reviewed.` : "No requirement accepted or modified.") : c("PF008", "pass", 4, "Requirements reviewed", `${reqs.length} reviewed: ${active.length} kept.`));
    const noReason = reqs.filter((r) => r.review && r.review.status !== "accepted" && (r.review.reason ?? "").trim().length < MIN_REASON);
    out.push(noReason.length ? c("PF009", "fail", 4, "Changes have reasons", `Reason needed for: ${noReason.map((r) => r.id).join(", ")}.`) : c("PF009", "pass", 4, "Changes have reasons", "Every modification or rejection has a recorded reason."));
    const broken = active.filter((r) => !r.trace.problemId || !r.trace.decisionId || r.criteria.length === 0);
    const weak = active.filter((r) => !r.evidence.some((e) => e.counted));
    if (broken.length) out.push(c("PF010", "fail", 4, "Requirements are traceable", `Broken trace for: ${broken.map((r) => r.id).join(", ")}.`));
    else if (weak.length) out.push(c("PF010", "warn", 4, "Requirements are traceable", `No evidence you classed as evidence supports: ${weak.map((r) => r.id).join(", ")}.`));
    else if (active.length) out.push(c("PF010", "pass", 4, "Requirements are traceable", "Each kept requirement links to the problem, the decision, evidence and an acceptance criterion."));
    const vague = reqs.filter((r) => r.review?.status === "modified").flatMap((r) => vagueWords(r.text).map((w) => `${r.id}: "${w}"`));
    out.push(vague.length ? c("PF013", "warn", 4, "Wording is specific", `Vague wording in your edits: ${vague.join(", ")}.`) : c("PF013", "pass", 4, "Wording is specific", "No vague wording found in edited text."));
  }

  // Step 5: prototype
  const acs = activeCriteria(s, sc);
  if (acs.length) {
    const unverified = acs.filter((a) => !s.verified[a.id]);
    out.push(unverified.length ? c("PF011", "warn", 5, "Acceptance criteria verified", `${unverified.length} of ${acs.length} not yet verified in the prototype.`) : c("PF011", "pass", 5, "Acceptance criteria verified", `All ${acs.length} acceptance criteria verified in the prototype.`));
  }

  // Step 6: risks
  if (opt) {
    const remaining = opt.risks.filter((r) => s.riskActions[r.id] !== "mitigate");
    out.push(remaining.length ? c("PF012", "warn", 6, "Risks addressed", `${remaining.length} risk(s) remain without an adopted mitigation: ${remaining.map((r) => r.id).join(", ")}.`) : c("PF012", "pass", 6, "Risks addressed", "A mitigation is adopted for every risk."));
  }
  return out;
}

export type Readiness = "not-ready" | "ready-open" | "ready";
export function readiness(checks: Check[]): Readiness {
  if (checks.some((x) => x.status === "fail")) return "not-ready";
  return checks.some((x) => x.status === "warn") ? "ready-open" : "ready";
}
export const READINESS_LABEL: Record<Readiness, string> = { "not-ready": "Not ready", "ready-open": "Ready with open items", ready: "Ready" };
export const canExport = (checks: Check[]) => !checks.some((x) => x.status === "fail");
