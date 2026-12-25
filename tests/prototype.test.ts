import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { addWords, BASELINE, decided, FACT, factsFor, HUNCH, judge, leaveOut, markTried, MEETING_CLAIMS, pointTo, putBack, rating, reasonGap, oldReason, sayItWorks, SHORT, specified, statement, verdict, withFraming, withOption, withProblem } from "../prototypes/experience/story";
import { exportMarkdown } from "../src/core/export";
import { activeCriteria, activeRequirements, againstNow, aiRecommendation, banner, claim, contributions, fromLink, KEY, reach, requirements, review, setDecisionRationale, standing } from "../src/core/flow";
import { decisions, NO_COUNT, SOURCE_LABEL, testRule } from "../src/core/record";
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
    expect(scenario.framings.find((x) => x.id === f)!.supports).toContain(BASELINE[f]);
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
  it("stops everything after a fix is picked until there is a reason", () => {
    let s = withOption(withFraming("F1"), "O2");
    expect(s.decision.rationale).toBe("");
    expect(decided(s)).toBe(false);
    expect(exportMarkdown(s)).toBeNull();
    s = setDecisionRationale(s, "Too short", "typed");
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
    for (const r of requirements(s)) s = sayItWorks(markTried(s, r.id), r.id, true);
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
  const agree = (s: State) => pointTo(withOption(s, "O1"), "S11");
  const OWN = "Support tickets come first for us this quarter.";
  const PATHS: Record<string, () => State> = {
    "nothing pressed": () => withFraming("F1"),
    "only what's needed": () => agree(start()),
    "going against the AI": () => setDecisionRationale(withOption(start(), "O2"), OWN, "typed"),
    "a hunch": () => setDecisionRationale(withOption(start(), "O1"), HUNCH, "pressed"),
    "a fact and some words": () => addWords(pointTo(withOption(start(), "O3"), "S14"), "And sales wants it."),
    "a swapped problem": () => withProblem(agree(start()), "F2"),
    "a dropped requirement": () => leaveOut(agree(start()), "O1-R3"),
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
      "| S05 | Setup takes too lo", "- Which problem: F1 [decid", "- Which fix: **Setup map**", "- Rationale (human), a fac", "- PASS PF005 Decision reco", "- PASS PF014 Reason points",
    ]);
    expect(line(md, "Rationale (human)")).toBe(`- Rationale (human), a fact: S11: ${statement("S11").text} [decided by you]`);
    expect(facts(md).filter((l) => /^\| S\d\d /.test(l) && l.endsWith("filled in by the demo |"))).toHaveLength(13);
    expect(contributions(s).human).toMatchObject({ classified: 1, overridesOfAi: 1, accepted: 0, rejected: 0, verified: 0 });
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
    if (["nothing pressed", "a swapped problem"].includes(name)) expect(line(md, "PF005")).toMatch(/^- DEFAULT .*demo defaults/);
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
  /** ND-02 */
  it("a reason with no fact behind it says so, however it was given, and stays the visitor's choice", () => {
    for (const name of ["a hunch", "going against the AI"]) {
      const s = PATHS[name]!(), md = record(s);
      expect(decided(s), name).toBe(true);
      expect(line(md, "That reason doesn't point to a fact"), name).toContain("[decided by you]");
      expect(line(md, "PF014"), name).toBe("- OPEN PF014 Reason points to a fact: The reason doesn't point to a fact. [decided by you]");
      expect(decisions(s, scenario).join(), name).toContain("with no fact behind it");
      expect(reasonGap(s), name).toBe("This reason doesn't point to a fact.");
    }
    expect(line(record(PATHS["a hunch"]!()), "ready-made reason you pressed")).toContain(HUNCH);
  });
  it("a fact about another problem says that, and added words are kept apart from it", () => {
    const s = PATHS["a fact and some words"]!(), md = record(s);
    expect(line(md, "Rationale (human), a fact: S14")).toContain("It is about a different problem");
    expect(line(md, "in your own words")).toBe('- Rationale (human), in your own words: "And sales wants it." [decided by you]');
    expect(line(md, "PF014")).toMatch(/^- OPEN .*S14, which is about a different problem/);
    expect(reasonGap(s)).toBe("That fact is about a different problem.");
  });
  it("nobody is told their reason has no fact when they gave none", () => {
    for (const name of ["nothing pressed", "a swapped problem"]) { const md = record(PATHS[name]!()); expect(md).not.toContain("PF014"); expect(md).not.toContain("point to a fact"); }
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

describe("experience prototype: leaving things out", () => {
  const chosen = (f: string, o: string) => setDecisionRationale(withOption(withProblem(judge(withFraming("F1"), "assumption"), f), o), "A reason that is long enough.", "typed");
  const check = (s: State, code: string) => validate(s).find((c) => c.code === code)!;
  const best = (f: string) => aiRecommendation(f)!.optionId;
  const pairs = scenario.framings.flatMap((f) => scenario.options.map((o) => [f.id, o.id] as const));

  it.each(scenario.options.flatMap((o) => o.requirements.map((r) => [o.id, r.id] as const)))("%s without %s: the record says what's lost, and putting it back restores everything", (o, r) => {
    const f = scenario.framings.find((x) => best(x.id) === o)?.id ?? "F1", whole = chosen(f, o), less = leaveOut(whole, r), req = scenario.options.find((x) => x.id === o)!.requirements.find((x) => x.id === r)!;
    expect(check(whole, "PF006").status).toBe("pass");
    expect(check(whole, "PF010").status).toBe(best(f) === o || o === "O4" ? "pass" : "warn");
    expect(check(less, "PF006").status).toBe("warn");
    expect(check(less, "PF006").message).toContain(req.without);
    if (req.main) { expect(check(less, "PF006").message).toContain("goes at the problem"); expect(check(less, "PF010").status).toBe("warn"); }
    expect(exportMarkdown(less)).toContain(`What leaving that out weakens: ${req.without}`);
    const back = putBack(less, r);
    for (const c of ["PF006", "PF010", "PF011"]) expect(check(back, c)).toEqual(check(whole, c));
    expect(activeRequirements(back).map((x) => x.id)).toEqual(activeRequirements(whole).map((x) => x.id));
  });
  /** ND-01. Every problem, every option, every set of parts that leaves at least one in. */
  it.each(pairs)("%s with %s: the banner, the boss's question, the check and the record agree on what's left", (f, o) => {
    const opt = scenario.options.find((x) => x.id === o)!, ids = opt.requirements.map((r) => r.id), main = opt.requirements.find((r) => r.main)!.id;
    const said = (s: State) => ({ ...banner(s)!, record: /- How it looks now: (.*) \[/.exec(exportMarkdown(s)!)![1] });
    const whole = said(chosen(f, o));
    for (let bits = 0; bits < 7; bits++) {
      const out = ids.filter((_, i) => bits & (1 << i)), s = out.reduce(leaveOut, chosen(f, o)), now = said(s), at = `${f} ${o} without ${out.join(", ")}`;
      expect(standing(s)!.gone, at).toBe(out.includes(main) ? "main" : out.length ? "part" : "none");
      expect(now.record, at).toBe(now.said);
      // Praise only where the check passes.
      if (now.kind === "good") expect([check(s, "PF006").status, opt.fit[f]], at).toEqual(["pass", "strong"]);
      if (check(s, "PF006").status === "pass") expect(now.kind, at).not.toBe("bad");
      for (const r of opt.requirements.filter((x) => out.includes(x.id))) expect(check(s, "PF006").message, at).toContain(r.without);
      if (out.includes(main)) { expect(now.kind, at).toBe("bad"); expect(now.said, at).not.toBe(whole.said); }
      expect(said(out.reduce(putBack, s)), at).toEqual(whole);
    }
  });
  it("says it when nothing kept answers part of the evidence", () => {
    expect(check(leaveOut(chosen("F1", "O1"), "O1-R2"), "PF010").message).toContain("answers S03 any more");
  });
  it("a weak fix never gets a clean trace", () => {
    for (const [f, o] of pairs) if (scenario.options.find((x) => x.id === o)!.fit[f] === "weak") expect(check(chosen(f, o), "PF010").status, `${f} ${o}`).toBe("warn");
  });
  it("every option has one main part, and says what's lost without each part", () => {
    for (const o of scenario.options) { expect(o.requirements.filter((r) => r.main), o.id).toHaveLength(1); for (const r of o.requirements) expect(r.without, r.id).toBeTruthy(); }
  });
  /** ND-02 */
  it.each(pairs)("%s with %s: one press on a fact is enough, and each fact is real and says the same as its source", (f, o) => {
    const opt = scenario.options.find((x) => x.id === o)!, facts = factsFor(opt, f), open = withOption(chosen(f, o), o);
    expect(facts.length).toBeGreaterThanOrEqual(2);
    expect(new Set(facts.map((id) => FACT[id])).size).toBe(facts.length);
    expect(decided(open)).toBe(false);
    for (const id of facts) {
      expect(statement(id).sourceType, id).toBe("observation");
      // The short form never changes the number.
      expect(statement(id).text.startsWith(FACT[id]!.split(" ")[0]!), id).toBe(true);
      const s = pointTo(open, id);
      expect(decided(s) && canExport(validate(s)), id).toBe(true);
      expect(check(s, "PF014").status, id).toBe(s.problem.cited.includes(id) ? "pass" : "warn");
    }
    expect(decided(addWords(open, "Because I said so ok")), "words alone keep the choice").toBe(true);
    expect(check(addWords(open, "Because I said so ok"), "PF014").status).toBe("warn");
    expect(decided(addWords(open, "Because"))).toBe(false);
  });
  /** ND-03 */
  it.each(pairs)("%s with %s: the rating has a reason, and with the main part gone it's the reason that's lost", (f, o) => {
    const opt = scenario.options.find((x) => x.id === o)!, main = opt.requirements.find((r) => r.main)!, whole = rating(chosen(f, o)), less = rating(leaveOut(chosen(f, o), main.id));
    expect(whole.kind).toBe(opt.test ? "so-so" : { strong: "good", partial: "so-so", weak: "bad" }[opt.fit[f]!]);
    expect(whole.why).toMatch(/^[A-Z].+\.$/);
    expect(less).toMatchObject({ kind: "bad", why: main.without });
  });
  it.each(pairs)("%s with %s: an older link's reason becomes a fact, a hunch or a question, and is never made up", (f, o) => {
    const opt = scenario.options.find((x) => x.id === o)!;
    for (const why of ["1", "2", "3"]) {
      const old = oldReason(opt, f, why)!;
      expect(Object.keys(old)).toHaveLength(1);
      if (old.fact) { expect([o, why]).toEqual(["O2", "2"]); expect(factsFor(opt, f)).toContain(old.fact); }
      if (old.hunch) expect([opt.fit[f], why]).toEqual(["weak", "3"]);
    }
    for (const why of [null, "", "0", "4", "own", "hunch", "S01"]) expect(oldReason(opt, f, why)).toBeNull();
  });
  it("nothing works until it was tried", () => {
    const s = chosen("F1", "O1");
    expect(sayItWorks(s, "O1-R1", true)).toBe(s);
    const t = sayItWorks(markTried(s, "O1-R1"), "O1-R1", true), md = exportMarkdown(t)!;
    expect(md).toMatch(/\*\*O1-R1-A1\*\*.*You tried this and said it works\. \[decided by you\]/);
    expect(md).toMatch(/\*\*O1-R3-A1\*\*.*\[not verified\]/);
    expect(md).not.toContain("verified in prototype");
  });
  it("the number to move is a completion rate with a source, kept out of what the visitor judges", () => {
    expect(scenario.outcome).toMatchObject({ sourceType: "observation", source: "Trial records, last quarter" });
    expect(scenario.outcome!.text).toMatch(/^\d+% of the people who start a free trial finish setup\.$/);
    expect(scenario.statements.map((x) => x.id)).not.toContain(scenario.outcome!.id);
  });
  it("choices that came with a link credit nobody until somebody claims them", () => {
    const s = chosen("F1", "O1"), linked = fromLink(s, [KEY.statement("S05"), KEY.problem, KEY.option, KEY.reason]), md = exportMarkdown(linked)!;
    expect(md).toContain("You didn't decide anything in this record.");
    expect(md).not.toContain("Rationale (human)");
    expect(md).toContain('- Reason that came with the link: "A reason that is long enough." [not reviewed]');
    // Changing the problem doesn't make somebody else's judgment the visitor's.
    expect(exportMarkdown(withProblem(linked, "F2"))).toMatch(/\| S05 .*\| not reviewed \|/);
    expect(claim(linked)).toEqual(s);
  });
});

describe("experience prototype: the evidence against, and how a test decides", () => {
  const picked = (f: string, o: string) => pointTo(withOption(withProblem(judge(withFraming("F1"), "assumption"), f), o), factsFor(scenario.options.find((x) => x.id === o)!, f)[0]!);
  const cut = (s: State, ids: string[]) => ids.reduce((x, id) => leaveOut(x, id), s);
  /** ND-04 */
  it.each(scenario.framings.map((f) => [f.id, f] as const))("%s has an observed fact against it, and the record repeats it", (id, f) => {
    expect(statement(f.against!.id)).toMatchObject({ id: "S03", sourceType: "observation" });
    expect(FACT.S03).toMatch(/^58% /);
    const md = exportMarkdown(picked(id, "O1"))!;
    // The setup map hands a step to somebody because of S03, so that part is named. Without it, the fact still stands.
    expect(md).toContain(`- The strongest fact against it: S03: ${statement("S03").text} "Hand a step to somebody" is for that.`);
    expect(exportMarkdown(cut(picked(id, "O1"), ["O1-R2"]))!).toContain(`- The strongest fact against it: S03: ${statement("S03").text} ${f.against!.still}`);
    // The same fact can't sit on both sides without a word about why.
    expect(md.includes("It is listed above too")).toBe(f.supports.includes("S03"));
  });
  /** ND-08, ND-09: every problem, fix and set of kept parts. */
  it("what a fix goes after follows from the parts still in it, and never contradicts the fact against", () => {
    let seen = 0;
    for (const f of scenario.framings) for (const o of scenario.options) {
      const all = o.requirements.map((r) => r.id), base = picked(f.id, o.id);
      for (let mask = 0; mask < 2 ** all.length; mask++) {
        const s = cut(base, all.filter((_, i) => mask & (1 << i))), kept = o.requirements.filter((_, i) => !(mask & (1 << i)));
        const got = reach(s);
        expect(got.map((r) => r.id).sort()).toEqual([...new Set(scenario.framings.flatMap((x) => x.supports))].sort());
        for (const r of got) {
          expect(FACT[r.id]).toMatch(/^\d/);
          const now = !o.test && kept.some((x) => x.evidence.includes(r.id)), ever = !o.test && o.requirements.some((x) => x.evidence.includes(r.id));
          expect(r.reach).toBe(now ? "after" : ever ? "dropped" : "not");
          expect(r.mine).toBe(f.supports.includes(r.id));
          expect(r.parts.length > 0).toBe(ever);
        }
        expect(againstNow(s) === f.against!.still).toBe(got.find((r) => r.id === f.against!.id)!.reach !== "after");
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(80);
  });
  const test = scenario.options.find((o) => o.test)!, rule = test.test!;
  /** Chance of `from` or more finishing out of 20, when each finishes with chance p. */
  const atLeast = (from: number, p: number) => { let sum = 0; for (let k = from; k <= rule.of; k++) { let ways = 1; for (let i = 0; i < k; i++) ways = (ways * (rule.of - i)) / (i + 1); sum += ways * p ** k * (1 - p) ** (rule.of - k); } return sum; };
  /** ND-05 */
  it("the rule's numbers follow from the baseline", () => {
    expect(scenario.outcome!.text).toContain(rule.rate);
    const now = parseFloat(rule.rate) / 100;
    expect(rule.today).toBe(Math.round(now * rule.of));
    // Doing no better than today is never good enough to go again.
    expect(rule.again).toBeGreaterThan(rule.today);
    // Nothing changed: the rule says stop about 8 times in 10. A real jump to 60% is wrongly stopped about 1 time in 8.
    expect(1 - atLeast(rule.again, now)).toBeCloseTo(0.81, 2);
    expect(1 - atLeast(rule.again, 0.6)).toBeCloseTo(0.128, 3);
    // Nothing changed: build comes up about 1 time in 100. A real jump to 60%: only about 4 times in 10.
    expect(atLeast(rule.build, now)).toBeCloseTo(0.013, 3);
    expect(atLeast(rule.build, 0.6)).toBeCloseTo(0.416, 3);
    expect(1.96 * Math.sqrt((now * (1 - now)) / rule.of)).toBeCloseTo(0.21, 2);
  });
  it("the record states the baseline, the target, every result, the limit and the caution, for the test only", () => {
    const md = exportMarkdown(picked("F1", "O4"))!, says = testRule(rule);
    for (const x of ["Target for the test: 13 of 20 finish", says.today, ...says.results, rule.shows, rule.limit, rule.caution]) expect(md).toContain(`- ${x} [filled in by the demo]`);
    expect(says.results).toHaveLength(3);
    expect(md).not.toContain("Target: none");
    expect(md).not.toContain(NO_COUNT);
    expect(exportMarkdown(leaveOut(picked("F1", "O4"), "O4-R3"))).toContain(NO_COUNT);
    const build = exportMarkdown(picked("F1", "O1"))!;
    expect(build).toContain("Target: none");
    expect(build).not.toContain("How the test decides");
  });
  /** ND-07 */
  it("asks the QueryForge question the way the homepage does", () => {
    const src = readFileSync("prototypes/experience/flow.ts", "utf8");
    expect(src).toContain('"Which stores are people heading to?", "QueryForge"');
    expect(src).not.toMatch(/stick around/);
  });
});

describe("what a shared link shows", () => {
  it.each([["prototypes/experience/index.html", ""], ["index.html", "first-version/"]])("%s has every tag, with absolute addresses", (file, path) => {
    const html = readFileSync(file, "utf8"), site = "https://jesseliebman.github.io/productfoundry-ai/";
    const tag = (name: string) => new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`).exec(html)?.[1];
    for (const t of ["og:title", "og:description", "og:image:alt", "description"]) expect(tag(t), t).toBeTruthy();
    expect(tag("og:type")).toBe("website");
    expect(tag("og:url")).toBe(site + path);
    expect(html).toContain(`<link rel="canonical" href="${site}${path}" />`);
    expect(tag("og:image")).toBe(`${site}share.png`);
    expect(tag("twitter:card")).toBe("summary_large_image");
    expect(html).toMatch(/<link rel="icon" href="\.\.?\/icon\.svg"/);
    expect(html).not.toContain("ProductFoundry AI");
  });
  it("the picture is 1200x630 and under 300KB", () => {
    const png = readFileSync("prototypes/experience/public/share.png");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    expect(png.length).toBeLessThan(300_000);
  });
});

it("experience prototype makes no network call and never injects markup", () => {
  const src = ["main", "flow", "story", "scenario", "phone"].map((f) => readFileSync(`prototypes/experience/${f}.ts`, "utf8")).join("\n");
  expect(src).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/);
});
