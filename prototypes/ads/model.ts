/** The rules. No page code in here. Every number on the page is worked out from ./data, so the words can't drift from it. */
import { ADS, COMPANY, FIXED_BODY, HEADLINES, LIMITS, type Ad } from "./data";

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
  pick?: Trait;
  why?: string;
}
export const START: State = { read: false, checked: false, out: false };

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
/** Ads that ran twice with only the headline changed. The fairest comparison there is here. */
export const TWINS = ADS.filter((a) => a.twin).map((a) => { const b = byId(a.twin!); return { without: a, with: b, times: rate([b], "you") / rate([a], "you") }; });

export const lower = (t: string) => t[0]!.toLowerCase() + t.slice(1);
export const x = (n: number) => `${n.toFixed(1)} times`;
/** Whether a difference is still there without the top ad, and whether anything ran both ways. */
export function verdict(t: Trait): { kind: Kind; said: string; why: string } {
  const { times } = compare(t, true);
  if (times < 1.25) return { kind: "bad", said: "It falls apart.", why: `${TOP.name} did it alone. Without it, ${LABEL[t].ads} got ${times < 1 ? "fewer" : "about the same"} ${METRIC[t].of === "clicks" ? "clicks" : "signups"}${times < 1 ? " than the rest" : ""}.` };
  if (t === "you") return { kind: "good", said: "It holds up.", why: `${TWINS.length === 2 ? "Two" : TWINS.length} ads ran both ways, and saying “you” won each time.` };
  return { kind: "so-so", said: "It holds, but it isn't proven.", why: "No ad ran both with a rating and without one. Something else could be doing it." };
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
/** Extra signups if those ads run as much again, from the smallest difference we can defend. Rounded, because it's a guess. */
export function expected(t: Trait): number {
  const times = t === "you" ? Math.min(...TWINS.map((w) => w.times)) : compare(t, true).times;
  return Math.max(0, Math.round((sum(targets(t), "signups") * (times - 1)) / 10) * 10);
}
export const expectedLine = (t: Trait) => (expected(t) ? `About ${expected(t)} more signups.` : "No gain we can show.");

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

/** How far somebody can go. */
export const allowed = (s: State) => (!s.start ? 0 : !s.checked ? 1 : !s.trait ? 2 : !reason(s) ? 3 : 4);

export const pickOf = (s: State, pick: Trait): State => (s.pick === pick ? s : { ...s, pick, why: undefined });
export const RISK: Record<Trait, string> = {
  you: "Only two ads ran both ways. The rest could be different.",
  deadline: `${TOP.name} ran the week of the holiday. That may be the whole story.`,
  rating: "Better products get better ratings. It may be the product, not the words.",
};
/** The test, for the most seen ad. Every trend starts with the same one. */
export function test(t: Trait) {
  const first = targets(t)[0]!, counts = METRIC[t].of === "clicks" ? "clicks" : "signups";
  return { first, now: { headline: first.headline, body: FIXED_BODY, button: first.button }, next: { headline: HEADLINES[t], body: FIXED_BODY, button: first.button },
    how: `Show each version to half the people, on the same days. Count ${counts}.`,
    rule: `If the new headline gets more ${counts}, rewrite the next ad. If it doesn't, keep the old one and test another trend.` };
}
/** Who did each thing. */
export const credits = (s: State): [string, string][] => [
  ["The simulated AI", `turned ${ADS.length} screenshots into text`],
  ["The rules", `checked every ad and found ${BROKEN.length} with a problem`],
  ["You", `chose the trend to test${s.pick === AI_PICK ? ", the same one as the AI" : ", not the one the AI picked"}`],
  ["The simulated AI", "drafted the new headline, and the rules checked it"],
];

/** The plan as a file. Null until there is one. */
export function planFile(s: State): string | null {
  const why = reason(s), t = s.pick;
  if (!t || !why || allowed(s) < 4) return null;
  const v = verdict(t), plan = test(t);
  return [
    `# Test this: ${lower(LABEL[t].do)}`, "", `${COMPANY} is made up, and so is every number. The AI is simulated.`, "",
    "## Why", "", why, "", `${v.said} ${v.why}`, "",
    `## The test: ${plan.first.name}`, "", "| | Old headline | New headline |", "|---|---|---|", ...(["headline", "body", "button"] as const).map((k) => `| ${k === "body" ? "Text" : k[0]!.toUpperCase() + k.slice(1)} | ${plan.now[k]} | ${plan.next[k]} |`), "", "The text is shortened in both, so only the headline is different.", "", plan.how, "", plan.rule, "",
    "## If it works, these are next", "", ...targets(t).slice(1).map((a) => `- ${a.name} (${a.views.toLocaleString("en-US")} views)`), "", `${expectedLine(t)} This is an estimate, not a promise.`, "", `Work: ${LABEL[t].work}`, "",
    "## What could be wrong", "", RISK[t], "",
    "## Fix these now", "", ...BROKEN.map((a) => `- ${a.name}: ${PROBLEMS[problem(a)!].name.toLowerCase()}. ${PROBLEMS[problem(a)!].why}`), "",
    "## Who did what", "", ...credits(s).map(([who, did]) => `- ${who} ${did}.`), "",
    "## All the ads", "", "| Ad | Headline | Says “you” | Deadline | Rating | Views | Clicks | Signups |", "|---|---|---|---|---|---|---|---|",
    ...ADS.map((a) => `| ${a.name} | ${a.headline} | ${[a.you, a.deadline, a.rating].map((b) => (b ? "Yes" : "No")).join(" | ")} | ${a.views} | ${a.clicks} | ${a.signups} |`), "",
  ].join("\n");
}

/** What goes in the address, so a reload comes back to the same place. */
export const toAddress = (s: State): Record<string, string> => Object.fromEntries(Object.entries({ start: s.start, read: s.read && "1", checked: s.checked && "1", trait: s.trait, out: s.out && "1", pick: s.pick, why: s.why }).filter((e): e is [string, string] => !!e[1]));
export function fromAddress(p: URLSearchParams): State {
  const one = <T extends string>(k: string, ok: readonly T[]) => ok.find((v) => v === p.get(k));
  const s: State = { start: one("start", ["words", "sort"]), read: p.get("read") === "1", checked: p.get("checked") === "1", trait: one("trait", TRAITS), out: p.get("out") === "1", pick: one("pick", TRAITS), why: p.get("why") ?? undefined };
  return s.why === "hunch" || (s.pick && Object.hasOwn(FACTS[s.pick], s.why ?? "")) ? s : { ...s, why: undefined };
}
