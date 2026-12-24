import { describe, expect, it } from "vitest";
import { scenario } from "../src/data/scenario";
import { SimulatedDrafter } from "../src/core/drafter";
import { exportMarkdown, md } from "../src/core/export";
import {
  activeCriteria, activeRequirements, adoptFraming, aiRecommendation, chooseOption, classify, clearReview, completeJourney, contributions, countedCitations, editProblem, fill, KEY, sourceOf,
  followedAi, initialState, problemOrigin, reliedOn, requirements, review, setDecisionRationale, setDisposition, setProblemRationale, setRiskAction, setVerified, stepStatus, toggleCite,
} from "../src/core/flow";
import { READINESS_LABEL, canExport, readiness, validate, vagueWords } from "../src/core/validate";
import type { Scenario } from "../src/core/types";

const sc = scenario;
const code = (s: ReturnType<typeof initialState>, k: string) => validate(s, sc).find((x) => x.code === k);

describe("AC-01..07 scenario integrity", () => {
  it("has the required statement mix and sources", () => {
    expect(sc.statements.length).toBeGreaterThanOrEqual(14);
    const n = (k: string) => sc.statements.filter((x) => x.kind === k).length;
    expect(n("evidence")).toBeGreaterThanOrEqual(5);
    expect(n("assumption")).toBeGreaterThanOrEqual(3);
    expect(n("hypothesis")).toBeGreaterThanOrEqual(3);
    for (const x of sc.statements.filter((y) => y.kind === "evidence")) expect(x.sourceType).toBe("observation");
    for (const x of sc.statements.filter((y) => y.kind !== "evidence")) expect(x.sourceType).not.toBe("observation");
  });
  it("has 3 framings each citing >= 2 evidence statements", () => {
    expect(sc.framings).toHaveLength(3);
    for (const f of sc.framings) {
      expect(f.supports.length).toBeGreaterThanOrEqual(2);
      for (const id of f.supports) expect(sc.statements.find((x) => x.id === id)?.kind).toBe("evidence");
    }
  });
  it("has 3 options with tradeoffs, 2 risks with mitigations, fit for every framing, >=3 requirements with Given/When/Then", () => {
    expect(sc.options).toHaveLength(3);
    for (const o of sc.options) {
      expect(o.benefits.length).toBeGreaterThan(0);
      expect(o.costs.length).toBeGreaterThan(0);
      expect(o.risks.length).toBeGreaterThanOrEqual(2);
      for (const r of o.risks) expect(r.mitigation.length).toBeGreaterThan(10);
      for (const f of sc.framings) expect(["strong", "partial", "weak"]).toContain(o.fit[f.id]);
      expect(o.requirements.length).toBeGreaterThanOrEqual(3);
      for (const r of o.requirements) {
        expect(r.feature).toBeTruthy();
        expect(r.criteria.length).toBeGreaterThanOrEqual(1);
        for (const a of r.criteria) expect(a.given && a.when && a.then).toBeTruthy();
      }
    }
  });
  it("every referenced id exists and ids are unique", () => {
    const sIds = new Set(sc.statements.map((x) => x.id));
    expect(sIds.size).toBe(sc.statements.length);
    const all = [...sc.framings.flatMap((f) => [f.id]), ...sc.options.flatMap((o) => [o.id, ...o.risks.map((r) => r.id), ...o.requirements.flatMap((r) => [r.id, ...r.criteria.map((a) => a.id)])])];
    expect(new Set(all).size).toBe(all.length);
    for (const f of sc.framings) for (const id of [...f.supports, ...f.reliesOn]) expect(sIds.has(id), id).toBe(true);
    for (const o of sc.options) {
      for (const id of o.reliesOn) expect(sIds.has(id), id).toBe(true);
      for (const r of o.requirements) for (const id of r.evidence) expect(sIds.has(id), id).toBe(true);
      for (const f of sc.framings) expect(o.fit[f.id]).toBeDefined();
    }
  });
  it("reliesOn items are assumptions or hypotheses, never evidence", () => {
    for (const o of [...sc.framings, ...sc.options]) for (const id of o.reliesOn) expect(sc.statements.find((x) => x.id === id)?.kind).not.toBe("evidence");
  });
  it("drafted requirement text has no vague wording", () => {
    for (const o of sc.options) for (const r of o.requirements) expect(vagueWords(`${r.title} ${r.text} ${r.criteria.map((c) => `${c.given} ${c.when} ${c.then}`).join(" ")}`), r.id).toEqual([]);
  });
  it("simulated drafter is labeled and not live (AC-19 honesty)", () => {
    const d = SimulatedDrafter(sc);
    expect(d.live).toBe(false);
    expect(d.label).toMatch(/Simulated/);
    expect(d.options()).toHaveLength(3);
  });
});

describe("AC-08..10 frame", () => {
  it("at least one AI suggestion differs from the scenario kind", () => {
    expect(sc.statements.some((x) => x.aiSuggestion !== x.kind)).toBe(true);
  });
  it("step 1 is incomplete until all statements are classified", () => {
    let s = initialState();
    expect(stepStatus(s, sc)[0]!.complete).toBe(false);
    for (const x of sc.statements.slice(0, -1)) s = classify(s, x.id, x.kind);
    expect(stepStatus(s, sc)[0]!.complete).toBe(false);
    s = classify(s, sc.statements.at(-1)!.id, "assumption");
    expect(stepStatus(s, sc)[0]!.complete).toBe(true);
  });
  it("later steps stay locked until earlier steps complete", () => {
    const st = stepStatus(initialState(), sc);
    expect(st.map((x) => x.unlocked)).toEqual([true, false, false, false, false, false]);
  });
  it("later steps are not marked complete before earlier work is done", () => {
    const st = stepStatus(initialState(), sc);
    expect(st.map((x) => x.complete)).toEqual([false, false, false, false, false, false]);
    expect(st[3]!.reasons.join(" ")).toMatch(/Decide on an option first/);
  });
  it("updates are immutable", () => {
    const a = initialState();
    const b = classify(a, "S01", "evidence");
    expect(a.classifications.S01).toBeUndefined();
    expect(b.classifications.S01).toBe("evidence");
  });
});

describe("AC-11..13 define", () => {
  const framed = () => {
    let s = initialState();
    for (const x of sc.statements) s = classify(s, x.id, x.kind);
    return adoptFraming(s, sc, "F1");
  };
  it("tracks whether the AI framing was accepted or modified by the human", () => {
    let s = framed();
    expect(problemOrigin(s, sc)).toBe("ai-accepted");
    s = editProblem(s, s.problem.statement + " Especially for first trips.");
    expect(problemOrigin(s, sc)).toBe("ai-modified");
    expect(problemOrigin(initialState(), sc)).toBe("none");
  });
  it("only statements the visitor classed as evidence count", () => {
    let s = framed();
    s = toggleCite(s, "S01");
    s = toggleCite(s, "S05"); // an assumption
    expect(s.problem.cited).toEqual(["S01", "S05"]);
    expect(countedCitations(s)).toEqual(["S01"]);
    const mislabeled = classify(s, "S05", "evidence");
    expect(countedCitations(mislabeled)).toEqual(["S01", "S05"]);
  });
  it("needs 2 counted citations and a rationale", () => {
    let s = toggleCite(framed(), "S01");
    s = setProblemRationale(s, "Because the funnel shows it.");
    expect(stepStatus(s, sc)[1]!.complete).toBe(false);
    s = toggleCite(s, "S03");
    expect(stepStatus(s, sc)[1]!.complete).toBe(true);
    expect(stepStatus(setProblemRationale(s, "short"), sc)[1]!.complete).toBe(false);
  });
  it("switching framing resets downstream work", () => {
    let s = completeJourney(sc);
    s = adoptFraming(s, sc, "F2");
    expect(s.decision.optionId).toBeNull();
    expect(s.problem.cited).toEqual([]);
    expect(Object.keys(s.reviews)).toHaveLength(0);
  });
});

describe("AC-14..18 decide", () => {
  const upToDecide = (framing = "F1") => {
    let s = initialState();
    for (const x of sc.statements) s = classify(s, x.id, x.kind);
    s = adoptFraming(s, sc, framing);
    for (const id of sc.framings.find((f) => f.id === framing)!.supports) s = toggleCite(s, id);
    return setProblemRationale(s, "Evidence agrees across sources.");
  };
  it("recommendation is deterministic: highest fit, then lower effort", () => {
    expect(aiRecommendation("F1", sc)!.optionId).toBe("O1");
    expect(aiRecommendation("F2", sc)!.optionId).toBe("O2");
    expect(aiRecommendation("F3", sc)!.optionId).toBe("O3");
    expect(aiRecommendation("F1", sc)).toEqual(aiRecommendation("F1", sc));
    expect(aiRecommendation(null, sc)).toBeNull();
    expect(aiRecommendation("F1", sc)!.explanation).toMatch(/Rule:/);
  });
  it("overriding the recommendation needs a 20+ character rationale", () => {
    let s = chooseOption(upToDecide("F1"), "O2");
    expect(followedAi(s, sc)).toBe(false);
    s = setDecisionRationale(s, "Safety first.");
    for (const id of reliedOn(s, sc)) s = setDisposition(s, id, "validate");
    expect(stepStatus(s, sc)[2]!.complete).toBe(false);
    expect(code(s, "PF005")!.status).toBe("fail");
    s = setDecisionRationale(s, "Safety comes before growth for first-timers.");
    expect(stepStatus(s, sc)[2]!.complete).toBe(true);
    expect(code(s, "PF005")!.status).toBe("pass");
  });
  it("following the recommendation needs only a short rationale", () => {
    let s = chooseOption(upToDecide("F1"), "O1");
    expect(followedAi(s, sc)).toBe(true);
    s = setDecisionRationale(s, "Best fit here.");
    for (const id of reliedOn(s, sc)) s = setDisposition(s, id, "accept-risk");
    expect(stepStatus(s, sc)[2]!.complete).toBe(true);
  });
  it("each relied-on assumption needs a disposition to complete the step", () => {
    let s = setDecisionRationale(chooseOption(upToDecide("F1"), "O1"), "Best fit here.");
    expect(reliedOn(s, sc).sort()).toEqual(["S06", "S07"]);
    expect(stepStatus(s, sc)[2]!.reasons.join(" ")).toMatch(/disposition/);
    expect(code(s, "PF007")!.status).toBe("fail");
    s = setDisposition(setDisposition(s, "S06", "accept-risk"), "S07", "validate");
    expect(code(s, "PF007")!.status).toBe("warn");
    s = setDisposition(s, "S07", "accept-risk");
    expect(code(s, "PF007")!.status).toBe("pass");
  });
  it("warns when the chosen option weakly fits the defined problem", () => {
    const s = setDecisionRationale(chooseOption(upToDecide("F1"), "O2"), "We want safety work regardless of this.");
    expect(code(s, "PF006")!.status).toBe("warn");
  });
  it("no requirements exist before a problem and decision (AC-18)", () => {
    expect(requirements(initialState(), sc)).toEqual([]);
    expect(requirements(upToDecide(), sc)).toEqual([]);
    expect(requirements(chooseOption(upToDecide(), "O1"), sc).length).toBe(3);
  });
});

describe("AC-19..22 specify", () => {
  const ready = () => {
    let s = completeJourney(sc);
    s = { ...s, reviews: {}, verified: {} };
    return s;
  };
  it("shows only the chosen option's requirements with full trace", () => {
    const reqs = requirements(completeJourney(sc), sc);
    expect(reqs.every((r) => r.optionId === "O1")).toBe(true);
    for (const r of reqs) {
      expect(r.trace.problemId).toBe("F1");
      expect(r.trace.decisionId).toBe("D-O1");
      expect(r.criteria.length).toBeGreaterThan(0);
      expect(r.evidence.length).toBeGreaterThan(0);
    }
  });
  it("modify and reject need a reason; accept does not", () => {
    let s = ready();
    s = review(s, "O1-R1", { status: "accepted" });
    s = review(s, "O1-R2", { status: "modified", text: "Guests confirm attendance with a role.", reason: "" });
    s = review(s, "O1-R3", { status: "rejected" });
    expect(stepStatus(s, sc)[3]!.reasons.join(" ")).toMatch(/reason for O1-R2/);
    expect(code(s, "PF009")!.status).toBe("fail");
    s = review(s, "O1-R2", { status: "modified", text: "Guests confirm attendance with a role.", reason: "Wording was too long" });
    s = review(s, "O1-R3", { status: "rejected", reason: "Out of scope this quarter" });
    expect(stepStatus(s, sc)[3]!.complete).toBe(true);
    expect(code(s, "PF009")!.status).toBe("pass");
  });
  it("modified text replaces the draft; original is preserved", () => {
    const s = review(ready(), "O1-R1", { status: "modified", text: "My wording.", reason: "Clearer" });
    const r = requirements(s, sc).find((x) => x.id === "O1-R1")!;
    expect(r.text).toBe("My wording.");
    expect(r.originalText).toMatch(/single link/);
  });
  it("flags evidence the visitor did not classify as evidence", () => {
    let s = completeJourney(sc);
    s = classify(s, "S11", "assumption");
    const r = requirements(s, sc).find((x) => x.id === "O1-R1")!;
    expect(r.evidence.find((e) => e.id === "S11")!.counted).toBe(false);
    expect(r.evidence.find((e) => e.id === "S01")!.counted).toBe(true);
  });
  it("requires every requirement reviewed and at least one kept", () => {
    let s = ready();
    expect(code(s, "PF008")!.status).toBe("fail");
    for (const r of requirements(s, sc)) s = review(s, r.id, { status: "rejected", reason: "Not this time" });
    expect(code(s, "PF008")!.message).toMatch(/No requirement accepted/);
    s = clearReview(s, "O1-R1");
    expect(requirements(s, sc).find((r) => r.id === "O1-R1")!.review).toBeUndefined();
  });
  it("vague-word lint catches weak wording in edits (AC-33)", () => {
    expect(vagueWords("Make it easy and seamless, etc.")).toEqual(expect.arrayContaining(["easy", "seamless", "etc"]));
    expect(vagueWords("Guests see the meeting point and time.")).toEqual([]);
    const s = review(completeJourney(sc), "O1-R1", { status: "modified", text: "Make sharing quick and easy.", reason: "Simpler" });
    expect(code(s, "PF013")!.status).toBe("warn");
  });
});

describe("AC-23..25 prototype contents", () => {
  it("only accepted or modified requirements contribute features and criteria", () => {
    let s = completeJourney(sc);
    s = review(s, "O1-R3", { status: "rejected", reason: "Deferred to next quarter" });
    s = review(s, "O1-R2", { status: "modified", text: "Guests confirm attendance.", reason: "Shorter" });
    const feats = activeRequirements(s, sc).map((r) => r.feature).sort();
    expect(feats).toEqual(["rsvp", "share"]);
    expect(activeCriteria(s, sc).map((c) => c.requirementId)).not.toContain("O1-R3");
  });
  it("tracks verified criteria and warns when some are unverified", () => {
    let s = completeJourney(sc);
    expect(code(s, "PF011")!.status).toBe("pass");
    const first = activeCriteria(s, sc)[0]!;
    s = setVerified(s, first.id, false);
    expect(code(s, "PF011")!.status).toBe("warn");
    expect(contributions(s, sc).human.verified).toBe(activeCriteria(s, sc).length - 1);
  });
});

describe("AC-26..30 validation, readiness, export", () => {
  it("a fresh state is not ready and cannot export", () => {
    const checks = validate(initialState(), sc);
    expect(readiness(checks)).toBe("not-ready");
    expect(canExport(checks)).toBe(false);
    expect(exportMarkdown(initialState(), sc)).toBeNull();
  });
  it("a completed journey has no failures and exports", () => {
    const s = completeJourney(sc);
    const checks = validate(s, sc);
    expect(checks.filter((c) => c.status === "fail")).toEqual([]);
    expect(canExport(checks)).toBe(true);
    expect(exportMarkdown(s, sc)).toContain("# Decision record: Fernwood");
  });
  it("readiness distinguishes warnings from a clean pass", () => {
    const clean = completeJourney(sc);
    // completeJourney marks assumptions 'validate' (open), so expect warnings
    expect(readiness(validate(clean, sc))).toBe("ready-open");
    let s = clean;
    for (const id of reliedOn(s, sc)) s = setDisposition(s, id, "accept-risk");
    expect(readiness(validate(s, sc))).toBe("ready");
    expect(READINESS_LABEL[readiness(validate(s, sc))]).toBe("Ready");
  });
  it("warns when evidence is classed without an observation source (PF002) but does not block", () => {
    const s = classify(completeJourney(sc), "S05", "evidence");
    expect(code(s, "PF002")!.status).toBe("warn");
    expect(canExport(validate(s, sc))).toBe(true);
  });
  it("unmitigated risks warn (PF012)", () => {
    let s = completeJourney(sc);
    s = setRiskAction(s, "O1-K1", "accept");
    expect(code(s, "PF012")!.status).toBe("warn");
  });
  it("overrides of AI suggestions are counted and the AI/human split is reported (AC-28)", () => {
    let s = completeJourney(sc);
    const ct = contributions(s, sc);
    expect(ct.human.overridesOfAi).toBe(sc.statements.filter((x) => x.kind !== x.aiSuggestion).length);
    expect(ct.human.problem).toBe("ai-accepted");
    expect(ct.human.decisionFollowedAi).toBe(true);
    expect(ct.human.accepted).toBe(3);
    s = review(s, "O1-R1", { status: "rejected", reason: "Deferred for now" });
    expect(contributions(s, sc).human.rejected).toBe(1);
  });
  it("export contains the decision record, traceability matrix, who-did-what and evidence ids (AC-27)", () => {
    const out = exportMarkdown(completeJourney(sc), sc)!;
    for (const part of ["## Who did what", "## Problem definition (P1)", "## Decision (D-O1)", "## Traceability matrix", "## Acceptance criteria", "## Validation", "## Remaining risks", "Simulated AI", "S01", "O1-R1-A1"]) expect(out).toContain(part);
    expect(out).toContain("followed the recommendation");
  });
  it("export reflects an override and a modification", () => {
    let s = completeJourney(sc, { optionId: "O2" });
    s = setDecisionRationale(s, "Safety comes before growth for first-timers.");
    s = review(s, "O2-R1", { status: "modified", text: "Users download a route before a trip.", reason: "Plainer wording" });
    const out = exportMarkdown(s, sc)!;
    expect(out).toContain("overrode the recommendation");
    expect(out).toContain("Simulated AI draft, modified by human");
  });
  it("export is deterministic and escaped (AC-30)", () => {
    const s = completeJourney(sc);
    expect(exportMarkdown(s, sc)).toBe(exportMarkdown(s, sc));
    expect(md("a|b <script>\nx\\")).toBe("a\\|b &lt;script&gt; x\\\\");
    const evil = setProblemRationale(s, "bad | row <img src=x onerror=1>\n# heading");
    const out = exportMarkdown(evil, sc)!;
    expect(out).not.toContain("<img");
    expect(out).not.toMatch(/^# heading/m);
  });
  it("export is blocked by a failing check and allowed with only warnings", () => {
    let s = completeJourney(sc);
    s = review(s, "O1-R2", { status: "modified", text: "x", reason: "" });
    expect(exportMarkdown(s, sc)).toBeNull();
  });
});

describe("where a value came from", () => {
  it("a journey a person took credits them with all of it", () => {
    const s = completeJourney(sc), out = exportMarkdown(s, sc)!;
    expect(s.filled).toBeUndefined();
    expect(out).toContain(`- Human: classified ${sc.statements.length} statements`);
    expect(out).toContain("requirements accepted 3");
    expect(out.match(/Rationale \(human\)/g)).toHaveLength(2);
    expect(out.match(/mitigation adopted/g)).toHaveLength(2);
    expect(validate(s, sc).every((c) => c.source === undefined)).toBe(true);
  });
  it("a filled-in value isn't a person's until they set it", () => {
    let s = fill(classify(initialState(), "S01", "evidence"), KEY.statement("S01"));
    expect(sourceOf(s, KEY.statement("S01"))).toBe("demo");
    expect(contributions(s, sc).human.classified).toBe(0);
    s = classify(s, "S01", "evidence");
    expect(sourceOf(s, KEY.statement("S01"))).toBe("you");
    expect(contributions(s, sc).human.classified).toBe(1);
  });
});

describe("AC-34 scripted full journey (no DOM) across every option", () => {
  for (const f of sc.framings) {
    for (const o of sc.options) {
      it(`${f.id} -> ${o.id}`, () => {
        let s = completeJourney(sc as Scenario, { framingId: f.id, optionId: o.id });
        if (followedAi(s, sc) === false) s = setDecisionRationale(s, "Chosen deliberately despite the AI recommendation.");
        const st = stepStatus(s, sc);
        expect(st.slice(0, 5).every((x) => x.complete)).toBe(true);
        expect(st[5]!.unlocked).toBe(true);
        expect(canExport(validate(s, sc))).toBe(true);
        expect(exportMarkdown(s, sc)).toBeTruthy();
      });
    }
  }
});
