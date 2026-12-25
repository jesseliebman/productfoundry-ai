import "../experience/style.css";
import "./style.css";
import { el } from "../../src/ui/dom";
import { createFlow, onward, PORTFOLIO, title, type Kid } from "../experience/flow";
import { ADS, COLUMNS, COMPANY, SAMPLE, type Ad } from "./data";
import { AI_PICK, allowed, BROKEN, byId, compare, credits, expectedLine, FACTS, found, fromAddress, HUNCH, LABEL, lower, METRIC, pickOf, planFile, PROBLEMS, rate, reason, RISK, running, START, targets, test, toAddress, TOP, TRAITS, TWINS, verdict, x, type Kind, type Problem, type State, type Trait } from "./model";

let s: State = { ...START };
const sample = byId(SAMPLE);
const show = (selector: string) => document.querySelector(selector)?.scrollIntoView({ block: "nearest", behavior: "instant" });
function change(next: State, message: string, look?: string) { s = next; flow.redraw(); flow.say(message); if (look) show(look); }
const told = (kind: Kind, said: string, ...more: string[]) => el("div", { class: `told ${kind}` }, el("p", { class: "verdict" }, said), ...more.map((t) => el("p", {}, t)));
const press = (id: string, text: string, on: boolean, onclick: () => void, cls = "choice", label?: string) => el("button", { type: "button", id, class: cls, "aria-pressed": String(on), "aria-label": label, onclick }, text);
const act = (id: string, text: string, onclick: () => void) => el("button", { type: "button", id, class: "choice act", onclick }, text);
const cap = (t: string) => t[0]!.toUpperCase() + t.slice(1);
const count = (n: number) => n.toLocaleString("en-US");

/** The ad as it looked. A drawing made of real text, so it can be read out. */
const screenshot = (a: Ad) => el("figure", { class: "shot" }, el("figcaption", {}, "The screenshot"), el("p", { class: "file" }, `${a.name.toLowerCase().replace(" ", "-")}.png`),
  el("div", { class: "ad" }, el("p", { class: "ad-h" }, a.headline), el("p", {}, a.body), el("p", { class: "ad-b" }, a.button)));

/* ---------- 1. the sheet ---------- */
/** A few rows, the way the sheet had them: a detail for everything, and an image where the words should be. */
const drawSheet = () => el("table", { class: "sheet" }, el("caption", {}, `One sheet. ${ADS.length} ads, ${COLUMNS} columns. Here are three of the ads.`),
  el("thead", {}, el("tr", {}, ...["Ad", "Status", "Kept in", "What it says"].map((h) => el("th", { scope: "col" }, h)))),
  el("tbody", {}, ...[ADS[0]!, ADS[5]!, ADS[13]!].map((a, i) => el("tr", {}, el("th", { scope: "row" }, a.name), el("td", {}, "Live"), el("td", {}, i % 2 ? "System 2" : "System 1"), el("td", {}, el("span", { class: "thumb" }, "Image"))))));
const drawAsk = (): Kid[] => [
  ...title("What does our best ad say?", "The sheet has everything except that."),
  el("p", { class: "aside" }, `${COMPANY} is a recipe app. These ads are for its own classes and kitchen gear.`),
  el("div", { class: "claim" }, drawSheet(),
    el("p", { class: "do" }, "What would you do first?"),
    el("div", { class: "choices", role: "group", "aria-label": "What would you do first?" },
      press("s-words", "Turn the screenshots into text", s.start === "words", () => change({ ...s, start: "words" }, "Good start.", ".told")),
      press("s-sort", "Find the ad with the most clicks", s.start === "sort", () => change({ ...s, start: "sort" }, "You'd know which ad won, not why.", ".told"), "choice wrong")),
    s.start === "words" ? told("good", "Good start.", "You can't compare words that are stuck in an image.") : s.start === "sort" && told("bad", "You'd know which ad won, not why.", "You still couldn't read what it said.")),
];

/* ---------- 2. the first pass ---------- */
const drawPass = (): Kid[] => [
  ...(s.checked ? title(`The sheet said all ${ADS.length} were live.`, `${BROKEN.length} had a problem, and nobody knew.`) : s.read ? title("Now it's text.", "So a rule can check it.") : title("Right now it's only an image.", "You can't search it, check it or compare it.")),
  s.checked ? el("div", { class: "found" }, ...(["cut", "hidden", "off"] as Problem[]).map((p) => el("section", { class: p === "cut" ? "so-so" : "bad" }, el("h2", { class: "verdict" }, PROBLEMS[p].name), el("p", {}, el("b", {}, found(p).map((a) => a.name).join(", "))), el("p", {}, PROBLEMS[p].why))))
    : el("div", { class: "read" }, screenshot(sample),
      el("div", {}, el("h2", {}, "The text"),
        s.read ? el("dl", { class: "fields" }, ...([["Headline", sample.headline], ["Text", sample.body], ["Button", sample.button]] as const).map(([name, said]) => el("div", {}, el("dt", {}, name), el("dd", {}, said, el("small", {}, `${said.length} characters`))))) : el("p", { class: "after" }, "None yet."),
        s.read ? act("check", `Check all ${ADS.length} ads`, () => { change({ ...s, checked: true }, `${BROKEN.length} of ${ADS.length} had a problem.`); window.scrollTo({ top: 0, behavior: "instant" }); document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true }); }) : act("turn", "Turn it into text", () => { change({ ...s, read: true }, "Now it's text."); show("#check"); document.getElementById("check")?.focus({ preventScroll: true }); }))),
  s.checked && el("p", { class: "after" }, "The rules are the same for every ad: how long the words can be, and whether anybody has seen it."),
];

/* ---------- 3. ask it ---------- */
const drawAskIt = (): Kid[] => {
  const t = s.trait, chart = t && drawChart(t);
  return [
    ...title("Which ads do better?", "Now the words are connected to the numbers, so you can ask."),
    el("div", { class: "choices", role: "group", "aria-label": "Questions to ask" }, ...TRAITS.map((k) => press(`t-${k}`, LABEL[k].ask, t === k, () => { const c = compare(k, s.out); change({ ...s, trait: k }, `${cap(LABEL[k].ads)}: ${Math.round(c.yes)} ${METRIC[k].says}. All the others: ${Math.round(c.no)}.`, "#out"); }))),
    chart,
  ];
};
function drawChart(t: Trait): HTMLElement {
  const c = compare(t, s.out), m = METRIC[t], v = verdict(t);
  const each = running(s.out).map((a) => ({ a, r: rate([a], t) })).sort((p, q) => q.r - p.r), most = each[0]!.r;
  const half = (cls: string, name: string, n: number) => el("p", { class: cls }, el("span", {}, name), el("b", {}, String(Math.round(n))));
  return el("section", { class: "chart", "aria-labelledby": "chart-h" },
    el("h2", { id: "chart-h" }, cap(m.says)),
    el("div", { class: "halves" }, half("yes", cap(LABEL[t].ads), c.yes), half("no", "All the others", c.no)),
    s.out ? told(v.kind, v.said, v.why) : el("p", { class: "after" }, `Your best ad is ${TOP.name}: “${TOP.headline}.” One ad that far ahead can throw off the average. Take it out and see.`),
    press("out", s.out ? `Put ${TOP.name} back` : `Take out ${TOP.name}`, s.out, () => { const out = !s.out; change({ ...s, out }, out ? `${v.said} ${v.why}` : `${TOP.name} is back in.`, "#out"); }, "small"),
    el("ol", { class: "bars" }, ...each.map(({ a, r }) => el("li", { class: a[t] ? "yes" : "no", title: `${a.name}: ${count(a.views)} views, ${count(a.clicks)} clicks, ${count(a.signups)} signups` },
      el("span", { class: "who" }, a.name, el("span", { class: "sr" }, a[t] ? `, one of the ${LABEL[t].ads}` : "")), el("span", { class: "track" }, el("i", { style: `width:${((r / most) * 100).toFixed(1)}%` })), el("span", { class: "val" }, String(Math.round(r)))))),
    everyAd());
}
const everyAd = () => el("details", { class: "more", id: "all" }, el("summary", { id: "all-s" }, `Look through all ${ADS.length} ads`),
  el("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": "All the ads" }, el("table", {},
    el("thead", {}, el("tr", {}, ...["Ad", "Headline"].map((h) => el("th", { scope: "col" }, h)), ...TRAITS.map((t) => el("th", { scope: "col", class: "mid" }, LABEL[t].short)), ...["Views", "Clicks", "Signups"].map((h) => el("th", { scope: "col", class: "num" }, h)))),
    el("tbody", {}, ...ADS.map((a) => el("tr", {}, el("th", { scope: "row" }, a.name), el("td", {}, a.headline), ...TRAITS.map((t) => el("td", { class: "mid" }, a[t] ? "Yes" : el("span", { class: "none" }, "–", el("span", { class: "sr" }, "No")))), ...[a.views, a.clicks, a.signups].map((n) => el("td", { class: "num" }, count(n)))))))));

/* ---------- 4. pick one ---------- */
const drawPick = (): Kid[] => [
  ...title("Which trend would you test first?", "A trend is a reason to test, not proof."),
  el("div", { class: "cards", role: "group", "aria-label": "Trends to choose from" }, ...TRAITS.map((t) => {
    const on = s.pick === t, v = verdict(t);
    return el("article", { class: `card${on ? " on" : ""}` }, el("h2", {}, LABEL[t].do), t === AI_PICK && el("span", { class: "tag" }, "The AI would pick this"),
      el("p", {}, `For ${targets(t).length} ads.`), el("p", {}, LABEL[t].work),
      on && el("div", { class: "why" }, told(v.kind, v.said, v.why, expectedLine(t)), el("h3", { id: "why-h" }, t === AI_PICK ? "You agreed with the AI. Why?" : "You went against the AI. Why?"),
        el("div", { class: "reasons", role: "group", "aria-labelledby": "why-h" }, ...[...Object.entries(FACTS[t]), ["hunch", HUNCH] as const].map(([id, text]) => press(`w-${id}`, text, s.why === id, () => change({ ...s, why: id }, `Your reason: ${text}`, ".why"), "reason")))),
      press(`p-${t}`, on ? "You picked this" : "Test this first", on, () => { if (!on) change(pickOf(s, t), `You picked: ${LABEL[t].do}. Now say why.`, ".why"); }, "choice", `${on ? "You picked this" : "Test this first"}: ${LABEL[t].do}`));
  })),
];

/* ---------- 5. the test ---------- */
function save() {
  const text = planFile(s);
  if (!text) return;
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  el("a", { href: url, download: "ad-test.md" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  flow.say("Your proposal is saved.");
}
const drawPlan = (): Kid[] => {
  const t = s.pick!, v = verdict(t), plan = test(t);
  const version = (name: string, w: { headline: string; body: string; button: string }, note: string) => el("div", {}, el("h3", {}, name), el("div", { class: "ad" }, el("p", { class: "ad-h" }, w.headline), el("p", {}, w.body), el("p", { class: "ad-b" }, w.button)), el("p", { class: "aside" }, note));
  return [
    ...title("Here's what you'd propose.", v.kind === "bad" ? "It's yours, but the numbers don't back it." : undefined),
    el("article", { class: "proposal", id: "plan" },
      el("header", {}, el("h2", {}, `Test this: ${lower(LABEL[t].do)}.`), el("p", {}, `Start with the ${plan.first.name.toLowerCase()} ad. People see it the most.`)),
      el("div", { class: "versions" }, version("Old headline", plan.now, "The text was cut off. It's shorter in both."), version("New headline", plan.next, "Drafted by the simulated AI. It fits the rules.")),
      el("div", { class: "cols" },
        el("div", {}, el("h3", {}, "Why"), el("p", {}, reason(s)!), s.why === "hunch" && el("p", { class: "aside" }, "No fact is behind this yet."), told(v.kind, v.said, v.why), t === "you" && el("p", { class: "aside" }, TWINS.map((w) => `${w.without.name}: ${x(w.times)} the clicks.`).join(" "))),
        el("div", {}, el("h3", {}, "The test"), el("p", {}, plan.how), el("p", { class: "after" }, plan.rule)),
        el("div", {}, el("h3", {}, "If it works"), el("p", {}, `Rewrite ${targets(t).length - 1} more. ${expectedLine(t)}`), el("p", { class: "aside" }, "An estimate, not a promise."), el("h3", {}, "What could be wrong"), el("p", {}, RISK[t]))),
      el("div", { class: "still" }, el("h3", {}, "Fix these now"), el("ul", {}, ...(["cut", "hidden", "off"] as Problem[]).map((p) => el("li", {}, `${PROBLEMS[p].name}: ${found(p).map((a) => a.name).join(", ")}.`))))),
    el("h2", {}, "Who did what"),
    el("ul", { class: "mine" }, ...credits(s).map(([who, did]) => el("li", {}, el("b", {}, who), ` ${did}.`))),
    el("div", { class: "row again" }, el("button", { type: "button", id: "save", class: "small", onclick: save }, "Save the proposal"), el("button", { type: "button", id: "again", class: "link", onclick: () => flow.go(3) }, "Pick another trend")),
    everyAd(),
    onward(),
    el("p", { class: "aside" }, "This app used to ask a different question. ", el("a", { id: "older", href: "./second-version/" }, "Why do people quit setup?")),
  ];
};

const flow = createFlow(document.getElementById("app")!, {
  product: "ProductFoundry",
  note: `${COMPANY} is made up. The AI is simulated.`,
  shows: "It puts what ads say next to how they did.",
  built: `${PORTFOLIO}stories/best-ad/`,
  builtLabel: "The real story",
  choices: () => toAddress(s),
  // A link somebody shared starts at the beginning, so nobody else's choices are ever called yours.
  load: (p, own) => { if (own) s = fromAddress(p); },
  own: () => true,
  allowed: () => allowed(s),
  steps: [
    { id: "start", label: "The sheet", draw: drawAsk, next: () => (s.start ? { label: "Read the first one" } : "Pick one to start.") },
    { id: "check", label: "First pass", draw: drawPass, next: () => (s.checked ? { label: "Connect the numbers" } : s.read ? "Now check them all." : "Turn it into text.") },
    { id: "compare", label: "Ask it", draw: drawAskIt, next: () => (s.trait ? { label: "Pick a trend" } : "Pick a question.") },
    { id: "first", label: "Pick one", draw: drawPick, next: () => (!s.pick ? "Pick one to test first." : reason(s) ? { label: "See your test" } : "Say why.") },
    { id: "plan", label: "The test", draw: drawPlan, done: () => true, next: () => "That's the test." },
  ],
});
flow.start();
