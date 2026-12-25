import "../experience/style.css";
import "./style.css";
import { el } from "../../src/ui/dom";
import { createFlow, onward, PORTFOLIO, title, type Kid } from "../experience/flow";
import { ADS, COMPANY, LIMITS, MISREAD, SAMPLE, type Ad } from "./data";
import { AI_PICK, allowed, byId, compare, credits, CUT_OFF, expectedLine, FACTS, fromAddress, howToKnow, HUNCH, LABEL, METRIC, pickOf, planFile, rate, reason, RISK, running, START, targets, toAddress, TOP, TRAITS, TWINS, verdict, x, type Field, type Kind, type State, type Trait } from "./model";

let s: State = { ...START };
const sample = byId(SAMPLE);
const show = (selector: string) => document.querySelector(selector)?.scrollIntoView({ block: "nearest", behavior: "instant" });
function change(next: State, message: string, look?: string) { s = next; flow.redraw(); flow.say(message); if (look) show(look); }
const told = (kind: Kind, said: string, ...more: string[]) => el("div", { class: `told ${kind}` }, el("p", { class: "verdict" }, said), ...more.map((t) => el("p", {}, t)));
const press = (id: string, text: string, on: boolean, onclick: () => void, cls = "choice", label?: string) => el("button", { type: "button", id, class: cls, "aria-pressed": String(on), "aria-label": label, onclick }, text);
const count = (n: number) => n.toLocaleString("en-US");

/** The ad as it looked. A drawing made of real text, so it can be read out. */
const screenshot = (a: Ad) => el("figure", { class: "shot" }, el("figcaption", {}, "The screenshot"),
  el("div", { class: "ad" }, el("p", { class: "ad-h" }, a.headline), el("p", {}, a.body), el("p", { class: "ad-b" }, a.button)));

/* ---------- 1. the ask ---------- */
const drawAsk = (): Kid[] => {
  const words = "Get the words out of the screenshots", answer = "Ask the AI which ad is best";
  return [
    ...title("What does our best ad say?", "Your boss wants more like it. Nobody can answer."),
    el("p", { class: "aside" }, `${COMPANY} is a recipe app. It ran ${ADS.length} ads for its own classes and kitchen gear.`),
    el("div", { class: "claim" },
      el("div", { class: "apart" }, el("p", {}, el("b", {}, "The numbers"), " are in a dashboard."), el("p", {}, el("b", {}, "The words"), " are in screenshots.")),
      el("p", { class: "do" }, "What would you do first?"),
      el("div", { class: "choices", role: "group", "aria-label": "What would you do first?" },
        press("s-words", words, s.start === "words", () => change({ ...s, start: "words" }, "Good start.", ".told")),
        press("s-answer", answer, s.start === "answer", () => change({ ...s, start: "answer" }, "It can't know yet.", ".told"), "choice wrong")),
      s.start === "words" ? told("good", "Good start.", "Put both in one place and you can ask.") : s.start === "answer" && told("bad", "It can't know yet.", "It would see the numbers, not what the ads said. You'd get a guess.")),
  ];
};

/* ---------- 2. read one ---------- */
const FIELDS: [Field, string][] = [["headline", "Headline"], ["body", "Text"], ["button", "Button"], ["picture", "Picture"], ["page", "Opens"]];
const truth = (f: Field) => (f === "picture" ? (sample.picture ? "Yes" : "No") : f === "page" ? (sample.page ? "Its own page" : "The shop") : sample[f]);
const readAs = (f: Field) => (f === MISREAD.field && !s.fixed ? MISREAD.said : truth(f));
const drawRead = (): Kid[] => [
  ...title(s.fixed ? "You caught it." : "What did the AI get wrong?", s.fixed ? "The ad says 20%, not 70%." : "It read this ad for you. One line is wrong."),
  el("div", { class: "read" }, screenshot(sample),
    el("div", {}, el("h2", {}, "What the AI read"),
      el("ul", { class: "fields" }, ...FIELDS.map(([f, name]) => {
        const right = s.fixed && f === MISREAD.field;
        return el("li", { class: right ? "right" : undefined }, s.fixed
          ? el("p", { id: `f-${f}`, tabindex: "-1" }, el("span", {}, name), readAs(f), right && el("small", {}, "You fixed this"))
          : el("button", { type: "button", id: `f-${f}`, onclick: () => (f === MISREAD.field ? change({ ...s, fixed: true, missed: undefined }, "You caught it. The ad says 20%, not 70%.", ".told") : change({ ...s, missed: f }, `The ${name.toLowerCase()} matches. Look again.`, ".told")) }, el("span", {}, name), readAs(f)));
      })),
      s.fixed ? told("so-so", "A rule found something too.", `The text is ${sample.body.length} characters and the limit is ${LIMITS.body}, so a phone cuts it off. ${CUT_OFF.length} of the ${ADS.length} ads do this.`)
        : s.missed && told("bad", "That one matches.", "Look again. Check it against the screenshot."))),
  s.fixed && el("p", { class: "after" }, "The rule can count letters. It can't tell 20% from 70%. That took you."),
  s.fixed && el("p", { class: "aside" }, `The demo checked the other ${ADS.length - 1}.`),
];

/* ---------- 3. put it together ---------- */
const drawTogether = (): Kid[] => {
  const t = s.trait, chart = t && drawChart(t);
  return [
    ...title("What do the good ones share?", "Now the words and the numbers are in one place."),
    el("div", { class: "choices", role: "group", "aria-label": "What to compare" }, ...TRAITS.map((k) => press(`t-${k}`, LABEL[k].name, t === k, () => { const c = compare(k, s.out); change({ ...s, trait: k }, `${LABEL[k].name}: ${c.yes.toFixed(1)} with, ${c.no.toFixed(1)} without.`, "#out"); }))),
    chart,
  ];
};
function drawChart(t: Trait): HTMLElement {
  const c = compare(t, s.out), m = METRIC[t], v = verdict(t);
  const each = running(s.out).map((a) => ({ a, r: rate([a], t) })).sort((p, q) => q.r - p.r), most = each[0]!.r;
  const half = (cls: string, name: string, n: number) => el("p", { class: cls }, el("b", {}, n.toFixed(1)), el("span", {}, name));
  return el("section", { class: "chart", "aria-labelledby": "chart-h" },
    el("h2", { id: "chart-h" }, m.says[0]!.toUpperCase() + m.says.slice(1)),
    el("div", { class: "halves" }, half("yes", `With ${LABEL[t].name.toLowerCase()}`, c.yes), half("no", "Without", c.no)),
    s.out ? told(v.kind, v.said, v.why) : el("p", { class: "after" }, `Your best ad is ${TOP.name}: “${TOP.headline}.” Is it doing all the work?`),
    press("out", s.out ? `Put ${TOP.name} back` : `Take out ${TOP.name}`, s.out, () => { const out = !s.out; change({ ...s, out }, out ? `${v.said} ${v.why}` : `${TOP.name} is back in.`, "#out"); }, "small"),
    el("ol", { class: "bars" }, ...each.map(({ a, r }) => el("li", { class: a[t] ? "yes" : "no", title: `${a.name}: ${count(a.views)} views, ${count(a.taps)} taps, ${count(a.signups)} sign-ups` },
      el("span", { class: "who" }, a.name, el("span", { class: "sr" }, a[t] ? `, with ${LABEL[t].name.toLowerCase()}` : ", without")), el("span", { class: "track" }, el("i", { style: `width:${((r / most) * 100).toFixed(1)}%` })), el("span", { class: "val" }, r.toFixed(1))))),
    everyAd());
}
const everyAd = () => el("details", { class: "more", id: "all" }, el("summary", { id: "all-s" }, `Look through all ${ADS.length} ads`),
  el("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": "All the ads" }, el("table", {}, el("thead", {}, el("tr", {}, ...["Ad", "What it says", "Picture", "Deadline", "Own page", "Views", "Taps", "Sign-ups"].map((h) => el("th", { scope: "col" }, h)))),
    el("tbody", {}, ...ADS.map((a) => el("tr", {}, el("th", { scope: "row" }, a.name), el("td", {}, `${a.headline}. ${a.body}`), ...[a.picture, a.deadline, a.page].map((b) => el("td", {}, b ? "Yes" : "No")), ...[a.views, a.taps, a.signups].map((n) => el("td", { class: "num" }, count(n)))))))));

/* ---------- 4. pick one ---------- */
const drawPick = (): Kid[] => [
  ...title("What would you change first?", "There's time for one."),
  el("div", { class: "cards", role: "group", "aria-label": "Changes to choose from" }, ...TRAITS.map((t) => {
    const on = s.pick === t, v = verdict(t);
    return el("article", { class: `card${on ? " on" : ""}` }, el("h2", {}, LABEL[t].do), t === AI_PICK && el("span", { class: "tag" }, "The AI would pick this"),
      el("p", {}, `For ${targets(t).length} ads.`), el("p", {}, LABEL[t].work),
      on && el("div", { class: "why" }, told(v.kind, v.said, v.why, expectedLine(t)), el("h3", { id: "why-h" }, t === AI_PICK ? "You agreed with the AI. Why?" : "You went against the AI. Why?"),
        el("div", { class: "reasons", role: "group", "aria-labelledby": "why-h" }, ...[...Object.entries(FACTS[t]), ["hunch", HUNCH] as const].map(([id, text]) => press(`w-${id}`, text, s.why === id, () => change({ ...s, why: id }, `Your reason: ${text}`, ".why"), "reason")))),
      press(`p-${t}`, on ? "You picked this" : "Do this first", on, () => { if (!on) change(pickOf(s, t), `You picked: ${LABEL[t].do}. Now say why.`, ".why"); }, "choice", `${on ? "You picked this" : "Do this first"}: ${LABEL[t].do}`));
  })),
];

/* ---------- 5. the plan ---------- */
function save() {
  const text = planFile(s);
  if (!text) return;
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  el("a", { href: url, download: "ad-plan.md" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  flow.say("Your plan is saved.");
}
const drawPlan = (): Kid[] => {
  const t = s.pick!, v = verdict(t), list = targets(t);
  const twins = t === "picture" && el("p", { class: "aside" }, TWINS.map((w) => `${w.without.name}: ${x(w.times)} the taps.`).join(" "));
  return [
    ...title("Here's your plan.", v.kind === "bad" ? "It's yours, but the numbers don't back it." : undefined),
    el("article", { class: "proposal", id: "plan" },
      el("header", {}, el("h2", {}, `${LABEL[t].do}.`), el("p", {}, `Start with the ${list[0]!.name.toLowerCase()} ad. People see it the most.`)),
      el("div", { class: "cols" },
        el("div", {}, el("h3", {}, "Why"), el("p", {}, reason(s)!), s.why === "hunch" && el("p", { class: "aside" }, "No fact is behind this yet."), told(v.kind, v.said, v.why), twins),
        el("div", {}, el("h3", {}, "What to expect"), el("p", {}, expectedLine(t)), el("p", { class: "aside" }, "An estimate, not a promise."), el("h3", {}, "The work"), el("p", {}, LABEL[t].work), el("h3", {}, "Which ads"), el("p", {}, list.map((a) => a.name).join(", ") + ".")),
        el("div", {}, el("h3", {}, "What could be wrong"), el("p", {}, RISK[t]), el("h3", {}, "How you'd know"), el("p", {}, howToKnow(t)))),
      el("div", { class: "still" }, el("h3", {}, "Fix these anyway"), el("p", {}, `${CUT_OFF.map((a) => a.name).join(", ")}. A phone cuts off the text.`))),
    el("h2", {}, "Who did what"),
    el("ul", { class: "mine" }, ...credits(s).map(([who, did]) => el("li", {}, el("b", {}, who), ` ${did}.`))),
    el("div", { class: "row again" }, el("button", { type: "button", id: "save", class: "small", onclick: save }, "Save the plan"), el("button", { type: "button", id: "again", class: "link", onclick: () => flow.go(3) }, "Pick something else")),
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
    { id: "start", label: "The ask", draw: drawAsk, next: () => (s.start ? { label: "Read the first one" } : "Pick one to start.") },
    { id: "read", label: "Read it", draw: drawRead, next: () => (s.fixed ? { label: "Put it together" } : "Press the line that's wrong.") },
    { id: "compare", label: "Compare", draw: drawTogether, next: () => (s.trait ? { label: "Pick a change" } : "Pick one to compare.") },
    { id: "first", label: "Pick one", draw: drawPick, next: () => (!s.pick ? "Pick one to do first." : reason(s) ? { label: "See your plan" } : "Say why.") },
    { id: "plan", label: "The plan", draw: drawPlan, done: () => true, next: () => "That's the plan." },
  ],
});
flow.start();
