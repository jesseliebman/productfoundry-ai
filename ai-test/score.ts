/**
 * Counts how well the model did. Plain code, no AI: node ai-test/score.ts
 * It reads the true text and the raw answers, and writes results.json, which the page is built from.
 * How each thing is counted is in docs/AI_TEST_PLAN.md, which was written first.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tooLong } from "../prototypes/ads/model.ts";
import type { Truth } from "./ads.ts";

export const WORDS = ["headline", "text", "button"] as const, SORTS = ["says_you", "has_deadline", "has_rating"] as const;
type Part = (typeof WORDS)[number] | "rating" | (typeof SORTS)[number];
/** Unlike the true text, an answer can come back with no headline. Null means there was no usable answer at all. */
export type Answer = (Omit<Truth, "headline"> & { headline: string | null }) | null;
export interface Mistake { part: Part; truth: string | boolean | null; got: string | boolean | null; caught: boolean; madeUp: "misread" | "invented" | null; rule: "same" | "flagged a good one" | "missed a long one" }
/** Dollars for each million tokens. From the pricing page on 2026-12-25. */
export const PRICE = { input: 4, output: 20 };

/** The four things that don't count as a difference: line breaks, kinds of quotes, kinds of dots, kinds of dashes. */
export const plain = (t: string | null) => t === null ? null : t.normalize("NFC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...").replace(/[‐‑‒–—−]/g, "-").replace(/\s+/g, " ").trim();
const split = (t: string | null) => (plain(t) ?? "").toLowerCase().split(" ").map((w) => w.replace(/^[^\p{L}\p{N}$]+|[^\p{L}\p{N}%]+$/gu, "")).filter(Boolean);
/** The app's own rules, run on what the model returned. */
const flagged = (a: { headline: string | null; text: string | null; button: string | null }) => tooLong({ headline: a.headline ?? "", body: a.text ?? "", button: a.button ?? "" }).map((k) => (k === "body" ? "text" : k));

export function madeUp(part: "headline" | "text" | "button" | "rating", got: string | null, truth: Truth, also: string[]): Mistake["madeUp"] {
  if (!split(got).length) return null;
  const real = truth[part], seen = new Set([truth.headline, truth.text, truth.button, truth.rating, ...also].flatMap(split));
  const mine = split(got), theirs = split(real), wrong = mine.flatMap((w, i) => (seen.has(w) ? [] : [i]));
  if (real === null) return "invented";
  if (!wrong.length) return null;
  // The rest of a cut-off word is invented, not misread.
  const finished = (i: number) => i === theirs.length - 1 && mine[i]!.startsWith(theirs[i]!);
  return mine.length === theirs.length && !wrong.some(finished) ? "misread" : "invented";
}
export function mistakes(truth: Truth, answer: Answer, also: string[]): Mistake[] {
  const none: Record<(typeof WORDS)[number] | "rating", string | null> = { headline: null, text: null, button: null, rating: null }, got = answer ?? none, flags = flagged(got), should = flagged(truth), out: Mistake[] = [];
  for (const part of [...WORDS, "rating"] as const) {
    if (answer && plain(got[part]) === plain(truth[part])) continue;
    const isWord = part !== "rating", now = isWord && flags.includes(part), before = isWord && should.includes(part);
    out.push({ part, truth: truth[part], got: got[part], caught: now, madeUp: madeUp(part, got[part], truth, also), rule: now === before ? "same" : now ? "flagged a good one" : "missed a long one" });
  }
  for (const part of SORTS) if (!answer || answer[part] !== truth[part]) out.push({ part, truth: truth[part], got: answer ? answer[part] : null, caught: false, madeUp: null, rule: "same" });
  return out;
}

export interface Saved { picture: string; instructions: number; effort: string; sent: string; ms: number; failed_tries: string[]; response: { model: string; stop_reason: string | null; content: { type: string; text?: string }[]; usage: { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null } } }
export function read(saved: Saved): Answer {
  if (saved.response.stop_reason !== "end_turn") return null;
  try { return JSON.parse(saved.response.content.find((b) => b.type === "text")!.text!) as Truth; } catch { return null; }
}
/** What one answer cost, in cents. */
export const cents = (s: Saved) => (s.response.usage.input_tokens * PRICE.input + s.response.usage.output_tokens * PRICE.output) / 10_000;
const middle = (n: number[]) => { const s = [...n].sort((a, b) => a - b), m = s.length / 2; return s.length % 2 ? s[Math.floor(m)]! : (s[m - 1]! + s[m]!) / 2; };
const HERE = import.meta.dirname, json = <T>(f: string) => JSON.parse(readFileSync(`${HERE}/${f}`, "utf8")) as T;

export function score(round: string) {
  const ads = readdirSync(`${HERE}/${round}`).filter((f) => f.endsWith(".json")).sort().map((f) => json<{ id: string; picture: string; hard: string; truth: Truth; also: string[] }>(`${round}/${f}`));
  const runs = [1, 2].filter((r) => existsSync(`${HERE}/answers/${round}-run-${r}`)).map((r) => ads.map((a) => json<Saved>(`answers/${round}-run-${r}/${a.id}.json`)));
  const first = runs[0]!, second = runs[1], every = runs.flat(), of = ads.length;
  const list = ads.map((a, i) => ({ id: a.id, picture: a.picture, hard: a.hard, answered: read(first[i]!) !== null, mistakes: mistakes(a.truth, read(first[i]!), a.also) }));
  const right = (part: Part) => list.filter((a) => !a.mistakes.some((m) => m.part === part)).length;
  const all = list.flatMap((a) => a.mistakes), withMade = (k: Mistake["madeUp"][]) => list.filter((a) => a.mistakes.some((m) => k.includes(m.madeUp))).length;
  const key = (s: Saved) => { const a = read(s); return a && JSON.stringify([...WORDS, "rating" as const].map((k) => plain(a[k]) as unknown).concat(SORTS.map((k) => a[k]))); };
  const same = second ? first.filter((s, i) => key(s) !== null && key(s) === key(second[i]!)).length : null;
  const least = (share: number) => Math.ceil(share * of - 1e-9), atLeast = (n: number, share: number) => ({ got: n, of, need: least(share), pass: n >= least(share) });
  const cost = first.reduce((n, s) => n + cents(s), 0) / of, seconds = middle(first.map((s) => s.ms)) / 1000, past = list.filter((a) => a.mistakes.some((m) => !m.caught)).length, most = Math.floor(0.1 * of);
  const bars = {
    headline: atLeast(right("headline"), 0.95), text: atLeast(right("text"), 0.9), button: atLeast(right("button"), 0.95),
    invented: { got: withMade(["invented"]), of, need: 0, pass: withMade(["invented"]) === 0 },
    says_you: atLeast(right("says_you"), 0.95), has_deadline: atLeast(right("has_deadline"), 0.95), has_rating: atLeast(right("has_rating"), 0.95),
    past: { got: past, of, need: most, pass: past <= most },
    same: same === null ? null : atLeast(same, 0.95),
    cents: { got: Number(cost.toFixed(3)), need: 2, pass: cost <= 2 }, seconds: { got: Number(seconds.toFixed(1)), need: 10, pass: seconds <= 10 },
  };
  return {
    round, date: first.map((s) => s.sent).sort()[0]!.slice(0, 10), model: [...new Set(every.map((s) => s.response.model))], effort: first[0]!.effort, instructions: first[0]!.instructions, ads: of,
    pass: Object.values(bars).every((b) => b?.pass), bars, perfect: list.filter((a) => !a.mistakes.length).length, rating: right("rating"),
    madeUp: { ads: withMade(["invented", "misread"]), invented: withMade(["invented"]), misread: withMade(["misread"]) },
    mistakes: { all: all.length, caught: all.filter((m) => m.caught).length, past: all.filter((m) => !m.caught).length, changedARule: all.filter((m) => m.rule !== "same").length },
    noAnswer: list.filter((a) => !a.answered).length, sentAgain: every.reduce((n, s) => n + s.failed_tries.length, 0),
    slowest: Number((Math.max(...first.map((s) => s.ms)) / 1000).toFixed(1)), dollars: Number((every.reduce((n, s) => n + cents(s), 0) / 100).toFixed(3)),
    tokens: { input: Math.round(first.reduce((n, s) => n + s.response.usage.input_tokens, 0) / of), output: Math.round(first.reduce((n, s) => n + s.response.usage.output_tokens, 0) / of) },
    wrong: list.filter((a) => a.mistakes.length),
  };
}
export type Result = ReturnType<typeof score>;

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  const rounds = (process.argv[2] ? [process.argv[2]] : ["round-1", "round-2"]).filter((r) => existsSync(`${HERE}/answers/${r}-run-1`)), results = rounds.map(score);
  if (!process.argv[2]) writeFileSync(`${HERE}/results.json`, JSON.stringify(results, null, 2) + "\n");
  for (const r of results) { console.log(JSON.stringify({ ...r, wrong: undefined }, null, 1)); for (const a of r.wrong) for (const m of a.mistakes) console.log(a.id, a.hard, "|", m.part, "|", m.truth, "->", m.got, "|", m.madeUp ?? "", m.caught ? "caught" : "got past"); }
}
