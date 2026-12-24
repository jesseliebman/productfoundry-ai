import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { BASELINE, decided, judge, MEETING_CLAIMS, SHORT, specified, statement, verdict, withFraming, withOption, withProblem } from "../prototypes/experience/story";
import { exportMarkdown } from "../src/core/export";
import { activeCriteria, contributions, requirements, review, setDecisionRationale, setVerified } from "../src/core/flow";
import { decisions, SOURCE_LABEL } from "../src/core/record";
import type { State } from "../src/core/types";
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
    for (const f of scenario.framings) expect(withFraming(f.id).problem.rationale).toMatch(new RegExp(`^${f.supports.length} `));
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
    expect(exportMarkdown(s)).toContain("You went against the AI");
  });
  it("carries a bad evidence call through to the final check", () => {
    const codes = (x: ReturnType<typeof withFraming>) => verdict(x).open.map((c) => c.code);
    expect(codes(withFraming("F1"))).not.toContain("PF002");
    expect(codes(judge(withFraming("F1"), "evidence"))).toContain("PF002");
    expect(codes(withProblem(judge(withFraming("F1"), "evidence"), "F2"))).toContain("PF002");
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

describe("experience prototype: the record says who decided what", () => {
  const LABELS = Object.values(SOURCE_LABEL);
  /** The shortest path up to the fix: one judgment, one problem. */
  const start = () => withProblem(judge(withFraming("F1"), "assumption"), "F1");
  const record = (s: State) => { const md = exportMarkdown(s); expect(md).not.toBeNull(); return md!; };
  /** Every line that states something, after the key at the top. */
  const facts = (md: string) => md.slice(md.indexOf("## What you decided")).split("\n").filter((l) => l.startsWith("- ") || (l.startsWith("|") && !l.startsWith("|---") && !l.includes("Where this came from")));
  const labels = (line: string) => LABELS.filter((x) => line.endsWith(`[${x}]`) || line.endsWith(`| ${x} |`));
  const yours = (md: string) => facts(md).filter((l) => labels(l)[0] === "decided by you");
  const line = (md: string, has: string) => { const all = facts(md).filter((l) => l.includes(has)); expect(all, has).toHaveLength(1); return all[0]!; };
  const reject = (s: State, id: string) => review(s, id, { status: "rejected", reason: "Left out of the first release" });
  const OWN = "Support tickets come first for us this quarter.";
  const PATHS: Record<string, () => State> = {
    "nothing pressed": () => withFraming("F1"),
    "only what's needed": () => withOption(start(), "O1"),
    "going against the AI": () => setDecisionRationale(withOption(start(), "O2"), OWN, "typed"),
    "a swapped problem": () => withProblem(withOption(start(), "O1"), "F2"),
    "a dropped requirement": () => reject(withOption(start(), "O1"), "O1-R3"),
  };

  it.each(Object.keys(PATHS))("%s: every line carries exactly one of the five origins", (name) => {
    const md = record(PATHS[name]!());
    expect(facts(md).length).toBeGreaterThan(40);
    for (const l of facts(md)) expect(labels(l), l).toHaveLength(1);
  });
  it("pressing only what's needed is credited with one judgment, one problem and one fix", () => {
    const s = PATHS["only what's needed"]!(), md = record(s);
    expect(decisions(s, scenario)).toHaveLength(3);
    // The same three, once in the summary and once where each belongs. Nothing else.
    expect(yours(md).map((l) => l.slice(0, 26))).toEqual([
      "- Judged one statement: \"S", "- Chose the problem: Selle", "- Chose the fix: Setup map",
      "| S05 | Setup takes too lo", "- Which problem: F1 [decid", "- Which fix: **Setup map**",
    ]);
    expect(facts(md).filter((l) => /^\| S\d\d /.test(l) && l.endsWith("filled in by the demo |"))).toHaveLength(13);
    expect(contributions(s).human).toMatchObject({ classified: 1, overridesOfAi: 1, accepted: 0, rejected: 0, verified: 0 });
    expect(md).not.toContain("Rationale (human)");
    expect(line(md, "separate observations support it")).toContain("[filled in by the demo]");
    expect(line(md, "O1-K1 is open")).toContain("[not reviewed]");
    expect(line(md, "O1-K1, one way")).toContain("[suggested by the simulated AI]");
    expect(md).not.toContain("mitigation adopted");
    expect(facts(md).filter((l) => l.includes("| kept by default |"))).toHaveLength(3);
    expect(md).not.toMatch(/accepted/i);
    expect(line(md, "**O1-R1-A1**")).toContain("[not verified]");
    for (const id of ["S06", "S07"]) expect(line(md, `- ${id}:`)).toContain("[filled in by the demo]");
  });
  it.each(Object.keys(PATHS))("%s: no check that rests on filled-in values reads as a pass", (name) => {
    const md = record(PATHS[name]!());
    for (const code of ["PF001", "PF003", "PF008"]) { expect(line(md, code)).toMatch(/^- DEFAULT .*demo defaults/); }
    expect(line(md, "PF012")).toMatch(/^- OPEN .*demo's default.*\[not reviewed\]/);
    if (name !== "going against the AI") expect(line(md, "PF005")).toMatch(/^- DEFAULT .*demo defaults/);
    for (const l of facts(md).filter((x) => x.startsWith("- PASS"))) expect(l).not.toContain("filled in by the demo");
  });
  it("nothing pressed credits nobody", () => {
    const md = record(withFraming("F1"));
    expect(yours(md)).toEqual([]);
    expect(md).toContain("You didn't decide anything in this record.");
  });
  it("a reason you typed is yours, and the record says you typed it", () => {
    const md = record(PATHS["going against the AI"]!());
    expect(line(md, "Rationale (human)")).toBe(`- Rationale (human), in your own words: "${OWN}" [decided by you]`);
    expect(line(md, "PF005")).toMatch(/^- PASS .*\[decided by you\]$/);
  });
  it("a swapped problem is yours and the fix that came with it isn't", () => {
    const md = record(PATHS["a swapped problem"]!());
    expect(line(md, "Which problem: F2")).toContain("[decided by you]");
    expect(line(md, "Which fix:")).toContain("[suggested by the simulated AI]");
    expect(line(md, "- Reason:")).toContain("[not reviewed]");
    expect(md).not.toContain("Rationale (human)");
    expect(yours(md).some((l) => l.includes("fix"))).toBe(false);
  });
  it("leaving something out is yours, and the reason nobody asked for isn't", () => {
    const md = record(PATHS["a dropped requirement"]!());
    expect(line(md, "| O1-R3 |")).toMatch(/left out by you, and you weren't asked why \| decided by you \|$/);
    expect(facts(md).filter((l) => l.includes("| kept by default |"))).toHaveLength(2);
    expect(line(md, "PF009")).toMatch(/^- DEFAULT /);
    expect(md).not.toContain("Left out of the first release");
  });
});

it("experience prototype makes no network call and never injects markup", () => {
  const src = ["main", "flow", "story", "scenario", "phone"].map((f) => readFileSync(`prototypes/experience/${f}.ts`, "utf8")).join("\n");
  expect(src).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/);
});
