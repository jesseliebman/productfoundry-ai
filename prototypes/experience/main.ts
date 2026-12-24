import "./style.css";
import { exportMarkdown } from "../../src/core/export";
import { decisions } from "../../src/core/record";
import { activeRequirements, aiRecommendation, followedAi, isFilled, KEY, MIN_OVERRIDE_RATIONALE, optionOf, reliedOn, requirements, review, setDecisionRationale, setVerified } from "../../src/core/flow";
import type { State } from "../../src/core/types";
import { el } from "../../src/ui/dom";
import { createFlow, PORTFOLIO, title, type Kid } from "./flow";
import { buildPhone } from "./phone";
import { scenario } from "./scenario";
import { BASELINE, decided, judge, judged, pickedFix, pickedProblem, SHORT, statement, TESTED_CLAIM, verdict, withFraming, withOption, withProblem } from "./story";

/** The whole example, with everything in it marked as filled in until the visitor presses something. */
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
  const choice = (kind: "evidence" | "assumption", t: string) => el("button", { type: "button", id: `j-${kind}`, class: "choice", "aria-pressed": String(judged(s) && counted === (kind === "evidence")), onclick: () => { for (const k in versions) versions[k] = judge(versions[k]!, kind); change(judge(s, kind), kind === "evidence" ? "Counted as a fact." : "Marked as a guess."); show(".told"); } }, t);
  return [
    ...title("People quit before they finish setup. Your boss wants to know why."),
    el("p", { class: "sub" }, `You work at ${scenario.product}, a tool that helps small shops sell online.`),
    el("div", { class: "claim" }, el("p", {}, "Everybody in the meeting already knows why:"), el("q", {}, claim.text), el("p", {}, "It came up in three meetings, so the AI marked it as a fact. Nobody has measured it."),
      el("div", { class: "choices", role: "group", "aria-label": "Is it a fact or a guess?" }, choice("assumption", "That's a guess"), choice("evidence", "Good enough, call it a fact")),
      judged(s) && el("p", { class: "told" }, counted ? "Okay, it's in as a fact. Keep an eye on it, because it'll come back up when you pitch this." : "Right. The AI heard it three times and took that for proof, and it needed a person to catch it.")),
  ];
};

/* ---------- 2. the problem ---------- */
/** One thing somebody saw for each problem. The proposal lists all of them. */
const drawProblem = (): Kid[] => [
  ...title("Which problem would you fix first?", "Somebody watched and counted, and found three."),
  el("div", { class: "cards", role: "group", "aria-label": "Problems to choose from" }, ...scenario.framings.map((f) => {
    const on = pickedProblem(s) && s.problem.framingId === f.id;
    return el("article", { class: `card${on ? " on" : ""}` }, el("h2", {}, SHORT[f.id]!), el("p", {}, statement(BASELINE[f.id]!).text),
      el("button", { type: "button", id: `f-${f.id}`, class: "choice", "aria-pressed": String(on), "aria-label": `${on ? "You picked" : "Fix this one"}: ${SHORT[f.id]}`, onclick: () => { if (on) return; forget(); change(withProblem(s, f.id), `You picked: ${SHORT[f.id]}.`); } }, on ? "You picked this" : "Fix this one"));
  })),
];

/* ---------- 3. the fix, and the reason when you go against the AI ---------- */
const needsReason = () => pickedFix(s) && followedAi(s) === false;
const drawReason = (): HTMLElement => {
  const why = el("textarea", { id: "why", rows: 3, value: s.decision.rationale, oninput: () => { s = setDecisionRationale(s, why.value, "typed"); flow.refresh(); } });
  return el("div", { class: "why" }, el("label", { for: "why" }, "You went against the AI. Why?"), why);
};
const drawFix = (): Kid[] => {
  const f = s.problem.framingId!, rec = aiRecommendation(f)!;
  const word = { strong: "Goes right at your problem", partial: "Helps your problem a little", weak: "Mostly misses your problem" };
  return [
    ...title("Which fix would you build?", "The AI likes one of these. You don't have to."),
    el("div", { class: "cards", role: "group", "aria-label": "Fixes to choose from" }, ...scenario.options.map((o) => {
      const on = pickedFix(s) && s.decision.optionId === o.id;
      return el("article", { class: `card${on ? " on" : ""}` }, el("h2", {}, o.name), el("p", {}, o.summary),
        el("p", { class: "fit" }, `${word[o.fit[f]!]}. ${SIZE[o.effort]} build.`),
        o.id === rec.optionId ? ai("The AI would pick this") : null,
        el("button", { type: "button", id: `o-${o.id}`, class: "choice", "aria-pressed": String(on), "aria-label": `${on ? "You picked" : "Build this"}: ${o.name}`, onclick: () => { if (on) return; change(withOption(s, o.id), `You picked: ${o.name}.`); show(needsReason() ? ".why" : ".card.on .choice"); } }, on ? "You picked this" : "Build this"),
        on && needsReason() && drawReason());
    })),
  ];
};

/* ---------- 4. the proposal, and what you can do to it ---------- */
/** The extra parts are closed until somebody wants one. A redraw leaves each one the way it is on the page. */
const more = (id: string, label: string, ...kids: Kid[]): HTMLElement =>
  el("details", { id, class: "more", open: !!document.querySelector<HTMLDetailsElement>(`#${id}`)?.open }, el("summary", { id: `${id}-s` }, label), ...kids);
let phoneKey = "", phoneEl: HTMLElement;
/** The phone keeps what you did in it until the list of things it can do changes. */
function phone(): HTMLElement {
  const keys = activeRequirements(s).map((r) => r.feature), k = keys.join();
  if (k !== phoneKey || !phoneEl) { phoneKey = k; phoneEl = buildPhone(keys); }
  return phoneEl;
}
const worked = (r: ReturnType<typeof requirements>[number]) => r.criteria.every((c) => s.verified[c.id]);
const drawTry = (): HTMLElement => el("div", { class: "trying" }, phone(), el("ul", { class: "reqs" }, ...requirements(s).map((r) => {
  const out = r.review?.status === "rejected", last = !out && activeRequirements(s).length === 1;
  return el("li", { class: out ? "out" : "" }, el("h3", {}, r.title), el("p", { class: "aside" }, out ? "Left out by you." : isFilled(s, KEY.requirement(r.id)) ? "Kept by default." : "Kept by you."),
    el("div", { class: "row" }, !out && el("label", { class: "tick" }, el("input", { type: "checkbox", id: `v-${r.id}`, checked: worked(r), onchange: (e) => { const on = (e.target as HTMLInputElement).checked; change(r.criteria.reduce((a, c) => setVerified(a, c.id, on), s), on ? `${r.title} works.` : "Unticked."); } }), "It works"),
      last ? el("p", { class: "aside" }, "Keep at least one.") : el("button", { type: "button", id: `k-${r.id}`, class: "small", "aria-label": `${out ? "Put it back" : "Leave it out"}: ${r.title}`, onclick: () => change(review(s, r.id, out ? { status: "accepted" } : { status: "rejected", reason: "Left out of the first release" }), out ? `${r.title} is back.` : `${r.title} is left out.`) }, out ? "Put it back" : "Leave it out")),
    !out && el("details", {}, el("summary", {}, "Why is this here?"), el("ul", { class: "quotes" }, ...r.evidence.map((e) => seen(e.id)))));
})));

/** Swap the problem here and the whole proposal follows. Each version keeps what the visitor did to it. */
function swap(id: string) {
  const was = s.problem.framingId!;
  if (id === was) return;
  mine ||= was;
  versions[was] = s;
  change(versions[id] ?? withProblem(s, id), `The proposal now says: build the ${optionOf(versions[id] ?? withProblem(s, id))!.name.toLowerCase()}.`);
  show(".change");
}
const drawChange = (): HTMLElement => {
  const now = s.problem.framingId!, first = mine && mine !== now ? versions[mine]! : null;
  const row = (label: string, of: (x: State) => string[]) => el("tr", {}, el("th", { scope: "row" }, label), ...[first!, s].map((x) => el("td", { class: x === s ? "" : "was" }, ...of(x).map((v) => el("div", {}, v)))));
  return el("div", { class: "change" },
    el("div", { class: "choices", role: "group", "aria-label": "Swap the problem" }, ...scenario.framings.map((f) => el("button", { type: "button", id: `swap-${f.id}`, class: "choice", "aria-pressed": String(f.id === now), onclick: () => swap(f.id) }, SHORT[f.id]!))),
    first && el("table", {}, el("caption", { class: "sr" }, "What changed in the proposal"),
      el("thead", {}, el("tr", {}, el("td", {}), el("th", { scope: "col" }, "Your first pick"), el("th", { scope: "col" }, "Now"))),
      el("tbody", {}, row("Build", (x) => [optionOf(x)!.name]), row("It has to", (x) => activeRequirements(x).map((r) => r.title)), row("The work", (x) => [SIZE[optionOf(x)!.effort]]), row("Number to move", (x) => [statement(BASELINE[x.problem.framingId!]!).text]))));
};
/** Only a reason the visitor gave is shown as a reason. */
const whyThisFix = (): Kid[] =>
  !pickedFix(s) ? [el("p", {}, "You haven't picked this fix. It's the one the AI would pick for this problem."), el("button", { type: "button", id: "pick", class: "small", onclick: () => flow.go(2) }, "Pick a fix yourself")]
    : isFilled(s, KEY.reason) ? [el("p", {}, "You agreed with the AI, and nobody asked you why.")]
      : [el("p", {}, s.decision.rationale)];
const drawProposal = (): Kid[] => {
  const v = verdict(s), o = optionOf(s)!, base = statement(BASELINE[s.problem.framingId!]!), kept = activeRequirements(s), md = exportMarkdown(s);
  const untried = kept.filter((r) => !worked(r)).length, unproven = reliedOn(s).length;
  const plain: Record<string, string> = {
    PF002: "You called \"setup takes too long\" a fact, and nobody ever measured it.",
    PF006: "This fix mostly misses the problem you picked.",
    PF007: `${unproven === 1 ? "One thing" : `${unproven} things`} you're counting on ${unproven === 1 ? "hasn't" : "haven't"} been proven yet.`,
    PF012: "Nobody has decided what to do about the risks.",
    PF011: `You haven't tried ${untried} of the ${kept.length} things it has to do.`,
  };
  return [
    ...title("Here's what you'd bring to your boss."),
    el("article", { class: "proposal", id: "proposal", "aria-label": "The proposal" },
      el("header", {}, el("h2", {}, `Build the ${o.name.toLowerCase()}.`), el("p", {}, o.summary)),
      el("div", { class: "cols" },
        el("section", {}, el("h3", {}, "The problem"), el("p", {}, s.problem.statement)),
        el("section", {}, el("h3", {}, "Why this fix"), ...whyThisFix()),
        el("section", {}, el("h3", {}, "The number to move"), el("p", {}, `${base.text} Nobody has set a target yet.`))),
      v.open.length > 0 && el("div", { class: "still" }, el("h3", {}, "What your boss will ask about"), el("ul", {}, ...v.open.map((c) => el("li", {}, plain[c.code] ?? c.message))))),
    more("more-try", "Try it on a phone first", drawTry()),
    more("more-swap", "What if you'd picked a different problem?", drawChange()),
    more("more-facts", "The evidence, the cost and the risks",
      el("div", { class: "cols" },
        el("section", {}, el("h3", {}, "What somebody saw"), el("ul", { class: "quotes" }, ...s.problem.cited.map(seen))),
        el("section", {}, el("h3", {}, "What it costs"), el("p", {}, `${SIZE[o.effort]} build. ${o.costs.join(". ")}.`), el("h3", {}, "What still has to be proven"), el("p", { class: "aside" }, "The demo put these down to be tested. Nobody has tested them."), el("ul", { class: "plain" }, ...reliedOn(s).map((id) => el("li", {}, statement(id).text)))),
        el("section", {}, el("h3", {}, "What could go wrong"), el("ul", { class: "plain" }, ...o.risks.map((r) => el("li", {}, r.text, el("small", {}, `Still open. The AI suggests: ${r.mitigation}`)))))),
      el("h3", {}, "What you decided"), el("ul", { class: "plain mine" }, ...decisions(s, scenario).map((x) => el("li", {}, x))),
      el("p", { class: "aside" }, "The demo or the simulated AI filled in everything else. The full record says which, line by line."),
      md && el("div", { class: "row" }, el("button", { type: "button", id: "save", class: "small", onclick: () => { const a = el("a", { href: URL.createObjectURL(new Blob([md], { type: "text/markdown" })), download: "shelfmate-decision-record.md" }); a.click(); URL.revokeObjectURL(a.href); saved.textContent = "Saved to your downloads."; } }, "Save the full record"), saved)),
  ];
};
const saved = el("p", { role: "status" });

/* ---------- the path ---------- */
const flow = createFlow(document.getElementById("app")!, {
  product: "ProductFoundry",
  note: `${scenario.product} is made up. The AI is simulated.`,
  built: `${PORTFOLIO}case-studies/productfoundry-ai/`,
  allowed: () => (!judged(s) ? 0 : !pickedProblem(s) ? 1 : !pickedFix(s) || !decided(s) ? 2 : 3),
  steps: [
    { id: "ask", label: "The ask", draw: drawAsk, next: () => (judged(s) ? { label: "See the real problems" } : "Fact or guess? You decide.") },
    { id: "problem", label: "The problem", draw: drawProblem, next: () => (pickedProblem(s) ? { label: "See three ways to fix it" } : "Pick one to fix.") },
    { id: "fix", label: "The fix", draw: drawFix, next: () => { const left = MIN_OVERRIDE_RATIONALE - s.decision.rationale.trim().length; return !pickedFix(s) ? "Pick one to build." : decided(s) ? { label: "See your proposal" } : left > 0 ? `Say why (${left} more letters).` : "Say why."; } },
    { id: "proposal", label: "The proposal", draw: drawProposal, next: () => ({ again: () => flow.go(1) }) },
  ],
});
flow.start();
