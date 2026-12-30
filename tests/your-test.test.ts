import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exactOdds, explain, judge, liftLine, per1000, planTest, readNumber, readPlan, readResult, sizeFor, splitGap, splitLine, weeksFor, type Result } from "../prototypes/ads/test-math";

const r = (oldPeople: number, oldActs: number, newPeople: number, newActs: number): Result => ({ oldPeople, oldActs, newPeople, newActs });
const typed = (oldPeople: string, oldActs: string, newPeople: string, newActs: string) => readResult({ oldPeople, oldActs, newPeople, newActs });
const plan = (rate: string, gain: string, aWeek: string) => readPlan({ rate, gain, aWeek });
/** Nothing on the page may ever say these. */
const BROKEN = /NaN|Infinity|undefined|null|e\+/;

describe("your test: reading the result", () => {
  it("calls the example inconclusive, though it's 20% ahead", () => {
    // 0.006 apart, give or take 1.96 × √(0.03 × 0.97 / 2,000 + 0.036 × 0.964 / 2,000) = 0.01107.
    expect(explain(r(2000, 60, 2000, 72)).why).toEqual(["In this test, the new ad did 20% better.", "For every 1,000 people, the new ad likely gets from 5.1 fewer to 17 more.", "So the new one could be worse, better or the same."]);
  });
  it("gives the range for another test that's 20% ahead", () => {
    const e = judge(r(1000, 40, 1000, 48));
    // 0.008 apart, give or take 1.96 × √(0.04 × 0.96 / 1,000 + 0.048 × 0.952 / 1,000) = 0.01797.
    expect([e.low, e.high].map((n) => +n.toFixed(5))).toEqual([-0.00997, 0.02597]);
    expect(explain(r(1000, 40, 1000, 48)).why).toEqual(["In this test, the new ad did 20% better.", "For every 1,000 people, the new ad likely gets from 10 fewer to 26 more.", "So the new one could be worse, better or the same."]);
    expect(explain(r(1000, 40, 1000, 48)).next).toContain("Don't run it longer just until something wins.");
  });
  it("gives every answer", () => {
    const answers: [Result, string, string][] = [
      [r(1000, 40, 1000, 70), "won", "It won."],
      [r(1000, 70, 1000, 40), "lost", "It lost."],
      [r(1000, 40, 1000, 40), "inconclusive", "Inconclusive."],
      [r(1000, 40, 1200, 90), "split", "Check the split first."],
      [r(1000, 9, 1000, 12), "few", "Too few to say."],
      [r(1000, 9, 1000, 30), "won", "It won."],
      [r(1000, 0, 1000, 300), "won", "It won."],
      [r(1000, 300, 1000, 0), "lost", "It lost."],
      [r(60, 2, 60, 4), "few", "Too few to say."],
      [r(1e9, 0, 1e9, 5e8), "won", "It won."],
      [r(1000, 0, 1000, 0), "few", "Too few to say."],
      [r(1000, 991, 1000, 900), "lost", "It lost."],
      [r(1, 1, 1, 0), "few", "Too few to say."],
    ];
    for (const [x, answer, said] of answers) { const e = explain(x); expect([e.answer, e.said]).toEqual([answer, said]); expect(`${e.why.join(" ")} ${e.next}`).not.toMatch(BROKEN); }
  });
  it("turns at the edges: 59 clicks is inconclusive and 60 wins, 10 clicks is enough and 9 isn't", () => {
    // 59: 0.019 − 1.96 × 0.00969 is just above zero. 58: 0.018 − 1.96 × 0.00964 is just below.
    expect([58, 59].map((n) => judge(r(1000, 40, 1000, n)).answer)).toEqual(["inconclusive", "won"]);
    expect([9, 10].map((n) => judge(r(1000, n, 1000, 12)).answer)).toEqual(["few", "inconclusive"]);
    expect([990, 991].map((n) => judge(r(1000, n, 1000, 985)).answer)).toEqual(["inconclusive", "few"]);
  });
  it("puts a bad split ahead of everything else, at 3.29 × √ of everybody", () => {
    expect(splitGap(2000)).toBeCloseTo(147.13, 2);
    // 1,073 and 927 are 146 apart. 1,074 and 926 are 148.
    expect([judge(r(927, 40, 1073, 90)).answer, judge(r(926, 40, 1074, 90)).answer]).toEqual(["won", "split"]);
    expect(judge(r(10_000, 1, 100, 1)).answer).toBe("split");
    expect(splitLine(100)).toContain("more than about 32 apart");
  });
  it("calls two equal ads different about 5 times in 100", () => {
    // Every pair of results from 1,000 people each, when 40 in 1,000 click on both.
    const chances = [0.96 ** 1000]; for (let k = 1; k <= 120; k++) chances.push(chances[k - 1]! * ((1001 - k) / k) * (0.04 / 0.96));
    let wrong = 0; chances.forEach((a, i) => chances.forEach((b, j) => { if (["won", "lost"].includes(judge(r(1000, i, 1000, j)).answer)) wrong += a * b; }));
    expect(wrong).toBeGreaterThan(0.04); expect(wrong).toBeLessThan(0.06);
  });
  it("compares shares, not counts, when the groups aren't quite the same size", () => {
    expect(liftLine(r(1000, 50, 1100, 55))).toBe("Both ads did exactly the same.");
    expect(liftLine(r(1000, 50, 1000, 25))).toBe("In this test, the new ad did 50% worse.");
    expect(liftLine(r(100_000, 10_000, 100_000, 10_010))).toBe("In this test, the new ad did less than 1% better.");
    expect([0.0181, -0.0052, 0, 0.0000001, 1].map(per1000)).toEqual(["18 more", "5.2 fewer", "no difference", "less than 0.01 more", "1,000 more"]);
  });
});

describe("your test: planning the next one", () => {
  it("agrees with the sum done by hand", () => {
    // (1.96 + 0.8416)² = 7.849. 4% to 4.8%: 7.849 × (0.0384 + 0.045696) / 0.008². 4% to 4.4%: 7.849 × (0.0384 + 0.042064) / 0.004².
    expect(sizeFor(40, 20)).toBe(10_314);
    expect(sizeFor(40, 10)).toBe(39_473);
  });
  it("rounds up to whole weeks, and never says less than one", () => {
    expect([weeksFor(50_000, 15_000), weeksFor(30_000, 15_000), weeksFor(30_001, 15_000), weeksFor(5, 15_000)]).toEqual([4, 2, 3, 1]);
    // 20,628 people at 5,000 a week is 4.1 weeks.
    expect(planTest({ rate: 40, gain: 20, aWeek: 5000 })).toMatchObject({ people: "10,314", weeks: "5", long: false });
  });
  it("says so when it takes more than 8 weeks", () => {
    // 20,628 people in 8 weeks is 2,578.5 a week.
    expect([2579, 2578].map((aWeek) => planTest({ rate: 40, gain: 20, aWeek }).long)).toEqual([false, true]);
    expect(planTest({ rate: 40, gain: 20, aWeek: 2578 }).lines[0]).toMatch(/long test.*bigger change.*something more people do/);
  });
  it("never plans a test so small that the answer would be too few to say", () => {
    // 4 in 100 to 16 in 100 takes only 189 by the sum, and only 8 would act.
    expect(sizeFor(40, 300)).toBe(500);
    for (const [rate, gain] of [[40, 300], [1, 5000], [500, 99], [900, 11]] as const) { const n = sizeFor(rate, gain); expect(n * (rate / 1000)).toBeGreaterThanOrEqual(19.99); expect(n * (1 - (rate / 1000) * (1 + gain / 100))).toBeGreaterThanOrEqual(19.99); }
  });
  it("stays readable for numbers no test could reach", () => {
    for (const [rate, gain, aWeek] of [["0.0001", "0.0001", "1"], ["40", "0.001", "1,000"], [`0.${"0".repeat(200)}1`, "1", "5"], ["999", "0.1", "1000000000"], ["0.001", "9999999", "1"]] as const) {
      const { numbers } = plan(rate, gain, aWeek); expect(numbers).not.toBeNull();
      const p = planTest(numbers!); expect([p.people, p.weeks, ...p.lines].join(" ")).not.toMatch(BROKEN); expect(p.people.length).toBeLessThan(15);
    }
    expect(planTest({ rate: 0.0001, gain: 0.0001, aWeek: 1 })).toMatchObject({ people: "Over a billion", weeks: "Over 520", long: true });
  });
});

describe("your test: sentences that have to stay true", () => {
  it("never says 100% worse when somebody still acted", () => {
    expect(liftLine(r(1_000_000, 500_000, 1_000_000, 10))).toBe("In this test, the new ad did more than 99% worse.");
    expect(liftLine(r(1000, 40, 1000, 0))).toBe("In this test, the new ad did 100% worse.");
  });
  it("says a range once when both ends round to the same number", () => {
    expect(explain(r(1e9, 5e8, 1e9, 6.5e8)).why[1]).toBe("For every 1,000 people, the new ad likely gets about 150 more.");
    expect(explain(r(1e9, 10, 1e9, 40)).why[1]).toBe("For every 1,000 people, the new ad likely gets less than 0.01 more.");
  });
  it("counts the odds exactly when a number is small, so a huge gap still gets an answer", () => {
    // Fisher's test by hand. 0 and 5 of 10: 2 × C(10,5) ÷ C(20,5) = 504 / 15,504. 3 and 0 of 3: 2 × 1 ÷ C(6,3).
    expect(exactOdds(r(10, 0, 10, 5))).toBeCloseTo(504 / 15_504, 9);
    expect(exactOdds(r(3, 3, 3, 0))).toBeCloseTo(0.1, 9);
    expect(exactOdds(r(1000, 5, 1000, 5))).toBe(1);
    // Neither the order of the ads nor counting who didn't act changes it.
    for (const x of [r(1000, 9, 1010, 24), r(990, 12, 1000, 4)]) { const p = exactOdds(x); expect(exactOdds(r(x.newPeople, x.newActs, x.oldPeople, x.oldActs))).toBeCloseTo(p, 9); expect(exactOdds(r(x.oldPeople, x.oldPeople - x.oldActs, x.newPeople, x.newPeople - x.newActs))).toBeCloseTo(p, 9); }
    expect(explain(r(1000, 0, 1000, 300)).why).toEqual(["0 of 1,000 people clicked the old ad, and 300 of 1,000 clicked the new one.", "Luck alone rarely leaves a gap that big."]);
  });
  it("gives one short line and one thing to do with every answer, each short enough for one line of a phone", () => {
    const brief = (...n: [number, number, number, number]) => { const e = explain(r(...n)); expect(Math.max(e.short.length, e.act.length)).toBeLessThanOrEqual(39); return [e.short, e.act]; };
    expect(brief(2000, 60, 2000, 72)).toEqual(["20% better. That could be luck.", "Keep the old ad for now."]);
    expect(brief(2000, 72, 2000, 60)).toEqual(["17% worse. That could be luck.", "Keep the old ad."]);
    expect(brief(1000, 40, 1000, 40)).toEqual(["Even here. That doesn't prove a tie.", "Keep the old ad."]);
    expect(brief(1000, 40, 1000, 70)).toEqual(["75% better. Luck rarely does that.", "Use the new ad, if it's worth it."]);
    expect(brief(1000, 70, 1000, 40)).toEqual(["43% worse. Luck rarely does that.", "Keep the old ad."]);
    expect(brief(1000, 0, 1000, 300)).toEqual(["It's ahead. Luck rarely does that.", "Use the new ad, if it's worth it."]);
    expect(brief(1000, 300, 1000, 0)).toEqual(["It's behind. Luck rarely does that.", "Keep the old ad."]);
    expect(brief(1000, 9, 1000, 12)).toEqual(["Luck could easily do this.", "Keep the old ad for now."]);
    expect(brief(1000, 40, 1200, 90)).toEqual(["The two groups aren't the same size.", "Don't trust this result yet."]);
    expect(brief(1e9, 5e8, 1e9, 500_100_000)[0]).toBe("<1% better. Luck rarely does that.");
  });
  it("never cheers for the new ad when it's level or behind", () => {
    expect(explain(r(1000, 40, 1000, 48)).next).toMatch(/^Keep the old one for now\. Don't/);
    // It isn't proof that the new one is worse, either.
    expect(explain(r(1000, 40, 1000, 48)).why).toContain("So the new one could be worse, better or the same.");
    for (const n of [40, 35]) expect(explain(r(1000, 40, 1000, n)).next).toMatch(/^Keep the old one\. Don't/);
  });
  it("says so when a test would take more than a year", () => expect(planTest({ rate: 20, gain: 20, aWeek: 100 }).lines[0]).toContain("more than a year, so it isn't a test you can run"));
  it("repeats the gain as it was typed", () => {
    for (const [gain, says] of [[1234, "1,234%"], [12.5, "12.5%"], [100.5, "100.5%"], [1e-60, "less than 0.001%"]] as const) expect(planTest({ rate: 40, gain, aWeek: 5000 }).lines.join(" ")).toContain(`Finds ${says} gains `);
  });
  it("only says 8 times in 10 when that's the reason for the size, and never says a bigger gain helps when it can't", () => {
    // 4% to 12% takes 150 by the sum. The page asks for 500, which catches it 99 times in 100.
    expect(planTest({ rate: 40, gain: 200, aWeek: 5000 }).lines[0]).toContain("more than 8 times in 10");
    expect(planTest({ rate: 40, gain: 20, aWeek: 5000 }).lines[0]).toContain("about 8 times in 10");
    const rare = planTest({ rate: 0.5, gain: 1000, aWeek: 5000 }); expect(rare.long).toBe(true); expect(rare.lines[0]).not.toContain("bigger");
  });
  it("counts the weeks even when it takes over a billion people", () => expect(planTest({ rate: 0.01, gain: 3, aWeek: 1e9 })).toMatchObject({ people: "Over a billion", weeks: "4", long: false }));
  it("shows a small number as the example in a box that takes one", () => expect(plan("4%", "x", "x").problems).toEqual({ rate: "Use only a number, like 20.", gain: "Use only a number, like 20.", aWeek: "Use only a number, like 1,000." }));
});

describe("your test: what somebody types", () => {
  it("reads plain numbers, commas and spaces around them", () => expect(["1000", "1,000", " 1,000 ", "1,000,000", "1,0000", "007"].map((t) => readNumber(t))).toEqual([1000, 1000, 1000, 1_000_000, 10_000, 7].map((n) => ({ n }))));
  it("says what's wrong with everything else", () => {
    for (const [t, problem] of [["", "Type a number."], ["  ", "Type a number."], ["abc", "Use only a number, like 1,000."], ["1e5", "Use only a number, like 1,000."], ["Infinity", "Use only a number, like 1,000."], ["12 people", "Use only a number, like 1,000."], [",", "Use only a number, like 1,000."], [".", "Use only a number, like 1,000."],
      ["-5", "Use a number above zero."], ["−5", "Use a number above zero."], ["0", "Use a number above zero."], ["2.5", "Use a whole number."], ["4,5", "Check the comma. Write numbers like 1,000."], ["1,,000", "Check the comma. Write numbers like 1,000."], ["9".repeat(400), "Use 1,000,000,000 or less."]] as const) expect(readNumber(t), t).toEqual({ problem });
    expect(readNumber("0", { zero: true })).toEqual({ n: 0 });
    expect([readNumber("2.5", { parts: true }), readNumber(".5", { parts: true }), readNumber("20%", { percent: true })]).toEqual([{ n: 2.5 }, { n: 0.5 }, { n: 20 }]);
  });
  it("works nothing out until every box makes sense, and marks only the ones that don't", () => {
    expect(typed("1,000", "", "1,000", "x")).toEqual({ numbers: null, problems: { oldActs: "Type a number.", newActs: "Use only a number, like 1,000." } });
    expect(typed("1,000", "1,001", "1,000", "1,000").problems).toEqual({ oldActs: "That's more than saw it." });
    expect(typed("1,000", "0", "1,000", "1,000").numbers).toEqual(r(1000, 0, 1000, 1000));
  });
  it("won't plan for everybody, or more than everybody", () => {
    expect(plan("1000", "20", "5000").problems).toEqual({ rate: "Everybody does it already, so there's nothing to gain." });
    expect(plan("1001", "20", "5000").problems).toEqual({ rate: "Use a number below 1,000." });
    expect(plan("500", "100", "5000").problems).toEqual({ gain: "That's everybody, or more. Use a smaller gain." });
    expect(plan("0", "0", "0").problems).toEqual({ rate: "Use a number above zero.", gain: "Use a number above zero.", aWeek: "Use a number above zero." });
  });
});

it("has its own title, address and description for a shared link", () => {
  const html = readFileSync("prototypes/ads/your-test/index.html", "utf8"), at = "https://jesseliebman.github.io/productfoundry-ai/your-test/";
  expect(html).toContain("<title>ProductFoundry: Did your new ad win, or was it luck?</title>");
  expect(html).toContain(`<link rel="canonical" href="${at}" />`); expect(html).toContain(`property="og:url" content="${at}"`);
  expect(html).not.toMatch(/real AI/);
});
