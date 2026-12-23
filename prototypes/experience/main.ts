import "./style.css";
import { exportMarkdown } from "../../src/core/export";
import { activeCriteria, activeRequirements, aiRecommendation, followedAi, MIN_OVERRIDE_RATIONALE, optionOf, reliedOn, requirements, review, setDecisionRationale, setVerified } from "../../src/core/flow";
import type { State } from "../../src/core/types";
import { el } from "../../src/ui/dom";
import { createFlow, PORTFOLIO, title, type Kid } from "./flow";
import { createIntro } from "./intro";
import { buildPhone } from "./phone";
import { scenario } from "./scenario";
import { BASELINE, decided, judge, SHORT, specified, statement, TESTED_CLAIM, verdict, withFraming, withOption } from "./story";

/** What the visitor has decided so far. Nothing is chosen for them. */
const done = { judged: false, problem: false, option: false };
let s: State = withFraming("F1");
/** Trying another problem from the proposal: the one the visitor picked first, and every version as they left it. */
let mine = "", versions: Record<string, State> = {};
const forget = () => { mine = ""; versions = {}; };

const show = (selector: string) => document.querySelector(selector)?.scrollIntoView({ block: "nearest", behavior: "instant" });
const ai = (t: string) => el("span", { class: "tag ai" }, t);
const seen = (id: string) => { const x = statement(id); return el("li", {}, x.text, el("small", {}, x.source)); };
function change(next: State, message: string) { s = next; flow.redraw(); flow.say(message); }

const SIZE = { low: "Small", medium: "Medium", high: "Big" };

/* ---------- 1. the ask ---------- */
const drawAsk = (): Kid[] => {
  const counted = s.classifications[TESTED_CLAIM] === "evidence", claim = statement(TESTED_CLAIM);
  const choice = (kind: "evidence" | "assumption", t: string) => el("button", { type: "button", id: `j-${kind}`, class: "choice", "aria-pressed": String(done.judged && counted === (kind === "evidence")), onclick: () => { done.judged = true; for (const k in versions) versions[k] = judge(versions[k]!, kind); change(judge(s, kind), kind === "evidence" ? "Counted as a fact." : "Marked as a guess."); show(".told"); } }, t);
  return [
    ...title("People quit before they finish setup. Your boss wants to know why."),
    el("p", { class: "sub" }, `You work at ${scenario.product}, a made-up tool that helps small shops sell online.`),
    el("div", { class: "claim" }, el("p", {}, "Everybody in the meeting already knows why:"), el("q", {}, claim.text), el("p", {}, "It's come up in three meetings, and the AI marked it as a fact. Nobody has measured it."),
      el("div", { class: "choices", role: "group", "aria-label": "Is it a fact or a guess?" }, choice("assumption", "That's a guess"), choice("evidence", "Good enough, call it a fact")),
      done.judged && el("p", { class: "told" }, counted ? "Okay, it's in as a fact. Keep an eye on it, because it'll come back up when you go to pitch this." : "Right. The AI heard it three times and took that for proof, and it needed a person to catch it.")),
  ];
};

/* ---------- 2. the problem ---------- */
const drawProblem = (): Kid[] => [
  ...title("Which problem is making people quit?", "Somebody watched and counted, and found three different problems. You only have time to fix one."),
  el("div", { class: "cards", role: "group", "aria-label": "Problems to choose from" }, ...scenario.framings.map((f) => {
    const on = done.problem && s.problem.framingId === f.id;
    return el("article", { class: `card${on ? " on" : ""}` }, el("h2", {}, SHORT[f.id]!),
      el("button", { type: "button", id: `f-${f.id}`, class: "choice", "aria-pressed": String(on), "aria-label": `${on ? "You picked" : "Fix this one"}: ${SHORT[f.id]}`, onclick: () => { if (on) return; forget(); done.problem = true; done.option = false; change(withFraming(f.id, s.classifications[TESTED_CLAIM] === "evidence"), `You picked: ${SHORT[f.id]}.`); } }, on ? "You picked this" : "Fix this one"),
      el("ul", { class: "quotes" }, ...f.supports.map(seen)));
  })),
];

/* ---------- 3. the fix ---------- */
const drawFix = (): Kid[] => {
  const f = s.problem.framingId!, rec = aiRecommendation(f)!;
  const word = { strong: "Goes right at it", partial: "Helps a little", weak: "Mostly misses it" };
  return [
    ...title("Which fix would you build?", `You're fixing this: "${SHORT[f]!.toLowerCase()}". The AI drew up three ways to do it, and you can pick any of them, including the ones it didn't recommend.`),
    el("div", { class: "cards", role: "group", "aria-label": "Fixes to choose from" }, ...scenario.options.map((o) => {
      const on = done.option && s.decision.optionId === o.id;
      return el("article", { class: `card${on ? " on" : ""}` }, el("h2", {}, o.name), el("p", {}, o.summary),
        el("button", { type: "button", id: `o-${o.id}`, class: "choice", "aria-pressed": String(on), "aria-label": `${on ? "You picked" : "Build this"}: ${o.name}`, onclick: () => { if (on) return; done.option = true; change(withOption(s, o.id), `You picked: ${o.name}.`); } }, on ? "You picked this" : "Build this"),
        o.id === rec.optionId ? ai("The AI would pick this") : null,
        el("dl", {}, el("dt", {}, "Your problem"), el("dd", {}, word[o.fit[f]!]), el("dt", {}, "The work"), el("dd", {}, SIZE[o.effort]), el("dt", {}, "The catch"), el("dd", {}, `${o.costs[0]}.`)));
    })),
  ];
};

/* ---------- 4. the reason ---------- */
const drawWhy = (): Kid[] => {
  const o = optionOf(s)!, over = followedAi(s) === false;
  const why = el("textarea", { id: "why", rows: 4, value: s.decision.rationale, oninput: () => { s = setDecisionRationale(s, why.value); flow.refresh(); } });
  return [
    ...title(over ? "You went against the AI. Why?" : "Somebody's going to ask you why."),
    el("p", { class: "sub" }, over ? "That's allowed, and you may well be right. But the work stops here until you write down a reason, so whoever reads this later knows it was on purpose." : "Here's a reason to start from. Change it if you'd say it differently, because it goes in the proposal under your name."),
    el("div", { class: "why" }, el("label", { for: "why" }, `We're building the ${o.name.toLowerCase()} because...`), why),
  ];
};

/* ---------- 5. try it ---------- */
let phoneKey = "", phoneEl: HTMLElement;
/** The phone keeps what you did in it until the list of things it can do changes. */
function phone(): HTMLElement {
  const keys = activeRequirements(s).map((r) => r.feature), k = keys.join();
  if (k !== phoneKey || !phoneEl) { phoneKey = k; phoneEl = buildPhone(keys); }
  return phoneEl;
}
const worked = (r: ReturnType<typeof requirements>[number]) => r.criteria.every((c) => s.verified[c.id]);
const drawTry = (): Kid[] => [
  ...title(`Try the ${optionOf(s)!.name.toLowerCase()} before anybody pays for it.`, "Press the buttons on the phone. Tick off what works, and leave out anything you don't think it needs."),
  el("div", { class: "trying" }, phone(), el("ul", { class: "reqs" }, ...requirements(s).map((r) => {
    const out = r.review?.status === "rejected";
    return el("li", { class: out ? "out" : "" }, el("h2", {}, r.title), el("p", {}, out ? "Left out, so it's gone from the phone and from the proposal." : r.text),
      el("div", { class: "row" }, !out && el("label", { class: "tick" }, el("input", { type: "checkbox", id: `v-${r.id}`, checked: worked(r), onchange: (e) => { const on = (e.target as HTMLInputElement).checked; change(r.criteria.reduce((a, c) => setVerified(a, c.id, on), s), on ? `${r.title} works.` : "Unticked."); } }), "It works"),
        el("button", { type: "button", id: `k-${r.id}`, class: "small", "aria-label": `${out ? "Put it back" : "Leave it out"}: ${r.title}`, onclick: () => change(review(s, r.id, out ? { status: "accepted" } : { status: "rejected", reason: "Left out of the first release" }), out ? `${r.title} is back.` : `${r.title} is left out.`) }, out ? "Put it back" : "Leave it out")),
      !out && el("details", {}, el("summary", {}, "Why is this here?"), el("ul", { class: "quotes" }, ...r.evidence.map((e) => seen(e.id)))));
  }))),
];

/* ---------- 6. the proposal ---------- */
/** Swap the problem here and the whole proposal follows. Each version keeps what the visitor did to it. */
function swap(id: string) {
  const was = s.problem.framingId!;
  if (id === was) return;
  mine ||= was;
  versions[was] = s;
  change(versions[id] ?? withFraming(id, s.classifications[TESTED_CLAIM] === "evidence"), `The proposal now says: build the ${optionOf(versions[id] ?? withFraming(id))!.name.toLowerCase()}.`);
  show(".change");
}
const drawChange = (): HTMLElement => {
  const now = s.problem.framingId!, first = mine && mine !== now ? versions[mine]! : null;
  const row = (label: string, of: (x: State) => string[]) => el("tr", {}, el("th", { scope: "row" }, label), ...[first!, s].map((x) => el("td", { class: x === s ? "" : "was" }, ...of(x).map((v) => el("div", {}, v)))));
  return el("section", { class: "change", "aria-labelledby": "change-h" },
    el("h2", { id: "change-h" }, "What if you'd picked a different problem?"),
    el("div", { class: "choices", role: "group", "aria-label": "Swap the problem" }, ...scenario.framings.map((f) => el("button", { type: "button", id: `swap-${f.id}`, class: "choice", "aria-pressed": String(f.id === now), onclick: () => swap(f.id) }, SHORT[f.id]!))),
    !first ? el("p", {}, "Press one. The fix, the phone, the cost and the number to move all change with it.") : null,
    first && el("table", {}, el("caption", { class: "sr" }, "What changed in the proposal"),
      el("thead", {}, el("tr", {}, el("td", {}), el("th", { scope: "col" }, "Your first pick"), el("th", { scope: "col" }, "Now"))),
      el("tbody", {}, row("Build", (x) => [optionOf(x)!.name]), row("It has to", (x) => activeRequirements(x).map((r) => r.title)), row("The work", (x) => [SIZE[optionOf(x)!.effort]]), row("Number to move", (x) => [statement(BASELINE[x.problem.framingId!]!).text]))),
    first && el("div", { class: "row" }, el("button", { type: "button", id: "swap-try", class: "small", onclick: () => flow.go(4) }, "Try this one on the phone"), el("p", { class: "aside" }, "It starts with the AI's pick and a sample reason. Change either one with Back.")));
};
const drawProposal = (): Kid[] => {
  const v = verdict(s), o = optionOf(s)!, base = statement(BASELINE[s.problem.framingId!]!), kept = activeRequirements(s), md = exportMarkdown(s);
  const untried = kept.filter((r) => !worked(r)).length, unproven = reliedOn(s).length;
  const plain: Record<string, string> = {
    PF002: "You called \"setup takes too long\" a fact, and nobody ever measured it.",
    PF006: "This fix mostly misses the problem you picked.",
    PF007: `${unproven === 1 ? "One thing" : `${unproven} things`} you're counting on ${unproven === 1 ? "hasn't" : "haven't"} been proven yet.`,
    PF011: `You haven't ticked off ${untried} of the ${kept.length} things it has to do.`,
  };
  return [
    ...title("Here's what you'd bring to your boss.", "Your problem, your fix and your reason, on one page."),
    drawChange(),
    el("article", { class: "proposal", id: "proposal", "aria-label": "The proposal" },
      el("header", {}, el("p", {}, `Proposal for ${scenario.product}`), el("h2", {}, `Build the ${o.name.toLowerCase()}.`), el("p", {}, o.summary)),
      el("div", { class: "cols" },
        el("section", {}, el("h3", {}, "The problem"), el("p", {}, s.problem.statement), el("ul", { class: "quotes" }, ...s.problem.cited.map(seen))),
        el("section", {}, el("h3", {}, "Why this"), el("p", {}, s.decision.rationale), el("h3", {}, "What it does first"), el("ul", { class: "plain" }, ...kept.map((r) => el("li", {}, r.title))), el("h3", {}, "What it costs"), el("p", {}, `${SIZE[o.effort]} build. ${o.costs.join(". ")}.`)),
        el("section", {}, el("h3", {}, "The number to move"), el("p", {}, `${base.text} Nobody has set a target yet, and somebody should before this gets paid for.`), el("h3", {}, "What still has to be proven"), el("ul", { class: "plain" }, ...reliedOn(s).map((id) => el("li", {}, statement(id).text))), el("h3", {}, "What could go wrong"), el("ul", { class: "plain" }, ...o.risks.map((r) => el("li", {}, `${r.text} ${r.mitigation}`)))))),
    v.open.length > 0 && el("section", { class: "still" }, el("h2", {}, "Before you pitch it, somebody will ask about this"), el("ul", {}, ...v.open.map((c) => el("li", {}, plain[c.code] ?? c.message)))),
    el("div", { class: "row acts" }, el("button", { type: "button", id: "print", class: "small", onclick: () => window.print() }, "Print it"),
      md && el("button", { type: "button", id: "save", class: "small", onclick: () => { const a = el("a", { href: URL.createObjectURL(new Blob([md], { type: "text/markdown" })), download: "shelfmate-decision-record.md" }); a.click(); URL.revokeObjectURL(a.href); saved.textContent = "Saved to your downloads."; } }, "Save the full record"), saved),
    el("p", { class: "so" }, el("b", {}, "So what? "), "Most of these get built because somebody important said the same thing three times. Here you can see what was a guess, who decided, and why, before any money gets spent. ", el("a", { href: `${PORTFOLIO}case-studies/productfoundry-ai/` }, "See how ProductFoundry was built")),
  ];
};
const saved = el("p", { role: "status" });

const startOver = () => { Object.assign(done, { judged: false, problem: false, option: false }); s = withFraming("F1"); forget(); saved.textContent = ""; phoneKey = ""; };
/** The worked example the tour points at. */
const example = (step: number) => { Object.assign(done, { judged: true, problem: step > 1, option: step > 1 }); forget(); s = step > 1 ? withOption(withFraming("F1"), "O1") : withFraming("F1"); flow.peek(step); };
const intro = createIntro({
  stops: [
    { at: ".claim q", title: "The problem", text: "Everybody's sure why people quit. Nobody checked. Pay for a fix now and it might fix the wrong thing.", before: () => { startOver(); flow.peek(0); } },
    { at: "#f-F1", title: "What you can change", text: "You decide what's a fact, which problem gets fixed, and how. Press the one you'd fix first.", before: () => example(1) },
    { at: ".proposal > header", title: "What changes when you do", text: "The proposal. Pick a different problem or a different fix, and you get a different plan, cost and list of risks.", before: () => example(5) },
  ],
  save: () => { const was = { ...done }, state = s, note = saved.textContent, first = mine, others = { ...versions }, step = flow.save(); return () => { Object.assign(done, was); s = state; mine = first; versions = others; saved.textContent = note; step(); }; },
});

/* ---------- the path ---------- */
const flow = createFlow(document.getElementById("app")!, {
  product: "ProductFoundry",
  note: `${scenario.product} is made up, and the AI is simulated.`,
  extra: intro.replay,
  allowed: () => (!done.judged ? 0 : !done.problem ? 1 : !done.option ? 2 : !decided(s) ? 3 : !specified(s) ? 4 : 5),
  steps: [
    { id: "ask", label: "The ask", why: "Believe the wrong reason and you'll pay for the wrong fix.", draw: drawAsk, next: () => (done.judged ? { label: "Compare the evidence" } : "Fact or guess? You decide.") },
    { id: "problem", label: "The problem", why: "Each problem needs a different fix, so pick the problem first.", draw: drawProblem, next: () => (done.problem ? { label: "See three ways to fix it" } : "Pick one to fix.") },
    { id: "fix", label: "The fix", why: "The best-looking fix isn't always the one that fits the problem.", draw: drawFix, next: () => (done.option ? { label: "Write down your reason" } : "Pick one to build.") },
    { id: "why", label: "The reason", why: "The reason goes in the proposal, next to your choice.", draw: drawWhy, next: () => { const left = MIN_OVERRIDE_RATIONALE - s.decision.rationale.trim().length; return decided(s) ? { label: "Try it on a phone" } : followedAi(s) === false && left > 0 ? `Write your reason (${left} more letters).` : "Write your reason."; } },
    { id: "try", label: "Try it", why: "It costs a lot less to change your mind now.", draw: drawTry, next: () => (specified(s) ? { label: "See the resulting proposal" } : "Keep at least one.") },
    { id: "proposal", label: "The proposal", why: "Every choice you made is in here, and so is what you still don't know.", draw: drawProposal, next: () => ({ label: "Start over", go: () => { startOver(); flow.restart(); } }) },
  ],
});
flow.start();
