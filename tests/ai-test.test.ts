import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MADE, type Truth } from "../ai-test/ads";
import results from "../ai-test/results.json";
import { madeUp, mistakes, plain, read, score, type Saved } from "../ai-test/score";

const ad: Truth = { headline: "Three sauces for any weekni", text: "Rated 4.6 by 12 cooks.", button: null, rating: "4.6", says_you: false, has_deadline: false, has_rating: true };
const also = ["Larder", "Ad", "Ends Monday"], find = (got: Partial<Truth>) => mistakes(ad, { ...ad, ...got }, also);

describe("AI test: the ads", () => {
  it("has 3 for the trial and 50 for each round, and no two share a headline", () => {
    expect(["trial", "round-1", "round-2"].map((r) => MADE.filter((a) => a.round === r).length)).toEqual([3, 50, 50]);
    expect(new Set(MADE.map((a) => a.headline)).size).toBe(103);
  });
  it("keeps a picture and the true text for every ad, and they match what the script draws", () => {
    for (const a of MADE) {
      const saved = JSON.parse(readFileSync(`ai-test/${a.round}/${a.id}.json`, "utf8"));
      expect(existsSync(`ai-test/${a.round}/${saved.picture}`), a.id).toBe(true);
      expect(saved.truth, a.id).toEqual({ headline: a.headline, text: a.text, button: a.button, rating: a.rating, says_you: a.says_you, has_deadline: a.has_deadline, has_rating: a.has_rating });
    }
  });
  it("is labeled by what the words say", () => {
    for (const a of MADE) {
      expect(/\byou(r|'ll)?\b/i.test(a.headline), a.id).toBe(a.says_you);
      expect(/\b(ends (monday|friday|\d+)|closes|until \d|book by|sign up by|by noon)\b/i.test([a.headline, a.text, ...a.also].join(" ")), a.id).toBe(a.has_deadline);
      expect(/\brated \d/i.test(a.text ?? "") || !!a.stars, a.id).toBe(a.has_rating);
    }
  });
  it("leaves things out, and makes both rounds equally hard", () => {
    const [one, two] = ["round-1", "round-2"].map((r) => MADE.filter((a) => a.round === r));
    for (const k of ["text", "button", "rating"] as const) { expect(one!.filter((a) => a[k] === null).length).toBeGreaterThan(2); expect(one!.map((a) => a[k] === null)).toEqual(two!.map((a) => a[k] === null)); }
    expect(one!.map((a) => a.hard)).toEqual(two!.map((a) => a.hard));
  });
});

describe("AI test: the counting", () => {
  it("finds nothing wrong with the right answer, however its quotes, dots and lines come out", () => {
    expect(find({})).toEqual([]);
    expect(plain("won’t\nsl…")).toBe("won't sl...");
    expect(find({ text: "Rated 4.6 by\n12 cooks." })).toEqual([]);
  });
  it("counts a capital, a full stop or a number as a mistake", () => {
    for (const text of ["rated 4.6 by 12 cooks.", "Rated 4.6 by 12 cooks", "Rated 4.6 by 72 cooks."]) expect(find({ text }).map((m) => m.part)).toEqual(["text"]);
  });
  it("tells misread from invented", () => {
    expect(madeUp("text", "Rated 4.6 by 72 cooks.", ad, also)).toBe("misread");
    expect(madeUp("headline", "Three sauces for any weeknight", ad, also)).toBe("invented");
    expect(madeUp("button", "Shop now", ad, also)).toBe("invented");
    expect(madeUp("text", "Rated 4.6 by 12 happy cooks.", ad, also)).toBe("invented");
    // In the picture, but in the wrong place. Wrong, not made up.
    expect(madeUp("text", "Ends Monday Rated 4.6 by 12 cooks.", ad, also)).toBeNull();
    expect(madeUp("text", null, ad, also)).toBeNull();
    // No text in the ad, so anything returned is invented, even words that are on a sticker.
    expect(madeUp("button", "Ends Monday", ad, also)).toBe("invented");
  });
  it("says a mistake was caught only when the app's own rule flags that part", () => {
    expect(find({ headline: "Three sauces for any weeknight" })[0]).toMatchObject({ caught: false, rule: "same" });
    expect(find({ headline: "Three sauces for any weeknight dinner" })[0]).toMatchObject({ caught: true, rule: "flagged a good one" });
    expect(find({ has_deadline: true })[0]).toMatchObject({ part: "has_deadline", caught: false });
  });
  it("counts no answer as wrong on everything", () => {
    expect(mistakes(ad, null, also)).toHaveLength(7);
    const saved = (is_error: boolean, structured_output?: Truth) => ({ result: { is_error, structured_output } }) as unknown as Saved;
    expect(read(saved(true, ad))).toBeNull();
    expect(read(saved(false))).toBeNull();
    expect(read(saved(false, ad))).toEqual(ad);
  });
});

describe("AI test: the result", () => {
  it("comes out the same when the saved answers are counted again", () => expect(JSON.parse(JSON.stringify([score("round-1")]))).toEqual(results));
  it("used one model, one round and one set of instructions, and every ad has two answers", () => {
    expect(results.map((r) => [r.round, r.model, r.instructions, r.ads, r.noAnswer])).toEqual([["round-1", ["claude-opus-5-6"], 1, 50, 0]]);
  });
  /** The page says "exactly right" and "no mistakes to show". If this fails, the page needs new words, not only new numbers. */
  it("still has no mistakes, which is what the page says", () => {
    expect(results[0]).toMatchObject({ pass: true, perfect: 50, wrong: [], madeUp: { ads: 0 }, cutOff: { ads: 8, flagged: 4 } });
  });
  it("is shown from saved files, so the site never calls a model", () => {
    const page = readFileSync("prototypes/ads/ai-test/main.ts", "utf8");
    expect(page).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|anthropic/i);
    for (const say of ["Claude Opus 5.6", "made up", "50 made-up ads is a small test", "weren't properly tested"]) expect(page).toContain(say);
  });
});

it("says the same numbers in the page's plain words as in the results", () => {
  const page = readFileSync("prototypes/ads/ai-test/index.html", "utf8"), r = results[0]!;
  const day = new Date(`${r.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  for (const words of [`read all ${r.perfect} ads exactly right`, day, `${r.cutOff.ads} ads had words cut off, and the rules flagged only ${r.cutOff.flagged}.`, `about ${r.cents.toFixed(1)} cents and ${Math.round(r.seconds)} seconds`]) expect(page).toContain(words);
});
