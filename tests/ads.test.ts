import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ADS, SAMPLE } from "../prototypes/ads/data";
import { AI_PICK, allowed, BROKEN, compare, credits, expected, found, FACTS, fromAddress, pickOf, planFile, RAN, START, targets, test, tooLong, toAddress, TOP, TRAITS, TWINS, verdict, type State } from "../prototypes/ads/model";

const done: State = { start: "words", read: true, checked: true, trait: "you", out: true, pick: "you", why: "twins" };
const src = (f: string) => readFileSync(`prototypes/ads/${f}`, "utf8");

describe("ads demo: the data", () => {
  it("has numbers that can be true", () => {
    expect(new Set(ADS.map((a) => a.id)).size).toBe(ADS.length);
    for (const a of RAN) { expect(a.clicks).toBeLessThan(a.views); expect(a.signups).toBeLessThan(a.clicks); }
  });
  it("changes only the headline between two runs of the same ad", () => {
    expect(TWINS).toHaveLength(2);
    for (const { without: a, with: b } of TWINS) {
      expect([a.you, b.you]).toEqual([false, true]);
      expect([a.body, a.button, a.deadline, a.rating, a.views]).toEqual([b.body, b.button, b.deadline, b.rating, b.views]);
    }
  });
  it("sorts the ads by what their words really say", () => {
    for (const a of ADS) {
      expect(/\byou/i.test(a.headline), a.name).toBe(a.you);
      expect(/\brated \d/i.test(a.body), a.name).toBe(a.rating);
      expect(/\b(last|ends)\b/i.test(`${a.headline} ${a.body}`), a.name).toBe(a.deadline);
    }
  });
  it("finds the cut off, the hidden and the never run in the first pass", () => {
    expect(found("cut").map((a) => a.name)).toEqual(["Knife set", "Spice box", "Kids' cooking"]);
    expect(found("hidden").map((a) => a.name)).toEqual(["Cake tins"]);
    expect(found("off").map((a) => a.name)).toEqual(["Tea class"]);
    expect(BROKEN).toHaveLength(5);
    // An ad the app won't show can't have been seen.
    for (const a of [...found("hidden"), ...found("off")]) expect(a.views).toBe(0);
  });
  it("tests one thing at a time, on the ad the visitor read, in words that pass the rules", () => {
    for (const t of TRAITS) {
      const { first, now, next } = test(t);
      expect(first.id).toBe(SAMPLE);
      expect([tooLong(now), tooLong(next)]).toEqual([[], []]);
      expect([now.body, now.button]).toEqual([next.body, next.button]);
      expect(now.headline).not.toBe(next.headline);
    }
  });
  it("names no employer and uses none of the real job's figures", () => {
    const all = ["data.ts", "model.ts", "main.ts", "index.html"].map(src).join("\n");
    expect(all).not.toMatch(/amazon|walmart|nike|warner|58M|400K|21.hour|35 rows|70 col|74.week|4.9x|3.4x/i);
  });
});

describe("ads demo: what the comparison says", () => {
  it("agrees with sums done by hand", () => {
    // With a deadline: 1,920 + 390 + 300 clicks over 70,000 views.
    const others = RAN.filter((a) => !a.deadline);
    expect(compare("deadline", false).yes).toBeCloseTo((2610 / 70_000) * 1000);
    expect(compare("deadline", false).no).toBeCloseTo((others.reduce((n, a) => n + a.clicks, 0) / others.reduce((n, a) => n + a.views, 0)) * 1000);
    expect(compare("deadline", true).yes).toBeCloseTo(13.8);
  });
  it("lets one ad mislead the averages, and the AI falls for it", () => {
    expect(TOP.name).toBe("Holiday pies");
    expect(AI_PICK).toBe("deadline");
    expect(compare("deadline", false).times).toBeGreaterThan(2);
    expect(compare("deadline", true).times).toBeLessThan(1);
    expect(compare("you", true).times).toBeGreaterThan(compare("you", false).times);
  });
  it("gives each change a different verdict", () => expect(TRAITS.map((t) => verdict(t).kind)).toEqual(["good", "bad", "so-so"]));
  it("never promises a gain for the one that falls apart", () => {
    expect(expected("deadline")).toBe(0);
    // Saying "you": 74 signups on five ads, times the smaller of the two measured lifts.
    expect(expected("you")).toBe(Math.round((74 * (520 / 300 - 1)) / 10) * 10);
    expect(expected("rating")).toBeGreaterThan(expected("you"));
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
    expect(pickOf(done, "rating").why).toBeUndefined();
    expect(pickOf(done, "you").why).toBe("twins");
  });
  it("has no plan until there is a reason", () => { expect(planFile({ ...done, why: undefined })).toBeNull(); expect(planFile({ ...done, checked: false })).toBeNull(); });
  it("writes the reason, the verdict and who did what into the plan", () => {
    for (const t of TRAITS) for (const why of [...Object.keys(FACTS[t]), "hunch"]) {
      const text = planFile({ ...done, pick: t, why })!;
      expect(text).toContain(verdict(t).why);
      expect(text).toContain("so is every number");
      expect(text).toContain("5 with a problem");
    }
    expect(credits(done)[2]![1]).toContain("not the one the AI picked");
    expect(credits({ ...done, pick: "deadline" })[2]![1]).toContain("the same one as the AI");
  });
  it("comes back from the address, and ignores what it can't read", () => {
    expect(fromAddress(new URLSearchParams(toAddress(done)))).toEqual(done);
    expect(allowed(fromAddress(new URLSearchParams("start=x&trait=y&pick=toString&why=z")))).toBe(0);
    expect(fromAddress(new URLSearchParams("pick=you&why=toString")).why).toBeUndefined();
  });
  it("makes no network call and never injects markup", () => expect(["data.ts", "model.ts", "main.ts"].map(src).join("\n")).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/));
});
