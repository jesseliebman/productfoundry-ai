import "./frame.css";
import "./style.css";
import { el, mini } from "./dom";
import { createFlow, onward, PORTFOLIO, title, type Kid } from "./flow";
import { ADS, COLUMNS, COMPANY, SAMPLE, type Ad } from "./data";
import { AI_PICK, allowed, BROKEN, byId, compare, expectedLine, FACTS, found, fromAddress, HUNCH, LABEL, METRIC, pickOf, plan, planFile, PROBLEMS, rate, reason, RULES_FIRST, running, START, targets, toAddress, TOP, TOP_WHY, TRAITS, verdict, type Kind, type Problem, type State, type Trait } from "./model";

let s: State = { ...START };
/** True while the choices on screen came with a link. They are never called yours until you pick a trend or a reason yourself. */
let linked = false;
const sample = byId(SAMPLE);
const show = (selector: string) => document.querySelector(selector)?.scrollIntoView({ block: "nearest", behavior: "instant" });
function change(next: State, message: string, look?: string) {
  const open = [...document.querySelectorAll("details[open]")].map((d) => d.id);
  s = next; if (!s.pick) linked = false;
  flow.redraw(); flow.say(message);
  // What somebody unfolded stays unfolded, unless they moved to another trend.
  for (const id of open) document.getElementById(id)?.setAttribute("open", "");
  if (look) show(look);
}
const told = (kind: Kind, said: string, ...more: Kid[]) => el("div", { class: `told ${kind}` }, el("p", { class: "verdict" }, said), ...more.map((t) => (typeof t === "string" ? el("p", {}, t) : t)));
const fold = (id: string, name: string, ...kids: Kid[]) => el("details", { class: "fold", id }, el("summary", {}, name), el("div", {}, ...kids));
const lines = (...text: (string | undefined)[]) => text.map((t) => t && el("p", {}, t));
/** One number with each verdict. The rest is one press away. */
const judged = (t: Trait, ...more: string[]) => { const v = verdict(t); return told(v.kind, v.said, v.why, fold(`sure-${t}`, "How sure is this?", ...lines(...v.sure, ...more))); };
const press = (id: string, text: string, on: boolean, onclick: () => void, cls = "choice", label?: string) => el("button", { type: "button", id, class: cls, "aria-pressed": String(on), "aria-label": label, onclick }, text);
const act = (id: string, text: string, onclick: () => void) => el("button", { type: "button", id, class: "choice act", onclick }, text);
const cap = (t: string) => t[0]!.toUpperCase() + t.slice(1);
const count = (n: number) => n.toLocaleString("en-US");

/** The ad as it looked. A drawing made of real text, so it can be read out. */
const screenshot = (a: Ad) => el("figure", { class: "shot" }, el("figcaption", {}, "The screenshot"), el("p", { class: "file" }, `${a.name.toLowerCase().replace(" ", "-")}.png`),
  el("div", { class: "ad" }, el("p", { class: "ad-h" }, a.headline), el("p", {}, a.body), el("p", { class: "ad-b" }, a.button)));

/** Said at the top of every step a link opened, with a way to start fresh. */
const fromLink = () => linked && el("div", { class: "from-link" }, el("p", {}, "The choices here came with the link."), act("mine", "Start my own", () => { s = { ...START }; linked = false; flow.go(0); }));

/* ---------- 1. the sheet ---------- */
/** A few rows, the way the sheet had them: a detail for everything, and an image where the words should be. */
const drawSheet = () => el("table", { class: "sheet" }, el("caption", {}, `${COMPANY} is a recipe app. Its sheet has ${ADS.length} ads and ${COLUMNS} columns. Here are three ads.`),
  el("thead", {}, el("tr", {}, ...["Ad", "Status", "Kept in", "What it says"].map((h) => el("th", { scope: "col" }, h)))),
  el("tbody", {}, ...[ADS[0]!, ADS[5]!, ADS[13]!].map((a, i) => el("tr", {}, el("th", { scope: "row" }, a.name), el("td", {}, "Live"), el("td", {}, i % 2 ? "System 2" : "System 1"), el("td", {}, el("span", { class: "thumb" }, "Image"))))));
const drawAsk = (): Kid[] => [
  ...title("What does our best ad say?", "The sheet has everything except that."),
  el("div", { class: "claim" }, drawSheet(),
    el("p", { class: "do" }, "What would you do first?"),
    el("div", { class: "choices", role: "group", "aria-label": "What would you do first?" },
      press("s-words", "Turn the screenshots into text", false, () => pickFirst("words")),
      press("s-sort", "Find the ad with the most clicks", false, () => pickFirst("sort")))),
];
/** What the first choice gets you. It leads the screen it opens. */
const FIRST = { words: ["good", "Good start.", "You can't compare words that are stuck in an image."], sort: ["bad", "You'd know which ad won, not why.", "You still couldn't read what it said."] } as const;
/** The next part of the first step opens at its top, and the keyboard goes with it. */
function turnTo(next: State, message: string) {
  change(next, message);
  window.scrollTo({ top: 0, behavior: "instant" });
  document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
}
const pickFirst = (start: "words" | "sort") => turnTo({ ...s, start }, FIRST[start][1]);

/** The AI in here is simulated. This says where to see a real one, or where to go next. */
const realOne = (id: string, before: string, link: string, href = "./ai-test/") => el("p", { class: "aside real" }, before, el("a", { id, href }, link), before && ".");

/* The same step: one screenshot becomes text, then the rules check every ad. Each press replaces what the last one showed. */
const drawPass = (): Kid[] => {
  const [kind, said, why] = FIRST[s.start!];
  if (s.checked) return [
    ...title(`The sheet said all ${ADS.length} were live.`, `${BROKEN.length} had a problem, and nobody knew.`),
    el("div", { class: "found" }, ...(["cut", "hidden", "off"] as Problem[]).map((p) => el("section", { class: p === "cut" ? "so-so" : "bad" }, el("h2", { class: "verdict" }, PROBLEMS[p].name), el("p", {}, el("b", {}, found(p).map((a) => a.name).join(", "))), el("p", {}, PROBLEMS[p].why)))),
  ];
  if (s.read) return [
    ...title("Now it's text.", "So a rule can check it."),
    el("dl", { class: "fields" }, ...([["Headline", sample.headline], ["Text", sample.body], ["Button", sample.button]] as const).map(([name, words]) => el("div", {}, el("dt", {}, name), el("dd", {}, words, el("small", {}, `${words.length} characters`))))),
    act("check", `Check all ${ADS.length} ads`, () => turnTo({ ...s, checked: true }, `${BROKEN.length} of ${ADS.length} had a problem.`)),
  ];
  return [
    ...title("Right now it's only an image."),
    told(kind, said, why),
    screenshot(sample),
    act("turn", "Turn it into text", () => { turnTo({ ...s, read: true }, "Now it's text."); }),
    realOne("real-pass", "The AI here is simulated. ", "See how a real one did"),
  ];
};
const drawStart = () => (s.start ? drawPass() : drawAsk());
/** Back goes through the parts of the first step before there's nowhere left to go. */
const backInside = () => {
  if (!s.start) return false;
  turnTo(s.checked ? { ...s, checked: false } : s.read ? { ...s, read: false } : { ...s, start: undefined }, "Back a step.");
  return true;
};

/* ---------- 2. ask it ---------- */
const drawAskIt = (): Kid[] => {
  const t = s.trait, chart = t && drawChart(t);
  return [
    ...title("Which ads do better?", "Now the words are connected to the numbers, so you can ask."),
    el("div", { class: "choices", role: "group", "aria-label": "Questions to ask" }, ...TRAITS.map((k) => press(`t-${k}`, LABEL[k].ask, t === k, () => { const c = compare(k, s.out); change({ ...s, trait: k }, `${cap(LABEL[k].ads)}: ${Math.round(c.yes)} ${METRIC[k].says}. All the others: ${Math.round(c.no)}.`, "#out"); }))),
    chart,
  ];
};
const COUNTS = ["Views", "Clicks", "Signups"];
function drawChart(t: Trait): HTMLElement {
  const c = compare(t, s.out), m = METRIC[t], v = verdict(t), weak = TRAITS.find((k) => k !== t && verdict(k).kind === "bad");
  const each = running(s.out).map((a) => ({ a, r: rate([a], t) })).sort((p, q) => q.r - p.r), most = each[0]!.r;
  const half = (cls: string, name: string, n: number) => el("p", { class: cls }, el("span", {}, name), el("b", {}, String(Math.round(n))));
  return el("section", { class: "chart", "aria-labelledby": "chart-h" },
    el("h2", { id: "chart-h" }, cap(m.says)),
    el("div", { class: "halves" }, half("yes", cap(LABEL[t].ads), c.yes), half("no", "All the others", c.no)),
    s.out ? judged(t, TOP_WHY) : el("p", { class: "after" }, `Your best ad is ${TOP.name}: “${TOP.headline}.” One ad that far ahead can throw off the average. Take it out and see.`),
    s.out && weak && el("p", { class: "aside" }, `Now ask about ${LABEL[weak].ads}. That one falls apart.`),
    press("out", s.out ? `Put ${TOP.name} back` : `Take out ${TOP.name}`, s.out, () => { const out = !s.out; change({ ...s, out, tried: true }, out ? `${v.said} ${v.why} ${TOP_WHY}` : `${TOP.name} is back in.`, "#out"); }, s.tried ? "small" : "small first"),
    el("details", { class: "more", id: "each" }, el("summary", { id: "each-s" }, `See all ${each.length} side by side`), el("ol", { class: "bars" }, ...each.map(({ a, r }) => el("li", { class: a[t] ? "yes" : "no", title: `${a.name}: ${count(a.views)} views, ${count(a.clicks)} clicks, ${count(a.signups)} signups` },
      el("span", { class: "who" }, a.name, el("span", { class: "sr" }, a[t] ? `, one of the ${LABEL[t].ads}` : "")), el("span", { class: "track" }, el("i", { style: `width:${((r / most) * 100).toFixed(1)}%` })), el("span", { class: "val" }, String(Math.round(r)))))), everyAd()));
}
/** On a phone each ad is its own block, so no headline is cut off. The roles are spelled out because changing how a table is laid out can drop them. */
const everyAd = () => el("details", { class: "more", id: "all" }, el("summary", { id: "all-s" }, `Look through all ${ADS.length} ads`),
  el("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": "All the ads" }, el("table", { role: "table" },
    el("thead", { role: "rowgroup" }, el("tr", { role: "row" }, ...["Ad", "Headline"].map((h) => el("th", { scope: "col", role: "columnheader" }, h)), ...TRAITS.map((t) => el("th", { scope: "col", role: "columnheader", class: "mid" }, LABEL[t].short)), ...COUNTS.map((h) => el("th", { scope: "col", role: "columnheader", class: "num" }, h)))),
    el("tbody", { role: "rowgroup" }, ...ADS.map((a) => el("tr", { role: "row" }, el("th", { scope: "row", role: "rowheader" }, a.name), el("td", { role: "cell" }, a.headline), ...TRAITS.map((t) => el("td", { role: "cell", class: "mid", "data-label": LABEL[t].short }, a[t] ? el("span", { class: "yes" }, "Yes") : el("span", { class: "none" }, "–", el("span", { class: "sr" }, "No")))), ...[a.views, a.clicks, a.signups].map((n, i) => el("td", { role: "cell", class: "num", "data-label": COUNTS[i] }, count(n)))))))));

/* ---------- 3. pick one ---------- */
const drawPick = (): Kid[] => [
  ...title("Which trend would you test first?", "A trend is a reason to test, not proof."),
  el("div", { class: "cards", role: "group", "aria-label": "Trends to choose from" }, ...TRAITS.map((t) => {
    const on = s.pick === t, mine = linked ? "Picked in the link" : "You picked this";
    return el("article", { class: `card${on ? " on" : ""}` }, el("h2", {}, LABEL[t].do), t === AI_PICK && el("span", { class: "tag" }, "The AI would pick this"),
      on && el("div", { class: "why" }, el("p", {}, `For ${targets(t).length} ads. ${LABEL[t].work}`), judged(t, expectedLine(t)), el("h3", { id: "why-h" }, linked ? "The reason in the link" : t === AI_PICK ? "You agreed with the AI. Why?" : "You went against the AI. Why?"),
        el("div", { class: "reasons", role: "group", "aria-labelledby": "why-h" }, ...[...Object.entries(FACTS[t]), ["hunch", HUNCH] as const].map(([id, text]) => press(`w-${id}`, text, s.why === id, () => { linked = false; change({ ...s, why: id }, `Your reason: ${text}`, ".why"); }, "reason")))),
      press(`p-${t}`, on ? mine : "Test this first", on, () => { if (on && !linked) return; linked = false; change(on ? { ...s, why: undefined } : pickOf(s, t), `You picked: ${LABEL[t].do}. Now say why.`, ".why"); }, "choice", `${on ? mine : "Test this first"}: ${LABEL[t].do}`));
  })),
];

/* ---------- 4. the test ---------- */
function save() {
  const text = planFile(s, linked);
  if (!text) return;
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  el("a", { href: url, download: "ad-test.md" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  flow.say("Your proposal is saved.");
}
/** Two people, a fork in the road, a warning, a rising line and a magnifying glass. */
const MINIS = { people: "M10 5a4 4 0 1 0 .01 0M3 27c0-7 3-10 7-10s7 3 7 10M22 7a4 4 0 1 0 .01 0M22 18c4 0 7 3 7 9", rule: "M16 29V17M16 17L6 7M16 17L26 7M6 14V7h7M19 7h7v7", fix: "M16 4L29 27H3ZM16 13v6M16 23.2v.1", works: "M4 26L13 16l5 5L28 7M20 7h8v8", find: "M13 4a9 9 0 1 0 .01 0M20 20l8 8" };
const drawPlan = (): Kid[] => {
  const p = plan(s, linked)!, { v, run } = p, aside = (text?: string) => text && el("p", { class: "aside" }, text);
  const headline = (name: string, text: string) => el("div", {}, el("h3", {}, name), el("p", { class: "ad ad-h" }, text));
  const whole = (name: string, w: { headline: string; body: string; button: string }, note: string) => el("div", {}, el("h3", {}, name), el("div", { class: "ad" }, el("p", { class: "ad-h" }, w.headline), el("p", {}, w.body), el("p", { class: "ad-b" }, w.button)), aside(note));
  return [
    ...title(linked ? "Here's what the link proposes." : "Here's what you'd propose.", p.doubt),
    el("article", { class: "proposal", id: "plan" },
      el("header", {}, el("h2", {}, `${p.title}.`), el("p", {}, p.start)),
      el("div", { class: "versions" }, headline("Old headline", run.now.headline), headline("New headline", run.next.headline), p.needs && el("p", { class: "needs" }, p.needs)),
      el("div", { class: "cols" },
        el("div", {}, el("h3", {}, "Why"), el("p", {}, p.why), aside(p.hunch), told(v.kind, v.said, v.why)),
        el("div", {}, el("h3", {}, "The test"), el("p", { class: "step" }, mini(MINIS.people), `${run.how} ${run.long}`), el("p", { class: "after step" }, mini(MINIS.rule), RULES_FIRST), el("ul", { class: "rules" }, ...run.rules.map((r) => el("li", {}, ...r.split(/(it won|it lost|inconclusive)/).map((w, i) => (i % 2 ? el("b", {}, w) : w))))))),
      el("div", { class: "folds" },
        fold("f-sure", "How sure is this?", ...lines(...v.sure, run.odds, run.limit, run.counts), el("h3", {}, "What could be wrong"), el("p", {}, p.risk)),
        fold("f-check", "Before you read the result", ...lines(...run.checks)),
        fold("f-ads", "See both ads", el("div", { class: "both" }, whole("Old ad", run.now, p.notes.now), whole("New ad", run.next, p.notes.next))),
        fold("f-next", "What to do next", el("div", { class: "step" }, mini(MINIS.fix), el("h3", {}, "Fix these now"), el("ul", {}, ...p.fix.map((f) => el("li", {}, f.line)))), el("div", { class: "step" }, mini(MINIS.works), el("h3", {}, "If it works"), ...lines(p.works, p.assumes)), el("div", { class: "step" }, mini(MINIS.find), el("h3", {}, "Find out"), el("p", {}, p.next))),
        fold("f-who", "Who decided what", el("ul", { class: "who-chose" }, ...p.who.map(([line]) => el("li", {}, line)))))),
    el("div", { class: "row again" }, el("button", { type: "button", id: "save", class: "small", onclick: save }, "Save the proposal"), el("button", { type: "button", id: "again", class: "link", onclick: () => flow.go(2) }, "Pick another trend")),
    el("div", { class: "row ways" }, el("a", { class: "small", id: "own-end", href: "./your-test/" }, "Check your own ad"), realOne("real-end", "", "How a real AI did")),
    onward(),
  ];
};

const flow = createFlow(document.getElementById("app")!, {
  product: "ProductFoundry",
  plain: "Find out which ad words work",
  note: `${COMPANY} is made up. The AI is simulated.`,
  shows: "It puts what ads say next to how they did.",
  built: `${PORTFOLIO}stories/best-ad/`,
  names: true,
  choices: () => toAddress(s),
  // A shared link opens where it was shared, and says the choices came with it, so nobody else's are ever called yours.
  load: (p, own) => { s = fromAddress(p); linked = !own && !!s.pick; },
  own: () => !linked,
  allowed: () => allowed(s),
  steps: [
    { id: "start", label: "The sheet", draw: () => [fromLink(), ...drawStart()], back: backInside, canBack: () => !!s.start, next: () => (s.checked ? { label: "Connect the numbers" } : s.read ? "Now check them all." : s.start ? "Turn it into text." : "Pick one to start.") },
    { id: "compare", label: "Ask it", draw: () => [fromLink(), ...drawAskIt()], next: () => (!s.trait ? "Pick a question." : s.tried ? { label: "Pick a trend" } : `Take out ${TOP.name} first.`) },
    { id: "first", label: "Pick one", draw: () => [fromLink(), ...drawPick()], next: () => (!s.pick ? "Pick one to test first." : reason(s) ? { label: "See your test" } : "Say why.") },
    { id: "plan", label: "The test", draw: () => [fromLink(), ...drawPlan()], done: () => true, next: () => "" },
  ],
});
flow.start();
