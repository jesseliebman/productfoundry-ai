/** The math for a test of two ads, and what it says. No page code in here. The demo's last step and your-test/ both use it, so they give the same advice. */

export const count = (n: number) => n.toLocaleString("en-US");
/** Whole weeks, rounded up, because a week has busy days and slow ones. Never less than one. */
export const weeksFor = (people: number, aWeek: number) => Math.max(1, Math.ceil(people / aWeek));
/** The biggest difference in size that luck would leave between two groups split evenly. A bigger one comes up less than 1 time in 1,000. */
export const splitGap = (people: number) => 3.29 * Math.sqrt(people);

export const END_DATE = "Pick the end date before you start, and look once, at the end. If you keep checking until something wins, luck can look like a winner.";
export function splitLine(people: number): string {
  const gap = splitGap(people), about = gap < 100 ? Math.floor(gap) : Math.round(gap / 10) * 10;
  return `Check that both groups came out about the same size. With ${count(people)} people, luck almost never leaves them more than about ${count(about)} apart. If they are, something is wrong with the split. Fix that first, and don't trust the result.`;
}
export const NOT_LONGER = "Don't run it longer just until something wins.";

/* ---------- what somebody typed ---------- */
export type Typed = { n: number } | { problem: string };
/** The most people anybody can type, and the most a plan will ask for. */
export const MOST = 1_000_000_000;
/** Reads one box. Commas are fine where they split thousands, so "1,000" works and "4,5" is asked about, not read as 45. */
export function readNumber(text: string, o: { zero?: boolean; parts?: boolean; percent?: boolean } = {}): Typed {
  const t = o.percent ? text.trim().replace(/\s*%$/, "") : text.trim();
  if (!t) return { problem: "Type a number." };
  if (/^[-−–]\s*[\d.]/.test(t)) return { problem: "Use a number above zero." };
  if (!/^(\d[\d,]*(\.\d*)?|\.\d+)$/.test(t)) return { problem: `Use only a number, like ${o.parts ? "20" : "1,000"}.` };
  const [whole = "", part] = t.split(".");
  if (whole.includes(",") && !/^\d+(,\d+)*,\d{3,}$/.test(whole)) return { problem: "Check the comma. Write numbers like 1,000." };
  if (part !== undefined && !o.parts) return { problem: "Use a whole number." };
  const n = Number(t.replaceAll(",", ""));
  if (n > MOST) return { problem: `Use ${count(MOST)} or less.` };
  if (n === 0 && !o.zero) return { problem: "Use a number above zero." };
  return { n };
}

/** Reads a group of boxes. Null for the numbers if any box has a problem, so nothing is ever worked out from half an answer. */
export function readAll<K extends string>(typed: Record<K, Typed>): { numbers: Record<K, number> | null; problems: Partial<Record<K, string>> } {
  const problems: Partial<Record<K, string>> = {}, numbers = {} as Record<K, number>;
  for (const k of Object.keys(typed) as K[]) { const v = typed[k]; if ("problem" in v) problems[k] = v.problem; else numbers[k] = v.n; }
  return { numbers: Object.keys(problems).length ? null : numbers, problems };
}

/* ---------- a finished test ---------- */
export interface Result { oldPeople: number; oldActs: number; newPeople: number; newActs: number }
export type ResultBox = keyof Result;
export function readResult(text: Record<ResultBox, string>) {
  const typed = { oldPeople: readNumber(text.oldPeople), oldActs: readNumber(text.oldActs, { zero: true }), newPeople: readNumber(text.newPeople), newActs: readNumber(text.newActs, { zero: true }) };
  for (const [acts, people] of [["oldActs", "oldPeople"], ["newActs", "newPeople"]] as const) {
    const a = typed[acts], p = typed[people];
    if ("n" in a && "n" in p && a.n > p.n) typed[acts] = { problem: "That's more than saw it." };
  }
  return readAll(typed);
}
export type Answer = "won" | "lost" | "inconclusive" | "split" | "few";
/** Fewer people than this who acted, or who didn't, and the range below can't be trusted. The odds are counted exactly instead. */
export const FEWEST = 10;
/** The natural log of n!. Added up for small numbers, and Stirling's formula for the rest. */
function logFactorial(n: number): number {
  if (n > 50) return n * Math.log(n) - n + Math.log(2 * Math.PI * n) / 2 + 1 / (12 * n) - 1 / (360 * n ** 3);
  let sum = 0; for (let k = 2; k <= n; k++) sum += Math.log(k); return sum;
}
const logWays = (n: number, k: number) => logFactorial(n) - logFactorial(k) - logFactorial(n - k);
/**
 * How often luck alone would leave a gap this big, either way, if everybody who acted had been dealt out to the two ads at random.
 * This is Fisher's exact test, with the smaller tail doubled. It counts up from the smallest of the four groups, so it only suits a small one.
 */
export function exactOdds(r: Result): number {
  const groups = [[r.oldActs, r.oldPeople, r.newActs, r.newPeople], [r.newActs, r.newPeople, r.oldActs, r.oldPeople], [r.oldPeople - r.oldActs, r.oldPeople, r.newPeople - r.newActs, r.newPeople], [r.newPeople - r.newActs, r.newPeople, r.oldPeople - r.oldActs, r.oldPeople]] as const;
  const [few, size, others, otherSize] = groups.reduce((a, b) => (b[0] < a[0] ? b : a)), all = few + others, ways = logWays(size + otherSize, all);
  let below = 0, at = 0;
  for (let k = Math.max(0, all - otherSize); k <= few; k++) { at = Math.exp(logWays(size, k) + logWays(otherSize, all - k) - ways); if (k < few) below += at; }
  return Math.min(1, 2 * Math.min(below + at, 1 - below));
}
/**
 * The gap between the two ads, and the range that would hold the true gap 95 times in 100, both as a share of people.
 * A bad split comes first, because it spoils everything after it. Then come small numbers, where only a gap that luck rarely leaves gets an answer. A range with zero in it is inconclusive.
 */
export function judge(r: Result): { answer: Answer; gap: number; low: number; high: number; exact: boolean } {
  const a = r.oldActs / r.oldPeople, b = r.newActs / r.newPeople, gap = b - a;
  const spread = 1.96 * Math.sqrt((a * (1 - a)) / r.oldPeople + (b * (1 - b)) / r.newPeople), low = gap - spread, high = gap + spread;
  const exact = Math.min(r.oldActs, r.newActs, r.oldPeople - r.oldActs, r.newPeople - r.newActs) < FEWEST;
  const answer = Math.abs(r.oldPeople - r.newPeople) > splitGap(r.oldPeople + r.newPeople) ? "split"
    : exact ? (exactOdds(r) >= 0.05 ? "few" : gap > 0 ? "won" : "lost")
    : low > 0 ? "won" : high < 0 ? "lost" : "inconclusive";
  return { answer, gap, low, high, exact };
}
/** A gap for every 1,000 people. Small ones keep enough digits not to read as zero. */
export function per1000(share: number): string {
  const n = Math.abs(share * 1000), way = share > 0 ? "more" : "fewer";
  if (n < 1e-9) return "no difference";
  return `${n < 0.01 ? "less than 0.01" : n < 10 ? n.toLocaleString("en-US", { maximumSignificantDigits: 2 }) : count(Math.round(n))} ${way}`;
}
/** How far ahead the new one is, compared with the old one. Only for tests where somebody acted on the old one. */
export function liftLine(r: Result): string {
  const lift = (r.newActs / r.newPeople / (r.oldActs / r.oldPeople) - 1) * 100, size = Math.abs(lift);
  if (size < 1e-9) return "Both ads did exactly the same.";
  return `In this test, the new ad did ${size < 1 ? "less than 1" : lift < 0 && size > 99 && size < 100 ? "more than 99" : count(Math.round(size))}% ${lift > 0 ? "better" : "worse"}.`;
}
/** The range in words. Two ends that round to the same number are said once. */
function rangeLine(low: number, high: number): string {
  const from = per1000(low), to = per1000(high);
  return `For every 1,000 people, the new ad likely gets ${from !== to ? `from ${from} to ${to}` : from.startsWith("less") ? from : `about ${from}`}.`;
}
const RARE = "Luck alone rarely leaves a gap that big.";
/** How far ahead the new one is, in as few words as will do. */
const brief = (r: Result) => liftLine(r).replace("In this test, the new ad did ", "").replace("less than ", "<");
/** The answer in words. `said`, `short` and `act` each fit on one line of a phone. `why` and `next` are the whole story, for whoever wants it. */
export function explain(r: Result): { answer: Answer; kind: "good" | "so-so" | "bad"; said: string; short: string; act: string; why: string[]; next: string } {
  const { answer, gap, low, high, exact } = judge(r);
  const luck = "Luck rarely does that.";
  if (answer === "split") return { answer, kind: "bad", said: "Check the split first.", short: "The two groups aren't the same size.", act: "Don't trust this result yet.",
    why: [`${count(r.oldPeople)} people saw the old ad and ${count(r.newPeople)} saw the new one. If you meant to split them evenly, luck almost never leaves a gap that big.`],
    next: "Don't trust this result. Find out what went wrong, fix it and run it again. If you split them unevenly on purpose, this page can't read your test." };
  if (answer === "few") return { answer, kind: "so-so", said: "Too few to say.", short: "Luck could easily do this.", act: "Keep the old ad for now.",
    why: [`Fewer than ${FEWEST} people are on one side of this, and luck could easily leave a gap this size.`],
    next: "Keep the old one for now. Plan a bigger test before you run it again." };
  const why = exact ? [`${count(r.oldActs)} of ${count(r.oldPeople)} people clicked the old ad, and ${count(r.newActs)} of ${count(r.newPeople)} clicked the new one.`] : [liftLine(r), rangeLine(low, high)];
  if (answer === "won") return { answer, kind: "good", said: "It won.", short: `${exact ? "It's ahead." : brief(r)} ${luck}`, act: "Use the new ad, if it's worth it.", why: [...why, RARE], next: "If the gain is worth the work, use the new one. Then test your next idea against it." };
  if (answer === "lost") return { answer, kind: "bad", said: "It lost.", short: `${exact ? "It's behind." : brief(r)} ${luck}`, act: "Keep the old ad.", why: [...why, RARE], next: "Keep the old one. Then test a different idea." };
  return { answer, kind: "so-so", said: "Inconclusive.", short: Math.abs(gap) < 1e-9 ? "Even here. That doesn't prove a tie." : `${brief(r)} That could be luck.`, act: gap > 0 ? "Keep the old ad for now." : "Keep the old ad.", why: [...why, "So the new one could be worse, better or the same."], next: `Keep the old one${gap > 0 ? " for now" : ""}. ${NOT_LONGER} Test a bigger change, or plan a bigger test.` };
}

/* ---------- the next test ---------- */
/** `rate` is how many of 1,000 people act now, `gain` is a percent, and `aWeek` is everybody who'd see either ad. */
export interface Plan { rate: number; gain: number; aWeek: number }
export type PlanBox = keyof Plan;
export function readPlan(text: Record<PlanBox, string>) {
  const typed = { rate: readNumber(text.rate, { parts: true }), gain: readNumber(text.gain, { parts: true, percent: true }), aWeek: readNumber(text.aWeek) };
  if ("n" in typed.rate && typed.rate.n >= 1000) typed.rate = { problem: typed.rate.n > 1000 ? "Use a number below 1,000." : "Everybody does it already, so there's nothing to gain." };
  else if ("n" in typed.rate && "n" in typed.gain && typed.rate.n * (1 + typed.gain.n / 100) >= 1000) typed.gain = { problem: "That's everybody, or more. Use a smaller gain." };
  return readAll(typed);
}
/** Enough people that a test almost never ends with "Too few to say". It only matters for very big gains, or something hardly anybody does. */
const ENOUGH = 2 * FEWEST;
/**
 * People for each ad, to catch a gain this big 8 times in 10, and call two equal ads different about 5 times in 100.
 * The usual sum for two shares: (1.96 + 0.8416)² × (p(1 − p) + q(1 − q)) ÷ (q − p)².
 */
export const sizeFor = (rate: number, gain: number) => sizes(rate, gain).people;
/** `spare` is true when the test needs more people than the sum says, so it catches the gain more often than that. */
function sizes(rate: number, gain: number): { people: number; spare: boolean } {
  const p = rate / 1000, more = (p * gain) / 100, q = p + more;
  const sum = (1.96 + 0.8416) ** 2 * (p * (1 - p) + q * (1 - q)) / more ** 2, least = Math.max(ENOUGH / p, ENOUGH / (1 - q));
  return { people: Math.ceil(Math.max(sum, least)), spare: least > sum };
}
/** The gain as it was typed, unless it's too small to write out. */
const gainOf = (n: number) => (n < 0.001 ? "less than 0.001" : n.toLocaleString("en-US", { maximumFractionDigits: 3 }));
/** Longer than this and the page says so. */
export const LONG = 8;
/** Nobody runs a test for more than a year. */
const YEAR = 52, TEN_YEARS = 520;
export function planTest(p: Plan): { people: string; weeks: string; long: boolean; lines: string[] } {
  const { people: n, spare } = sizes(p.rate, p.gain), weeks = weeksFor(2 * n, p.aWeek), long = weeks > LONG, huge = n > MOST;
  return {
    people: huge ? "Over a billion" : count(n), weeks: weeks > TEN_YEARS ? `Over ${TEN_YEARS}` : count(weeks), long,
    lines: [
      !long ? "" : weeks > YEAR ? `That's more than a year, so it isn't a test you can run. ${spare ? "Count" : "Make a much bigger change, or count"} something more people do, like clicks instead of signups.` : spare ? "That's a long test. Count something more people do, like clicks instead of signups." : "That's a long test. Try a bigger change, because a bigger gain takes fewer people to see. Or count something more people do, like clicks instead of signups.",
      `Finds ${gainOf(p.gain)}% gains ${spare ? "more than" : "about"} 8 times in 10.`,
    ].filter(Boolean),
  };
}
