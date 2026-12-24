import { scenario as defaultScenario } from "../data/scenario";
import { MIN_CITED, MIN_OVERRIDE_RATIONALE, MIN_RATIONALE, MIN_REASON, KEY, activeCriteria, activeRequirements, countedCitations, followedAi, hasReason, isFilled, leftOut, optionOf, reliedOn, requirements, sourceOf, standing } from "./flow";
import type { Check, Scenario, Source, State } from "./types";

export const VAGUE = ["fast", "quick", "quickly", "easy", "easily", "intuitive", "seamless", "user-friendly", "simple", "robust", "modern", "etc", "as needed", "appropriate", "flexible", "best-in-class"];

export function vagueWords(text: string): string[] {
  const t = text.toLowerCase();
  return VAGUE.filter((w) => new RegExp(`(^|[^a-z0-9-])${w.replace(/[-]/g, "\\-")}([^a-z0-9-]|$)`).test(t));
}

const c = (code: string, status: Check["status"], step: number, title: string, message: string): Check => ({ code, status, step, title, message });

/** All checks over the visitor's current state. Pure. When some values were filled in, each check also says what it rests on. */
export function validate(s: State, sc: Scenario = defaultScenario): Check[] {
  const checks = rules(s, sc);
  return s.filled ? checks.map((k) => ({ ...k, ...basis(s, sc, k) })) : checks;
}

const n = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** Who a check really rests on, and a message that doesn't credit the visitor with the demo's work. */
function basis(s: State, sc: Scenario, k: Check): { source: Source; message?: string } {
  const reqs = requirements(s, sc), DEMO = "so this check rests on demo defaults.";
  switch (k.code) {
    case "PF001": {
      const filled = sc.statements.filter((x) => isFilled(s, KEY.statement(x.id))).length, judged = sc.statements.length - filled;
      return filled ? { source: "demo", message: `You judged ${n(judged, "statement")}. ${sc.statements.some((x) => sourceOf(s, KEY.statement(x.id)) === "unreviewed") ? `The other ${filled} were filled in or came with a link` : `The demo filled in the other ${filled}`}, ${DEMO}` } : { source: "you" };
    }
    case "PF002":
      if (k.status === "warn") return { source: "you" };
      return { source: "demo", message: `Everything counted as a fact was watched or counted by somebody. The demo sorted most of the facts, ${DEMO}` };
    case "PF003":
      return { source: "demo", message: `${isFilled(s, KEY.problem) ? "Nobody here picked the problem." : "You picked the problem."} The demo chose the evidence listed for it, ${DEMO}` };
    case "PF004": return { source: "demo", message: `Every fact listed for the problem counts as evidence. The demo sorted them, ${DEMO}` };
    case "PF005":
      if (k.status === "fail") return { source: "unreviewed" };
      if (sourceOf(s, KEY.option) === "unreviewed" || sourceOf(s, KEY.reason) === "unreviewed") return { source: "unreviewed", message: "The fix or the reason came with a link. Nobody here has said it's theirs." };
      if (isFilled(s, KEY.option)) return { source: "demo", message: `You didn't pick a fix or give a reason. The demo filled in the AI's pick, ${DEMO}` };
      return { source: "you", message: followedAi(s, sc) ? "You agreed with the AI and said why." : "You went against the AI and said why." };
    case "PF014": return { source: sourceOf(s, KEY.reason) === "unreviewed" ? "unreviewed" : "you" };
    case "PF006": return { source: "ai" };
    case "PF007": return { source: "demo", message: `Still to be proven: ${reliedOn(s, sc).join(", ")}. The demo filled in a plan to test ${reliedOn(s, sc).length === 1 ? "it" : "them"}, ${DEMO}` };
    case "PF008": {
      const filled = reqs.filter((r) => isFilled(s, KEY.requirement(r.id))).length;
      return filled ? { source: "demo", message: `Nobody here reviewed ${filled} of the ${reqs.length}, ${DEMO}` } : { source: "you", message: `You kept or left out all ${reqs.length}.` };
    }
    case "PF009": {
      const out = reqs.filter((r) => r.review?.status === "rejected").map((r) => r.id);
      if (out.some((id) => isFilled(s, KEY.requirement(id)))) return { source: "unreviewed", message: `Left out in the link, with no reason: ${out.join(", ")}.` };
      return { source: "demo", message: out.length ? `You left out ${out.join(", ")} and weren't asked why. The demo filled in the reason, ${DEMO}` : `Nothing was left out or reworded, ${DEMO}` };
    }
    case "PF010": return { source: "ai" };
    case "PF011": {
      const acs = activeCriteria(s, sc), left = acs.filter((a) => !s.verified[a.id]).length;
      return left ? { source: "unverified", message: `Nobody has tried ${left} of the ${acs.length} and said it works.` } : { source: "you", message: `You tried what was kept and said all ${acs.length} work.` };
    }
    case "PF012": return { source: "unreviewed", message: `You weren't asked about the risks, so by the demo's default all of them are open: ${optionOf(s, sc)!.risks.map((r) => r.id).join(", ")}.` };
    default: return { source: "demo", message: `Nobody can reword anything here, ${DEMO}` };
  }
}

function rules(s: State, sc: Scenario): Check[] {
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
  const decisionOk = !!opt && hasReason(s, sc);
  out.push(decisionOk ? c("PF005", "pass", 3, "Decision recorded with rationale", followed === false ? "You overrode the AI recommendation and recorded why." : "Decision and rationale recorded.") : c("PF005", "fail", 3, "Decision recorded with rationale", !opt ? "No option chosen." : followed === false ? `Overriding the AI recommendation needs a rationale of ${MIN_OVERRIDE_RATIONALE}+ characters.` : "Rationale is missing."));
  // Whether the reason points to a fact can be checked. Whether the words are any good can't, so nothing here says so.
  if (decisionOk && s.filled && sourceOf(s, KEY.option) !== "demo") {
    const { fact } = s.decision, title = "Reason points to a fact";
    out.push(!fact ? c("PF014", "warn", 3, title, "The reason doesn't point to a fact.") : s.problem.cited.includes(fact) ? c("PF014", "pass", 3, title, `The reason points to ${fact}, which is listed for this problem.`) : c("PF014", "warn", 3, title, `The reason points to ${fact}, which is about a different problem.`));
  }
  const now = standing(s, sc);
  if (opt && now) {
    const gone = leftOut(s, sc), names = gone.map((r) => r.title).join(", "), lost = gone.map((r) => r.without).join(" "), weak = `${opt.name} has a weak fit for the problem you defined. Expect it not to resolve the problem.`;
    const main = `The part that goes at the problem was left out: ${names}. ${lost}`;
    const said = now.fit === "weak" ? (now.gone === "none" ? weak : now.gone === "main" ? `${weak} Its main part was left out too: ${names}. ${lost}` : `${weak} Some of it was left out too: ${names}. ${lost}`)
      : now.gone === "main" ? main : now.gone === "part" ? `The ${now.fit} fit was for all of ${opt.name}, and some was left out: ${names}. ${lost}` : "";
    out.push(said ? c("PF006", "warn", 3, "Decision addresses the problem", said) : c("PF006", "pass", 3, "Decision addresses the problem", `${opt.name} has a ${now.fit} fit for the defined problem.`));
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
    const answers = (rs: typeof reqs) => counted.filter((id) => rs.some((r) => r.evidence.some((e) => e.id === id)));
    const lostIds = answers(reqs).filter((id) => !answers(active).includes(id));
    const weak = active.filter((r) => !r.evidence.some((e) => e.counted));
    if (broken.length) out.push(c("PF010", "fail", 4, "Requirements are traceable", `Broken trace for: ${broken.map((r) => r.id).join(", ")}.`));
    else if (weak.length) out.push(c("PF010", "warn", 4, "Requirements are traceable", `No evidence you classed as evidence supports: ${weak.map((r) => r.id).join(", ")}.`));
    // Links that exist aren't enough. What was kept has to answer the evidence behind this problem.
    else if (active.length && !answers(active).length) out.push(c("PF010", "warn", 4, "Requirements are traceable", "Every link holds, but nothing that was kept rests on the evidence cited for this problem."));
    else if (active.length && leftOut(s, sc).some((r) => r.main)) out.push(c("PF010", "warn", 4, "Requirements are traceable", `Every link holds, but the part that goes at the problem was left out: ${leftOut(s, sc).filter((r) => r.main).map((r) => r.title).join(", ")}.`));
    else if (active.length && lostIds.length) out.push(c("PF010", "warn", 4, "Requirements are traceable", `Every link holds, but nothing that was kept answers ${lostIds.join(", ")} any more.`));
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
