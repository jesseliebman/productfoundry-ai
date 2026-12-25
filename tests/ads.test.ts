import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ADS, LIMITS, MISREAD, SAMPLE } from "../prototypes/ads/data";
import { AI_PICK, allowed, byId, compare, credits, CUT_OFF, expected, FACTS, fromAddress, pickOf, planFile, START, targets, toAddress, TOP, TRAITS, TWINS, verdict, type State } from "../prototypes/ads/model";

const done: State = { start: "words", fixed: true, trait: "picture", out: true, pick: "picture", why: "twins" };
const src = (f: string) => readFileSync(`prototypes/ads/${f}`, "utf8");

describe("ads demo: the data", () => {
  it("has numbers that can be true", () => {
    expect(new Set(ADS.map((a) => a.id)).size).toBe(ADS.length);
    for (const a of ADS) { expect(a.taps).toBeLessThan(a.views); expect(a.signups).toBeLessThan(a.taps); }
  });
  it("changes only the picture between two runs of the same ad", () => {
    expect(TWINS).toHaveLength(2);
    for (const { without: a, with: b } of TWINS) {
      expect([a.picture, b.picture]).toEqual([false, true]);
      expect([a.headline, a.body, a.button, a.deadline, a.page, a.views]).toEqual([b.headline, b.body, b.button, b.deadline, b.page, b.views]);
    }
  });
  it("has one misread that fits every limit, so only a person could catch it", () => {
    expect(MISREAD.said).not.toBe(byId(SAMPLE)[MISREAD.field]);
    expect(MISREAD.said.length).toBeLessThanOrEqual(LIMITS[MISREAD.field]);
  });
  it("finds text over the limit by counting", () => expect(CUT_OFF.map((a) => a.name)).toEqual(["Knife set", "Spice box", "Kids' cooking"]));
  it("names no employer and uses none of the real job's figures", () => {
    const all = ["data.ts", "model.ts", "main.ts", "index.html"].map(src).join("\n");
    expect(all).not.toMatch(/amazon|walmart|nike|warner|58M|400K|21.hour|74.week|4.9x|3.4x/i);
  });
});

describe("ads demo: what the comparison says", () => {
  it("agrees with sums done by hand", () => {
    // With a deadline: 1,920 + 390 + 300 taps over 70,000 views.
    const others = ADS.filter((a) => !a.deadline);
    expect(compare("deadline", false).yes).toBeCloseTo((2610 / 70_000) * 1000);
    expect(compare("deadline", false).no).toBeCloseTo((others.reduce((n, a) => n + a.taps, 0) / others.reduce((n, a) => n + a.views, 0)) * 1000);
    expect(compare("deadline", true).yes).toBeCloseTo(13.8);
  });
  it("lets one ad mislead the averages, and the AI falls for it", () => {
    expect(TOP.name).toBe("Holiday pies");
    expect(AI_PICK).toBe("deadline");
    expect(compare("deadline", false).times).toBeGreaterThan(2);
    expect(compare("deadline", true).times).toBeLessThan(1);
    expect(compare("picture", true).times).toBeGreaterThan(compare("picture", false).times);
  });
  it("gives each change a different verdict", () => expect(TRAITS.map((t) => verdict(t).kind)).toEqual(["good", "bad", "so-so"]));
  it("never promises a gain for the one that falls apart", () => {
    expect(expected("deadline")).toBe(0);
    // Pictures: 74 sign-ups on five ads, times the smaller of the two measured lifts.
    expect(expected("picture")).toBe(Math.round((74 * (520 / 300 - 1)) / 10) * 10);
    expect(expected("page")).toBeGreaterThan(expected("picture"));
  });
  it("only suggests a change for ads that don't have it, most seen first", () => {
    for (const t of TRAITS) { const l = targets(t); expect(l.every((a) => !a[t])).toBe(true); expect(l.map((a) => a.views)).toEqual([...l.map((a) => a.views)].sort((a, b) => b - a)); }
  });
});

describe("ads demo: the visitor decides", () => {
  it("opens one step at a time", () => {
    expect([START, { ...START, start: "words" as const }, { ...done, trait: undefined }, { ...done, why: undefined }, done].map(allowed)).toEqual([0, 1, 2, 3, 4]);
  });
  it("asks for a new reason after a new pick, and keeps it for the same one", () => {
    expect(pickOf(done, "page").why).toBeUndefined();
    expect(pickOf(done, "picture").why).toBe("twins");
  });
  it("has no plan until there is a reason", () => { expect(planFile({ ...done, why: undefined })).toBeNull(); expect(planFile({ ...done, fixed: false })).toBeNull(); });
  it("writes the reason, the verdict and who did what into the plan", () => {
    for (const t of TRAITS) for (const why of [...Object.keys(FACTS[t]), "hunch"]) {
      const text = planFile({ ...done, pick: t, why })!;
      expect(text).toContain(verdict(t).why);
      expect(text).toContain("so is every number");
      expect(text).toContain("The demo checked the other 11 for you.");
    }
    expect(credits(done).at(-1)![1]).toContain("not what the AI picked");
    expect(credits({ ...done, pick: "deadline" }).at(-1)![1]).toContain("the same as the AI");
  });
  it("comes back from the address, and ignores what it can't read", () => {
    expect(fromAddress(new URLSearchParams(toAddress(done)))).toEqual(done);
    expect(allowed(fromAddress(new URLSearchParams("start=x&trait=y&pick=toString&why=z")))).toBe(0);
    expect(fromAddress(new URLSearchParams("pick=picture&why=toString")).why).toBeUndefined();
  });
  it("makes no network call and never injects markup", () => expect(["data.ts", "model.ts", "main.ts"].map(src).join("\n")).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/));
});
