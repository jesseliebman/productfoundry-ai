import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { BASELINE, decided, judge, MEETING_CLAIMS, SHORT, specified, statement, verdict, withFraming, withOption } from "../prototypes/experience/story";
import { exportMarkdown } from "../src/core/export";
import { activeCriteria, requirements, review, setDecisionRationale, setVerified } from "../src/core/flow";
import { canExport, validate } from "../src/core/validate";
import { PHONE_FEATURES } from "../prototypes/experience/phone";
import { scenario } from "../prototypes/experience/scenario";

/** Same swap the prototype build makes: the live rules run on the prototype's scenario. */
vi.mock("../src/data/scenario", () => import("../prototypes/experience/scenario"));

describe("experience prototype: the worked example", () => {
  it.each(["F1", "F2", "F3"])("%s: complete under the live app's own rules, and nothing is claimed as seen working", (f) => {
    const s = withFraming(f);
    expect(decided(s) && specified(s)).toBe(true);
    expect(canExport(validate(s))).toBe(true);
    expect(activeCriteria(s).some((c) => s.verified[c.id])).toBe(false);
    expect(verdict(s).title).toBe("Ready to try. Not ready to pitch.");
    expect(SHORT[f]).toBeTruthy();
    expect(statement(BASELINE[f]!).kind).toBe("evidence");
  });
  it("builds only on facts that exist, and gives every requirement a working piece of the phone", () => {
    const seen = new Set(scenario.statements.filter((x) => x.sourceType === "observation").map((x) => x.id));
    for (const f of scenario.framings) for (const id of f.supports) expect(seen.has(id), `${f.id} ${id}`).toBe(true);
    const rs = scenario.options.flatMap((o) => o.requirements);
    for (const r of rs) for (const id of r.evidence) expect(seen.has(id), `${r.id} ${id}`).toBe(true);
    expect(rs.map((r) => r.feature).sort()).toEqual([...PHONE_FEATURES].sort());
  });
  it("gives each problem a different best option", () => { expect(new Set(["F1", "F2", "F3"].map((f) => withFraming(f).decision.optionId)).size).toBe(3); });
  it("counts the supporting observations it claims", () => {
    expect(withFraming("F1").decision.rationale).toMatch(/^Three separate sources/);
    expect(scenario.framings.find((f) => f.id === "F1")!.supports).toHaveLength(3);
    expect(withFraming("F2").problem.rationale).toMatch(/^2 /);
  });
  it("shows only claims without an observation as meeting talk", () => { for (const id of MEETING_CLAIMS) expect(statement(id).sourceType).not.toBe("observation"); });
});

describe("experience prototype: a person's choices have consequences", () => {
  it("clears the reason and stops everything after it when the suggestion is overridden", () => {
    let s = withOption(withFraming("F1"), "O2");
    expect(s.decision.rationale).toBe("");
    expect(decided(s)).toBe(false);
    expect(exportMarkdown(s)).toBeNull();
    s = setDecisionRationale(s, "Too short");
    expect(decided(s)).toBe(false);
    s = setDecisionRationale(s, "Support tickets come first for us this quarter.");
    expect(decided(s)).toBe(true);
    expect(verdict(s).open.map((c) => c.code)).toContain("PF006");
    expect(exportMarkdown(s)).toContain("overrode the recommendation");
  });
  it("carries a bad evidence call through to the final check", () => {
    const codes = (x: ReturnType<typeof withFraming>) => verdict(x).open.map((c) => c.code);
    expect(codes(withFraming("F1"))).not.toContain("PF002");
    expect(codes(judge(withFraming("F1"), "evidence"))).toContain("PF002");
    expect(codes(withFraming("F2", true))).toContain("PF002");
  });
  it("stops at requirements when all are dropped", () => {
    let s = withFraming("F1");
    for (const r of requirements(s)) s = review(s, r.id, { status: "rejected", reason: "Left out of the first release" });
    expect(specified(s)).toBe(false);
  });
  it("changes the verdict only once every check has been seen working", () => {
    let s = withFraming("F1");
    for (const c of activeCriteria(s)) s = setVerified(s, c.id, true);
    expect(verdict(s).title).toBe("Ready to pitch, with open questions.");
  });
});

it("experience prototype makes no network call and never injects markup", () => {
  const src = ["main", "flow", "story", "scenario", "phone"].map((f) => readFileSync(`prototypes/experience/${f}.ts`, "utf8")).join("\n");
  expect(src).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/);
});
