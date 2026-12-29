import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ADS, HEADLINES, LIMITS, SAMPLE, WEEKS_IN_SHEET } from "../prototypes/ads/data";
import { AI_PICK, allowed, BROKEN, chance, chanceLine, compare, credits, expected, expectedLine, found, FACTS, fromAddress, howLong, NEEDS, outcome, outcomes, pickOf, plan, planFile, RAN, SIZE, START, targets, test, tooLong, toAddress, TOP, TOP_NEXT, TOP_WHY, TRAITS, TWINS, verdict, type State } from "../prototypes/ads/model";

const done: State = { start: "words", read: true, checked: true, trait: "you", out: true, tried: true, pick: "you", why: "twins" };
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
  /** AD-07. The old headline is still in there, word for word, with one thing added. */
  it("adds one thing to the headline and takes nothing away", () => {
    const old = test("you").now.headline, words = (t: string) => t.toLowerCase().split(" ");
    const added = { you: ["you"], deadline: ["today"], rating: ["[?]-star"] };
    for (const t of TRAITS) {
      const rest = words(old), extra = words(HEADLINES[t]).filter((w) => { if (w !== rest[0]) return true; rest.shift(); return false; });
      expect(rest, t).toEqual([]);
      expect(extra, t).toEqual(added[t]);
      expect(HEADLINES[t].length).toBeLessThanOrEqual(LIMITS.headline);
    }
    for (const { without: a, with: b } of TWINS) expect([[a.headline, b.headline]]).toEqual([a.name === "Soup class" ? ["Learn 3 soups in an hour", "You'll learn 3 soups in an hour"] : ["Dinner planned for the week", "Dinner planned for your week"]]);
  });
  /** AD-08 */
  it("never makes up a rating, and says what has to happen first on the screen and in the file", () => {
    expect(HEADLINES.rating).not.toMatch(/\d(\.\d)?-star|rated/i);
    expect(NEEDS.rating).toBe("This can't run until somebody has a real rating and legal has checked it.");
    expect(planFile({ ...done, pick: "rating", why: "average" })).toContain(NEEDS.rating);
    expect(planFile({ ...done, pick: "deadline", why: "average" })).toContain("Run it only on the sale's last day.");
    expect(planFile({ ...done, pick: "rating", why: "average" })).toContain("The sheet has no rating for this ad, so that part is blank.");
    expect(NEEDS.you).toBeUndefined();
  });
  // One pattern a line. Git ignores the file, because a list of what to keep out would publish it. Without it this is skipped.
  const PRIVATE = "tests/private-words.txt";
  it.skipIf(!existsSync(PRIVATE))("uses nothing on the private list", () => {
    const all = ["data.ts", "model.ts", "main.ts", "index.html"].map(src).join("\n");
    const words = readFileSync(PRIVATE, "utf8").split(/\r?\n/).map((w) => w.trim()).filter(Boolean);
    expect(words.length).toBeGreaterThan(0);
    // Gives the line number only, so a failure doesn't print the word.
    expect(words.flatMap((w, i) => (new RegExp(w, "i").test(all) ? [i + 1] : []))).toEqual([]);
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
  /** AD-09. Two pairs of ads are a reason to test, not proof, so nothing "holds up". */
  it("says no more than the data can, with one number in each verdict", () => {
    expect(TRAITS.map((t) => verdict(t).said)).toEqual(["Worth testing.", "It falls apart.", "It isn't proven."]);
    // 1,245 clicks with "you" and 700 without, from the same 45,000 views each.
    expect(verdict("you").why).toBe("Saying “you” got 1.8 times the clicks when the same ad ran both ways. But only two ads did.");
    // 13.8 clicks in 1,000 against 17.4.
    expect(verdict("deadline").why).toBe("Holiday pies did it alone. Without it, ads with a deadline got 21% fewer clicks than the rest.");
    expect(verdict("rating").why).toBe("Ads with a rating got 2.0 times the signups per click. But no ad ran both with one and without.");
    for (const t of TRAITS) { expect(verdict(t).why.match(/\d+(\.\d+)?/g)).toHaveLength(1); expect(verdict(t).sure).toContain(chanceLine(t)); }
  });
  /** AD-10 */
  it("asks why Holiday pies worked, instead of only leaving it out", () => {
    expect(TOP_WHY).toContain("96 of 276 signups");
    expect(TOP_NEXT).toContain("96 of 276 signups");
    for (const t of TRAITS) expect(planFile({ ...done, pick: t, why: "average" })).toContain(TOP_NEXT);
  });
  it("never promises a gain for the one that falls apart", () => {
    expect(expected("deadline")).toBeNull();
    expect(expectedLine("deadline")).toBe("No gain we can show.");
  });
  it("shows a range of signups for saying “you”, counted from signups and not from clicks", () => {
    // The two ads that ran both ways: 8 + 20 = 28 signups without "you", 13 + 36 = 49 with it, from the same 45,000 views each.
    const times = 49 / 28, spread = Math.exp(1.96 * Math.sqrt(1 / 28 + 1 / 49));
    expect(targets("you").reduce((n, a) => n + a.signups, 0)).toBe(74);
    const low = 74 * (times / spread - 1), high = 74 * (times * spread - 1);
    expect([low, high].map(Math.round)).toEqual([7, 132]);
    // Rounded outward, so it never looks tighter than it is.
    expect(expected("you")).toEqual({ low: 5, high: 135 });
    expect(expectedLine("you")).toBe("Maybe 5 to 135 more signups.");
  });
  it("gives no estimate for a rating, because no ad ran both with one and without", () => {
    expect(expected("rating")).toBeNull();
    expect(expectedLine("rating")).not.toMatch(/\d/);
  });
  it("only suggests a change for ads that don't have it, most seen first", () => {
    for (const t of TRAITS) { const l = targets(t); expect(l.every((a) => !a[t])).toBe(true); expect(l.map((a) => a.views)).toEqual([...l.map((a) => a.views)].sort((a, b) => b - a)); }
  });
});

describe("ads demo: could it be luck?", () => {
  it("counts every way to deal the label out to the 11 ads", () => {
    // 4 of 11 ads can say "you" 330 ways, 3 can have a rating 165 ways, 2 can have a deadline 55 ways.
    expect(chance("you")).toBeCloseTo(1 / 330, 10);
    expect(chance("rating")).toBeCloseTo(1 / 165, 10);
    expect(chance("deadline")).toBeCloseTo(22 / 55, 10);
  });
  it("says so for every trend, and never says a trend holds when it could be luck", () => {
    expect(chanceLine("you")).toBe("Without Holiday pies, ads that say “you” got 1.9 times the clicks. Luck alone makes a gap that big about 1 time in 330.");
    expect(chanceLine("deadline")).toBe("Luck alone makes a gap that big about 40 times in 100.");
    expect(chanceLine("rating")).toContain("about 1 time in 165.");
    for (const t of TRAITS) if (chance(t) >= 0.05) expect(verdict(t).kind).toBe("bad");
  });
  it("rules luck out for both ads that ran twice, even if everybody saw the ad five times", () => {
    expect(TWINS.map((w) => [w.low.toFixed(1), w.high.toFixed(1)])).toEqual([["1.5", "2.0"], ["1.6", "2.0"]]);
    for (const { without: a, with: b } of TWINS) {
      const p = (a.clicks + b.clicks) / (a.views + b.views), z = (b.clicks / b.views - a.clicks / a.views) / Math.sqrt(p * (1 - p) * (1 / a.views + 1 / b.views));
      expect(z / Math.sqrt(5)).toBeGreaterThan(3);
    }
    expect(verdict("you").sure[0]).toContain("by too much to be luck");
  });
});

describe("ads demo: the test's rule comes before the test", () => {
  /** How often the new headline beats the old by `more` people or better, adding up every possible result. */
  const passes = (people: number, more: number, old: number, next: number) => {
    const upTo = Math.ceil(people * next * 3), all = (p: number) => { const out = [(1 - p) ** people]; for (let k = 1; k <= upTo; k++) out.push(out[k - 1]! * ((people - k + 1) / k) * (p / (1 - p))); return out; };
    const a = all(old), b = all(next), atLeast = [...b]; for (let k = upTo - 1; k >= 0; k--) atLeast[k]! += atLeast[k + 1]!;
    return a.reduce((n, p, k) => n + p * (atLeast[k + more] ?? 0), 0);
  };
  it("rarely passes a headline that's no better, and usually passes one that is", () => {
    const { first } = test("you"), { clicks, signups } = SIZE;
    // 1,080 clicks from 90,000 views is 12 in 1,000. 27 signups is 3 in 10,000.
    const click = first.clicks / first.views, signup = first.signups / first.views;
    expect([click, signup]).toEqual([0.012, 0.0003]);
    for (const p of [passes(clicks.people, clicks.more, click, click), passes(signups.people, signups.more, signup, signup)]) { expect(p).toBeGreaterThan(0.015); expect(p).toBeLessThan(0.025); }
    for (const p of [passes(clicks.people, clicks.more, click, click * 1.25), passes(signups.people, signups.more, signup, signup * 2)]) { expect(p).toBeGreaterThan(0.8); expect(p).toBeLessThan(0.9); }
    // Half as many people would miss a real 25% more often than one time in five, with a rule just as strict.
    expect(passes(12_500, 35, click, click * 1.25)).toBeLessThan(0.8);
  });
  it("says how many people, how big a gap, and what to do either way", () => {
    expect(test("you").how).toBe("Show each version to 25,000 people, on the same days.");
    expect(test("you").rules).toEqual([
      "At least 50 more people clicked: it won. Rewrite the next ad.",
      "At least 50 fewer: it lost. Keep the old one.",
      "In between: inconclusive. Keep the old one for now. Neither is proven better. Don't run it longer just until something wins. Test a bigger change or another trend.",
    ]);
    expect(test("rating").how).toContain("80,000 people");
    expect(outcomes("rating").won).toContain("At least 15 more people signed up");
    expect(outcomes("rating").lost).toContain("At least 15 fewer");
    expect(test("rating").limit).toBe("Few people sign up, so this takes 160,000 people. In 6 weeks, the ad has had only 90,000 views.");
    for (const t of TRAITS) expect(test(t).rules.join(" ")).not.toContain("gets more");
  });
  it("calls a result won, lost or inconclusive, right up to the edge", () => {
    expect([350, 349, 300, 251, 250].map((after) => outcome("you", 300, after))).toEqual(["won", "inconclusive", "inconclusive", "inconclusive", "lost"]);
    expect([39, 38, 10, 9].map((after) => outcome("rating", 24, after))).toEqual(["won", "inconclusive", "inconclusive", "lost"]);
  });
  it("calls two headlines that do the same a winner about 2 times in 100, and a loser as often", () => {
    // Adds up every pair of results, and asks the demo's own rule about each one.
    for (const [t, p] of [["you", 0.012], ["rating", 0.0003]] as const) {
      const { people } = SIZE[t === "you" ? "clicks" : "signups"], upTo = Math.ceil(people * p * 3), chances = [(1 - p) ** people], total = { won: 0, lost: 0, inconclusive: 0 };
      for (let k = 1; k <= upTo; k++) chances.push(chances[k - 1]! * ((people - k + 1) / k) * (p / (1 - p)));
      chances.forEach((a, before) => chances.forEach((b, after) => { total[outcome(t, before, after)] += a * b; }));
      expect(total.won + total.lost + total.inconclusive).toBeCloseTo(1, 6);
      expect(total.lost).toBeCloseTo(total.won, 10);
      expect(total.lost).toBeGreaterThan(0.015); expect(total.lost).toBeLessThan(0.025);
      expect(test(t).odds).toContain("win about 2 times in 100, and lose about 2 times in 100");
    }
  });
  it("says how long it takes, from the sheet's own views", () => {
    // 90,000 views in 6 weeks is 15,000 a week. 50,000 people is 3.3 weeks of that, and 160,000 is 10.7.
    expect(WEEKS_IN_SHEET).toBe(6);
    expect(TRAITS.map((t) => howLong(t).weeks)).toEqual([4, 4, 11]);
    expect(howLong("you").says).toBe("That takes 4 weeks.");
    expect(howLong("rating").says).toBe("That takes 11 weeks, which is a long test.");
    expect(test("rating").counts).toContain("The ad gets about 15,000 views a week.");
  });
  it("counts sales, not weeks, for a headline that's only true on a sale's last day", () => {
    // 50,000 people at 15,000 / 7 a day is 23.3 days.
    expect(howLong("deadline").sales).toBe(24);
    expect(howLong("deadline").says).toContain("At one day a sale, that takes 24 sales");
  });
  it("says to look once at the end, and to check the split first", () => {
    // 3.29 × √50,000 is 736. 3.29 × √160,000 is 1,316.
    expect(test("you").checks.join(" ")).toMatch(/look once, at the end.*more than about 740 apart/);
    expect(test("rating").checks.join(" ")).toContain("With 160,000 people, luck almost never leaves them more than about 1,320 apart.");
  });
});

describe("ads demo: the visitor decides", () => {
  it("opens one step at a time", () => {
    expect([START, { ...START, start: "words" as const }, { ...done, trait: undefined }, { ...done, out: false, tried: false }, { ...done, why: undefined }, done].map(allowed)).toEqual([0, 0, 1, 1, 2, 3]);
    // Putting Holiday pies back doesn't close the way on again.
    expect(allowed({ ...done, out: false })).toBe(3);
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
      const p = plan({ ...done, pick: t, why })!;
      for (const line of [p.why, ...p.v.sure, ...p.who.flat(), p.next, p.run.how, p.run.long, ...p.run.rules, ...p.run.checks, p.run.odds, p.run.limit, p.run.counts, p.works, p.risk, p.start]) expect(text).toContain(line);
      expect(text.includes("No fact is behind this yet.")).toBe(why === "hunch");
      expect(text.includes("the numbers don't back it")).toBe(t === "deadline");
    }
    expect(credits("you")[0]![1]).toContain("not the one the AI picked");
    expect(credits("deadline")[0]![1]).toContain("the same one the AI picked");
    // The visitor never chose these, so they're never credited with them.
    expect(credits("you")[1]).toEqual(["The app: first ad, test size, pass mark.", "That's the ad with the most views, 25,000 people for each version, and at least 50 more who clicked."]);
    expect(credits("rating")[2]![1]).toContain("It left the rating blank.");
  });
  it("comes back from the address, and ignores what it can't read", () => {
    expect(fromAddress(new URLSearchParams(toAddress(done)))).toEqual(done);
    expect(allowed(fromAddress(new URLSearchParams("start=x&trait=y&pick=toString&why=z")))).toBe(0);
    expect(fromAddress(new URLSearchParams("pick=you&why=toString")).why).toBeUndefined();
  });
  it("makes no network call and never injects markup", () => expect(["data.ts", "model.ts", "test-math.ts", "main.ts", "flow.ts", "dom.ts", "your-test/main.ts"].map(src).join("\n")).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/));
});

describe("what a shared link shows", () => {
  const html = src("index.html"), site = "https://jesseliebman.github.io/productfoundry-ai/";
  it("has every tag, with absolute addresses", () => {
    const tag = (name: string) => new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`).exec(html)?.[1];
    for (const t of ["og:title", "og:description", "og:image:alt", "description"]) expect(tag(t), t).toBeTruthy();
    expect(tag("og:type")).toBe("website"); expect(tag("og:url")).toBe(site); expect(tag("og:image")).toBe(`${site}share.png`); expect(tag("twitter:card")).toBe("summary_large_image");
    expect(html).toContain(`<link rel="canonical" href="${site}" />`); expect(html).toMatch(/<link rel="icon" href="\.\/icon\.svg"/);
    expect(html).not.toContain("ProductFoundry AI");
  });
  it("has a picture that is 1200x630 and under 300KB", () => { const png = readFileSync("prototypes/ads/public/share.png"); expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]); expect(png.length).toBeLessThan(300_000); });
});

it("offers the other two apps by name, so each fits on one line", () => { expect(src("flow.ts")).toContain('["ca", "Capability Atlas", '); expect(src("flow.ts")).toContain('["qf", "QueryForge", '); });
it("never sends anybody to another version, or names one", () => { for (const f of ["main.ts", "data.ts", "model.ts", "flow.ts", "index.html", "ai-test/main.ts", "test-math.ts", "your-test/main.ts"]) expect(src(f), f).not.toMatch(/(first|second|earlier|older)[ -]version/i); });
