/** The rules. No page code in here. Every number on the page is worked out from ./data, so the words can't drift from it. */
import { ADS, COMPANY, FIXED_BODY, HEADLINES, LIMITS, WEEKS_IN_SHEET, type Ad } from "./data.ts";
import { count, END_DATE, LONG, NOT_LONGER, splitLine, weeksFor } from "./test-math.ts";

export type Trait = "you" | "deadline" | "rating";
type Words = Pick<Ad, "headline" | "body" | "button">;
export type Kind = "good" | "so-so" | "bad";
export interface State {
  /** What to do first: turn the screenshots into text, or sort the sheet by clicks. */
  start?: "words" | "sort";
  /** The first screenshot is text now. */
  read: boolean;
  /** The first pass has run on every ad. */
  checked: boolean;
  trait?: Trait;
  /** The ad that's far ahead of the rest is left out of the comparison. */
  out: boolean;
  /** It has been left out at least once, so the visitor has seen what that does. */
  tried: boolean;
  pick?: Trait;
  why?: string;
}
export const START: State = { read: false, checked: false, out: false, tried: false };

const sum = (ads: Ad[], k: "views" | "clicks" | "signups") => ads.reduce((n, a) => n + a[k], 0);
export const byId = (id: string) => ADS.find((a) => a.id === id)!;

/** A rating is there to settle doubts after the click, so it's judged on signups. */
export const METRIC = {
  you: { of: "clicks", per: "views", by: 1000, says: "clicks for every 1,000 views" },
  deadline: { of: "clicks", per: "views", by: 1000, says: "clicks for every 1,000 views" },
  rating: { of: "signups", per: "clicks", by: 1000, says: "signups for every 1,000 clicks" },
} as const;
export const rate = (ads: Ad[], t: Trait) => { const m = METRIC[t]; return (sum(ads, m.of) / sum(ads, m.per)) * m.by; };

/** The one ad with the most clicks for its views. */
/** Ads somebody has seen. The other two can't be compared with anything. */
export const RAN = ADS.filter((a) => a.views > 0);
export const TOP = RAN.reduce((a, b) => (b.clicks / b.views > a.clicks / a.views ? b : a));
export const running = (out: boolean) => RAN.filter((a) => !out || a !== TOP);
export function compare(t: Trait, out: boolean) {
  const ads = running(out), yes = rate(ads.filter((a) => a[t]), t), no = rate(ads.filter((a) => !a[t]), t);
  return { yes, no, times: yes / no };
}
/** How many times better the second group did for its views, as the range that would hold the true answer 95 times in 100 if chance were the only thing in the way. */
function likely(a: Ad[], b: Ad[], k: "clicks" | "signups") {
  const times = sum(b, k) / sum(b, "views") / (sum(a, k) / sum(a, "views"));
  const spread = Math.exp(1.96 * Math.sqrt(1 / sum(a, k) - 1 / sum(a, "views") + 1 / sum(b, k) - 1 / sum(b, "views")));
  return { low: times / spread, high: times * spread };
}
/** Ads that ran twice with only the headline changed. The fairest comparison there is here. */
export const TWINS = ADS.filter((a) => a.twin).map((a) => { const b = byId(a.twin!); return { without: a, with: b, times: rate([b], "you") / rate([a], "you"), ...likely([a], [b], "clicks") }; });

export const lower = (t: string) => t[0]!.toLowerCase() + t.slice(1);
export const x = (n: number) => `${n.toFixed(1)} times`;
/**
 * How often chance alone makes a gap this big, either way, with the top ad out. It deals the same label out to the same ads in
 * every possible way and counts. It shuffles ads, not views, because ads differ from each other for reasons nobody wrote down.
 */
export function chance(t: Trait): number {
  const ads = running(true), size = ads.filter((a) => a[t]).length, m = METRIC[t];
  const gap = (has: (i: number) => boolean) => {
    const yes = ads.filter((_, i) => has(i)), no = ads.filter((_, i) => !has(i));
    return Math.abs(Math.log((sum(yes, m.of) / sum(yes, m.per)) / (sum(no, m.of) / sum(no, m.per))));
  };
  const real = gap((i) => ads[i]![t]);
  let ways = 0, as = 0;
  for (let deal = 0; deal < 2 ** ads.length; deal++) {
    const has = (i: number) => !!(deal & (1 << i));
    if (ads.filter((_, i) => has(i)).length !== size) continue;
    ways++; if (gap(has) >= real - 1e-9) as++;
  }
  return as / ways;
}
/** The same thing in words. It names the gap, because the averages the visitor saw first had the top ad in them. */
export function chanceLine(t: Trait): string {
  const p = chance(t), { times } = compare(t, true);
  return `${times < 1.25 ? "" : `Without ${TOP.name}, ${LABEL[t].ads} got ${x(times)} the ${METRIC[t].of === "clicks" ? "clicks" : "signups per click"}. `}Luck alone makes a gap that big about ${p >= 0.05 ? `${Math.round(p * 100)} times in 100` : `1 time in ${Math.round(1 / p)}`}.`;
}
/** Whether a difference is still there without the top ad, and whether anything ran both ways. `why` holds one number. Everything else is in `sure`. */
export function verdict(t: Trait): { kind: Kind; said: string; why: string; sure: string[] } {
  const { times } = compare(t, true);
  if (times < 1.25) return { kind: "bad", said: "It falls apart.", why: `${TOP.name} did it alone. Without it, ${LABEL[t].ads} got ${times < 1 ? `${Math.round((1 - times) * 100)}% fewer ${METRIC[t].of} than the rest` : `about the same ${METRIC[t].of}`}.`, sure: [chanceLine(t)] };
  if (t === "you") return { kind: "good", said: "Worth testing.", why: `Saying “you” got ${x(rate(TWINS.map((w) => w.with), t) / rate(TWINS.map((w) => w.without), t))} the clicks when the same ad ran both ways. But only two ads did.`,
    sure: [`Saying “you” won each time${TWINS.every((w) => w.low > 1) ? ", by too much to be luck" : ""}.`, ...TWINS.map((w) => `${w.without.name}: ${x(w.times)} the clicks, likely ${w.low.toFixed(1)} to ${w.high.toFixed(1)}.`), chanceLine(t)] };
  return { kind: "so-so", said: "It isn't proven.", why: `Ads with a rating got ${x(times)} the signups per click. But no ad ran both with one and without.`, sure: ["Something else could be doing it.", chanceLine(t)] };
}
export const LABEL: Record<Trait, { ask: string; ads: string; short: string; do: string; work: string; target: (a: Ad) => boolean }> = {
  you: { ask: "Do ads that say “you” do better?", ads: "ads that say “you”", short: "Says “you”", do: "Say “you” in the headline", work: "New headlines.", target: (a) => !a.you && !a.twin && a !== TOP },
  deadline: { ask: "Do ads with a deadline do better?", ads: "ads with a deadline", short: "Deadline", do: "Add a deadline", work: "New headlines, and somebody has to end the sale on time.", target: (a) => !a.deadline && !TWINS.some((w) => w.with === a) },
  rating: { ask: "Do ads with a rating do better?", ads: "ads with a rating", short: "Rating", do: "Add a rating", work: "New headlines, and legal has to check every rating.", target: (a) => !a.rating && !a.twin },
};
export const TRAITS = Object.keys(LABEL) as Trait[];
/** A fixed rule standing in for a model: the biggest difference in the averages. It never looks at what's behind them. */
export const AI_PICK = TRAITS.reduce((a, b) => (compare(b, false).times > compare(a, false).times ? b : a));

/** The ads a change is for, most seen first. */
export const targets = (t: Trait) => RAN.filter(LABEL[t].target).sort((a, b) => b.views - a.views);
/**
 * Extra signups if those ads run as much again. Counted from signups, not clicks, so nothing has to be said about whether extra clicks sign up.
 * Only for a change that some ad ran both with and without. Rounded outward to 5, so the range never looks tighter than it is.
 */
export function expected(t: Trait): { low: number; high: number } | null {
  if (t !== "you") return null;
  const { low, high } = likely(TWINS.map((w) => w.without), TWINS.map((w) => w.with), "signups"), now = sum(targets(t), "signups");
  return { low: Math.max(0, Math.floor((now * (low - 1)) / 5) * 5), high: Math.ceil((now * (high - 1)) / 5) * 5 };
}
export function expectedLine(t: Trait): string {
  const e = expected(t);
  return e ? `Maybe ${e.low} to ${e.high} more signups.` : verdict(t).kind === "bad" ? "No gain we can show." : "No estimate yet. That's what the test is for.";
}
/** What the estimate takes for granted. Nothing, when there isn't one. */
export const assumes = (t: Trait) => (expected(t) ? `That's if all ${targets(t).length} ads run as much again, and gain what the two that ran both ways did. An estimate, not a promise.` : undefined);

/** The first pass. A rule holds every ad to the same standards. Counted, not judged. */
export const tooLong = (a: Words) => (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).filter((k) => a[k].length > LIMITS[k]);
export type Problem = "cut" | "hidden" | "off";
export function problem(a: Ad): Problem | null {
  const long = tooLong(a);
  return long.includes("button") ? "hidden" : long.length ? "cut" : a.views === 0 ? "off" : null;
}
export const PROBLEMS: Record<Problem, { name: string; why: string }> = {
  cut: { name: "Cut off", why: "The text is too long for its spot." },
  hidden: { name: "Not showing", why: "The button is too long, so the app skips the ad." },
  off: { name: "Never ran", why: "Nothing is wrong with it. Nobody turned it on." },
};
export const found = (p: Problem) => ADS.filter((a) => problem(a) === p);
export const BROKEN = ADS.filter((a) => problem(a));

/** What somebody could point to for a trend. The averages are the ones with every ad in, which is what the visitor saw first. */
export const FACTS: Record<Trait, Record<string, string>> = {
  you: { twins: "Two ads ran both ways. Saying “you” won twice.", average: `Ads that say “you” got ${x(compare("you", false).times)} the clicks.` },
  deadline: { average: `Ads with a deadline got ${x(compare("deadline", false).times)} the clicks.` },
  rating: { average: `Ads with a rating got ${x(compare("rating", false).times)} the signups per click.` },
};
export const HUNCH = "It's a hunch. I haven't checked.";
export const reason = (s: State) => (s.pick && s.why ? (s.why === "hunch" ? HUNCH : FACTS[s.pick][s.why]) : undefined);

/** The top ad is out of the average, but it worked, so somebody should ask why. */
const TOP_BROUGHT = `${TOP.signups} of ${sum(RAN, "signups")} signups`;
export const TOP_WHY = `${TOP.name} still brought ${TOP_BROUGHT}. Was it the holiday, the pie or the words?`;
export const TOP_NEXT = `Next, find out why ${TOP.name} worked. It brought ${TOP_BROUGHT}. Run it again in a week with no holiday.`;

/** How far somebody can go. Nobody picks a trend before seeing what the top ad does to one. */
export const allowed = (s: State) => (!s.start || !s.checked ? 0 : !s.trait || !s.tried ? 1 : !reason(s) ? 2 : 3);

export const pickOf = (s: State, pick: Trait): State => (s.pick === pick ? s : { ...s, pick, why: undefined });
export const RISK: Record<Trait, string> = {
  you: "Only two ads ran both ways, and the rest could be different. If the two versions ran on different days, that could be part of it.",
  deadline: `${TOP.name} ran the week of the holiday. That may be the whole story.`,
  rating: "Better products get better ratings. It may be the product, not the words.",
};
/**
 * The size of the test and the gap that counts, set before it starts. Clicks: 12 in 1,000 today, sized to catch 25% more.
 * Signups: 3 in 10,000 today, so only a test this big can catch even a doubling. A unit test holds the math.
 */
export const SIZE = {
  clicks: { people: 25_000, more: 50, did: "clicked", catches: "gets 25% more clicks" },
  signups: { people: 80_000, more: 15, did: "signed up", catches: "doubles signups" },
} as const;
/** What a finished test says. The rule is the same size both ways, so luck makes a false winner as rarely as a false loser. */
export type Outcome = "won" | "lost" | "inconclusive";
export function outcome(t: Trait, before: number, after: number): Outcome {
  const { more } = SIZE[METRIC[t].of], gap = after - before;
  return gap >= more ? "won" : gap <= -more ? "lost" : "inconclusive";
}
/** What each one means and what to do about it, all said before the test starts. */
export function outcomes(t: Trait): Record<Outcome, string> {
  const { more, did } = SIZE[METRIC[t].of];
  return {
    won: `At least ${more} more people ${did}: it won. Rewrite the next ad.`,
    lost: `At least ${more} fewer: it lost. Keep the old one.`,
    inconclusive: `In between: inconclusive. Keep the old one for now. Neither is proven better. ${NOT_LONGER} Test a bigger change or another trend.`,
  };
}
/** How long the test takes at the rate the ad is seen today. A deadline is only true on a sale's last day, so that one waits for sales. */
export function howLong(t: Trait): { weeks: number; sales?: number; says: string; from: string } {
  const aWeek = targets(t)[0]!.views / WEEKS_IN_SHEET, all = 2 * SIZE[METRIC[t].of].people, weeks = weeksFor(all, aWeek), from = `The ad gets about ${count(aWeek)} views a week.`;
  if (t !== "deadline") return { weeks, from, says: `That takes ${weeks} weeks${weeks > LONG ? ", which is a long test" : ""}.` };
  const sales = Math.ceil(all / (aWeek / 7));
  return { weeks, sales, from: `${from} That would be ${weeks} weeks, but only a sale's last day counts.`, says: `At one day a sale, that takes ${sales} sales, which is a long test.` };
}
/** The test, for the most seen ad. Every trend starts with the same one. */
export function test(t: Trait) {
  const first = targets(t)[0]!, size = SIZE[METRIC[t].of], { people, did, catches } = size;
  return { first, size, now: { headline: first.headline, body: FIXED_BODY, button: first.button }, next: { headline: HEADLINES[t], body: FIXED_BODY, button: first.button },
    how: `Show each version to ${count(people)} people, on the same days.`,
    long: howLong(t).says, rules: Object.values(outcomes(t)), checks: [END_DATE, splitLine(2 * people)],
    odds: `If both headlines were just as good, luck would still make the new one win about 2 times in 100, and lose about 2 times in 100. A headline that really ${catches} wins more than 8 times in 10.`,
    limit: 2 * people > first.views ? `Few people sign up, so this takes ${count(2 * people)} people. In ${WEEKS_IN_SHEET} weeks, the ad has had only ${count(first.views)} views.` : "It's too small to show whether signups go up too.",
    counts: howLong(t).from + " This counts every view as a new person. If people see the ad more than once, it takes longer." };
}
export const RULES_FIRST = "Decide before it starts:";
/** What has to be true before the new headline can run. */
export const NEEDS: Partial<Record<Trait, string>> = {
  deadline: "Run it only on the sale's last day.",
  rating: "This can't run until somebody has a real rating and legal has checked it.",
};
/** Who decided what: the line on the screen, then what the file adds to it. */
export function credits(t: Trait, linked = false): [string, string][] {
  const { people, more, did } = SIZE[METRIC[t].of];
  return [
    [linked ? "The link: the trend and the reason." : "You: the trend and the reason.", `The trend is ${t === AI_PICK ? "the same one the AI picked" : "not the one the AI picked"}.`],
    ["The app: first ad, test size, pass mark.", `That's the ad with the most views, ${count(people)} people for each version, and at least ${more} more who ${did}.`],
    ["The simulated AI: the new headline.", `${t === "rating" ? "It left the rating blank. " : ""}It also turned ${ADS.length} screenshots into text.`],
  ];
}
/** Nobody decided this. A rule did it the same way for every ad. */
const RULES = `The rules checked every ad and found ${BROKEN.length} with a problem. They checked the new headline too.`;

/** What the plan says. The screen and the saved file both read it from here, so they can't say different things. */
export function plan(s: State, linked = false) {
  const why = reason(s), t = s.pick;
  if (!t || !why || allowed(s) < 3) return null;
  const v = verdict(t), run = test(t);
  return {
    t, v, run, why, title: `Test this: ${lower(LABEL[t].do)}`,
    doubt: v.kind === "bad" ? linked ? "The numbers don't back it." : "It's yours, but the numbers don't back it." : undefined,
    start: `Start with the ${run.first.name.toLowerCase()} ad. People see it the most.`,
    notes: { now: "The text was cut off. It's shorter in both.", next: `Drafted by the simulated AI. It fits the rules.${t === "rating" ? " The sheet has no rating for this ad, so that part is blank." : ""}` },
    hunch: s.why === "hunch" ? "No fact is behind this yet." : undefined,
    needs: NEEDS[t], next: TOP_NEXT, who: credits(t, linked),
    works: `Rewrite ${targets(t).length - 1} more. ${expectedLine(t)}`, assumes: assumes(t), risk: RISK[t],
    fix: (["cut", "hidden", "off"] as Problem[]).map((p) => ({ line: `${PROBLEMS[p].name}: ${found(p).map((a) => a.name).join(", ")}.`, why: PROBLEMS[p].why })),
  };
}
/** The plan as a file. Null until there is one. It adds what the earlier screens showed: the work, more on who decided what, and every ad. */
export function planFile(s: State, linked = false): string | null {
  const p = plan(s, linked);
  if (!p) return null;
  const { t, v, run } = p, some = (...lines: (string | undefined)[]) => lines.flatMap((l) => (l ? [l, ""] : []));
  return [
    `# ${p.title}`, "", `${COMPANY} is made up, and so is every number. The AI is simulated.`, "", ...some(p.doubt, p.needs, p.start),
    "## Why", "", ...some(p.why, p.hunch, `${v.said} ${v.why}`, ...v.sure),
    `## The test: ${run.first.name}`, "", "| | Old headline | New headline |", "|---|---|---|", ...(["headline", "body", "button"] as const).map((k) => `| ${k === "body" ? "Text" : k[0]!.toUpperCase() + k.slice(1)} | ${run.now[k]} | ${run.next[k]} |`), "",
    ...some(`Old headline: ${p.notes.now}`, `New headline: ${p.notes.next}`, `${run.how} ${run.long}`, RULES_FIRST), ...run.rules.map((r) => `- ${r}`), "",
    "## Before you read the result", "", ...some(...run.checks, run.odds, run.limit, run.counts),
    "## If it works", "", ...some(p.works, p.assumes), "These are next:", "", ...targets(t).slice(1).map((a) => `- ${a.name} (${count(a.views)} views)`), "", `Work: ${LABEL[t].work}`, "",
    "## What could be wrong", "", p.risk, "",
    "## What to find out next", "", p.next, "",
    "## Fix these now", "", ...p.fix.map((f) => `- ${f.line} ${f.why}`), "",
    "## Who decided what", "", ...p.who.map((line) => `- ${line.join(" ")}`), `- ${RULES}`, "",
    "## All the ads", "", `The views, clicks and signups cover ${WEEKS_IN_SHEET} weeks.`, "", "| Ad | Headline | Says “you” | Deadline | Rating | Views | Clicks | Signups |", "|---|---|---|---|---|---|---|---|",
    ...ADS.map((a) => `| ${a.name} | ${a.headline} | ${[a.you, a.deadline, a.rating].map((b) => (b ? "Yes" : "No")).join(" | ")} | ${a.views} | ${a.clicks} | ${a.signups} |`), "",
  ].join("\n");
}

/** What goes in the address, so a reload comes back to the same place. */
export const toAddress = (s: State): Record<string, string> => Object.fromEntries(Object.entries({ start: s.start, read: s.read && "1", checked: s.checked && "1", trait: s.trait, out: s.out && "1", tried: s.tried && "1", pick: s.pick, why: s.why }).filter((e): e is [string, string] => !!e[1]));
export function fromAddress(p: URLSearchParams): State {
  const one = <T extends string>(k: string, ok: readonly T[]) => ok.find((v) => v === p.get(k));
  const s: State = { start: one("start", ["words", "sort"]), read: p.get("read") === "1", checked: p.get("checked") === "1", trait: one("trait", TRAITS), out: p.get("out") === "1", tried: p.get("tried") === "1" || p.get("out") === "1", pick: one("pick", TRAITS), why: p.get("why") ?? undefined };
  return s.why === "hunch" || (s.pick && Object.hasOwn(FACTS[s.pick], s.why ?? "")) ? s : { ...s, why: undefined };
}
