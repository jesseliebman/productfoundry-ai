/** The rules. No page code in here. Every number on the page is worked out from ./data, so the words can't drift from it. */
import { ADS, COMPANY, LIMITS, type Ad } from "./data";

export type Trait = "picture" | "deadline" | "page";
export type Field = "headline" | "body" | "button" | "picture" | "page";
export type Kind = "good" | "so-so" | "bad";
export interface State {
  /** What to do first: get the words out of the screenshots, or ask the AI straight away. */
  start?: "words" | "answer";
  fixed: boolean;
  /** A field the visitor pressed that was read correctly. */
  missed?: Field;
  trait?: Trait;
  /** The ad that's far ahead of the rest is left out of the comparison. */
  out: boolean;
  pick?: Trait;
  why?: string;
}
export const START: State = { fixed: false, out: false };

const sum = (ads: Ad[], k: "views" | "taps" | "signups") => ads.reduce((n, a) => n + a[k], 0);
export const byId = (id: string) => ADS.find((a) => a.id === id)!;

/** A page can't change who taps the ad, only what they do after, so it's judged on sign-ups. */
export const METRIC = {
  picture: { of: "taps", per: "views", by: 1000, says: "taps for every 1,000 views" },
  deadline: { of: "taps", per: "views", by: 1000, says: "taps for every 1,000 views" },
  page: { of: "signups", per: "taps", by: 100, says: "sign-ups for every 100 taps" },
} as const;
export const rate = (ads: Ad[], t: Trait) => { const m = METRIC[t]; return (sum(ads, m.of) / sum(ads, m.per)) * m.by; };

/** The one ad with the most taps for its views. */
export const TOP = ADS.reduce((a, b) => (b.taps / b.views > a.taps / a.views ? b : a));
export const running = (out: boolean) => ADS.filter((a) => !out || a !== TOP);
export function compare(t: Trait, out: boolean) {
  const ads = running(out), yes = rate(ads.filter((a) => a[t]), t), no = rate(ads.filter((a) => !a[t]), t);
  return { yes, no, times: yes / no };
}
/** Ads that ran twice with only the picture changed. The fairest comparison there is here. */
export const TWINS = ADS.filter((a) => a.twin).map((a) => { const b = byId(a.twin!); return { without: a, with: b, times: rate([b], "picture") / rate([a], "picture") }; });

export const x = (n: number) => `${n.toFixed(1)} times`;
/** Whether a difference is still there without the top ad, and whether anything ran both ways. */
export function verdict(t: Trait): { kind: Kind; said: string; why: string } {
  const { times } = compare(t, true);
  if (times < 1.25) return { kind: "bad", said: "It falls apart.", why: `${TOP.name} did it alone. Without it, ${LABEL[t].ads} got ${times < 1 ? "fewer" : "about the same"} ${METRIC[t].of === "taps" ? "taps" : "sign-ups"}${times < 1 ? " than the rest" : ""}.` };
  if (t === "picture") return { kind: "good", said: "It holds up.", why: `${TWINS.length === 2 ? "Two" : TWINS.length} ads ran both ways, and the picture won each time.` };
  return { kind: "so-so", said: "It holds, but it isn't proven.", why: "No ad ran both with a page and without one. Something else could be doing it." };
}
export const LABEL: Record<Trait, { name: string; ads: string; do: string; work: string; target: (a: Ad) => boolean }> = {
  picture: { name: "A picture", ads: "ads with a picture", do: "Add a picture", work: "Small. Nobody has to write code.", target: (a) => !a.picture && !a.twin && a !== TOP },
  deadline: { name: "A deadline", ads: "ads with a deadline", do: "Add a deadline", work: "Small. Change the words.", target: (a) => !a.deadline && !TWINS.some((w) => w.with === a) },
  page: { name: "Its own page", ads: "ads with their own page", do: "Give each ad its own page", work: "Big. Each page has to be designed and built.", target: (a) => !a.page && !a.twin },
};
export const TRAITS = Object.keys(LABEL) as Trait[];
/** A fixed rule standing in for a model: the biggest difference in the averages. It never looks at what's behind them. */
export const AI_PICK = TRAITS.reduce((a, b) => (compare(b, false).times > compare(a, false).times ? b : a));

/** The ads a change is for, most seen first. */
export const targets = (t: Trait) => ADS.filter(LABEL[t].target).sort((a, b) => b.views - a.views);
/** Extra sign-ups if those ads run as much again, from the smallest difference we can defend. Rounded, because it's a guess. */
export function expected(t: Trait): number {
  const times = t === "picture" ? Math.min(...TWINS.map((w) => w.times)) : compare(t, true).times;
  return Math.max(0, Math.round((sum(targets(t), "signups") * (times - 1)) / 10) * 10);
}
export const expectedLine = (t: Trait) => (expected(t) ? `About ${expected(t)} more sign-ups.` : "No gain we can show.");

/** Text that's too long for its spot. Counted, not judged. */
export const tooLong = (a: Ad) => (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).filter((k) => a[k].length > LIMITS[k]);
export const CUT_OFF = ADS.filter((a) => tooLong(a).length);

/** What somebody could point to for a change. The averages are the ones with every ad in, which is what the visitor saw first. */
export const FACTS: Record<Trait, Record<string, string>> = {
  picture: { twins: "Two ads ran both ways. The picture won twice.", average: `Ads with a picture got ${x(compare("picture", false).times)} the taps.` },
  deadline: { average: `Ads with a deadline got ${x(compare("deadline", false).times)} the taps.` },
  page: { average: `Ads with their own page got ${x(compare("page", false).times)} the sign-ups per tap.` },
};
export const HUNCH = "It's a hunch. I haven't checked.";
export const reason = (s: State) => (s.pick && s.why ? (s.why === "hunch" ? HUNCH : FACTS[s.pick][s.why]) : undefined);

/** How far somebody can go. */
export const allowed = (s: State) => (!s.start ? 0 : !s.fixed ? 1 : !s.trait ? 2 : !reason(s) ? 3 : 4);

export const pickOf = (s: State, pick: Trait): State => (s.pick === pick ? s : { ...s, pick, why: undefined });
export const RISK: Record<Trait, string> = {
  picture: "Only two ads ran both ways. The rest could be different.",
  deadline: `${TOP.name} ran the week of the holiday. That may be the whole story.`,
  page: "Better ads may have been given pages in the first place.",
};
export function howToKnow(t: Trait): string {
  const first = targets(t)[0]!;
  return `Run the ${first.name.toLowerCase()} ad both ways, starting the same day. If the new one doesn't get more ${METRIC[t].of === "taps" ? "taps" : "sign-ups"}, stop there.`;
}
/** Who did each thing. The demo's own share is said out loud. */
export const credits = (s: State): [string, string][] => [
  ["The simulated AI", `read ${ADS.length} screenshots and got one number wrong`],
  ["You", "caught it"],
  ["The demo", `checked the other ${ADS.length - 1} for you`],
  ["A rule", `counted the letters and found ${CUT_OFF.length} ads that get cut off`],
  ["You", `chose what goes first${s.pick === AI_PICK ? ", the same as the AI" : ", not what the AI picked"}`],
];

/** The plan as a file. Null until there is one. */
export function planFile(s: State): string | null {
  const why = reason(s), t = s.pick;
  if (!t || !why || allowed(s) < 4) return null;
  const v = verdict(t);
  return [
    `# ${LABEL[t].do}`, "", `${COMPANY} is made up, and so is every number. The AI is simulated.`, "",
    "## Why", "", why, "", `${v.said} ${v.why}`, "",
    "## Which ads, most seen first", "", ...targets(t).map((a) => `- ${a.name} (${a.views.toLocaleString("en-US")} views)`), "",
    "## What to expect", "", `${expectedLine(t)} This is an estimate, not a promise.`, "", `Work: ${LABEL[t].work}`, "",
    "## What could be wrong", "", RISK[t], "",
    "## How you'd know", "", howToKnow(t), "",
    "## Fix these anyway", "", "The text is too long and gets cut off on a phone.", "", ...CUT_OFF.map((a) => `- ${a.name}: ${tooLong(a).map((k) => `${k} is ${a[k].length} characters, limit ${LIMITS[k]}`).join("; ")}`), "",
    "## Who did what", "", ...credits(s).map(([who, did]) => `- ${who} ${did}.`), "",
    "## All the ads", "", "| Ad | Headline | Picture | Deadline | Own page | Views | Taps | Sign-ups |", "|---|---|---|---|---|---|---|---|",
    ...ADS.map((a) => `| ${a.name} | ${a.headline} | ${[a.picture, a.deadline, a.page].map((b) => (b ? "Yes" : "No")).join(" | ")} | ${a.views} | ${a.taps} | ${a.signups} |`), "",
  ].join("\n");
}

/** What goes in the address, so a reload comes back to the same place. */
export const toAddress = (s: State): Record<string, string> => Object.fromEntries(Object.entries({ start: s.start, fixed: s.fixed && "1", trait: s.trait, out: s.out && "1", pick: s.pick, why: s.why }).filter((e): e is [string, string] => !!e[1]));
export function fromAddress(p: URLSearchParams): State {
  const one = <T extends string>(k: string, ok: readonly T[]) => ok.find((v) => v === p.get(k));
  const s: State = { start: one("start", ["words", "answer"]), fixed: p.get("fixed") === "1", trait: one("trait", TRAITS), out: p.get("out") === "1", pick: one("pick", TRAITS), why: p.get("why") ?? undefined };
  return s.why === "hunch" || (s.pick && Object.hasOwn(FACTS[s.pick], s.why ?? "")) ? s : { ...s, why: undefined };
}
