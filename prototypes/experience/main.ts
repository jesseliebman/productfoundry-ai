import "./style.css";
import { exportMarkdown } from "../../src/core/export";
import { activeRequirements, againstNow, aiRecommendation, banner, claim, fromLink, KEY, leftOut, optionOf, reach, reliedOn, requirements, setDecisionRationale, sourceOf, standing } from "../../src/core/flow";
import { decisions, NO_COUNT, testRule } from "../../src/core/record";
import type { State, TestRule } from "../../src/core/types";
import { el } from "../../src/ui/dom";
import { createFlow, onward, PORTFOLIO, title, type Kid } from "./flow";
import { buildPart, HOW_TO_TRY } from "./phone";
import { scenario } from "./scenario";
import { addWords, BASELINE, cameWithLink, decided, FACT, factsFor, headline, HUNCH, isTest, judge, judged, leaveOut, lettersLeft, markTried, pickedFix, pickedProblem, pickLabel, OUTCOME, pointTo, putBack, rating, reasonGap, oldReason, sayItWorks, SEEN, SHORT, size, statement, TESTED_CLAIM, verdict, withFraming, withOption, withProblem, works } from "./story";

/** The whole example, with everything in it marked as filled in until the visitor presses something. */
let s: State = withFraming("F1");
/** Every problem and fix the visitor has been to, as they left it. Going back to one brings back what they did and wrote. */
const kept: Record<string, State> = {}, lastFix: Record<string, string> = {}, ownWords: Record<string, string> = {};
/** `mine`: the problem picked first, when another is being tried on the proposal. `before`: the last fix that had a reason. */
let mine = "", before: State | null = null, askAgain = "";
const at = (x: State) => `${x.problem.framingId}/${x.decision.optionId}`;
const visited = (framingId: string) => { const x = kept[`${framingId}/${lastFix[framingId]}`]; return x && pickedProblem(x) ? x : undefined; };
function keep(next: State) {
  if (pickedFix(s) && decided(s) && at(next) !== at(s)) before = s;
  s = next;
  kept[at(s)] = s;
  lastFix[s.problem.framingId!] = s.decision.optionId!;
}

const show = (selector: string) => document.querySelector(selector)?.scrollIntoView({ block: "nearest", behavior: "instant" });
const ai = (t: string) => el("span", { class: "tag ai" }, t);
/** A count at the start of what somebody saw is set large, because it is the evidence. */
const seen = (id: string) => { const x = statement(id), n = /^\d+%?/.exec(x.text)?.[0] ?? ""; return el("li", {}, n && el("b", {}, n), x.text.slice(n.length), el("small", {}, x.source)); };
function change(next: State, message: string) { keep(next); flow.redraw(); flow.say(message); }
/** A choice that came with a link isn't called the visitor's until they say it is. */
const pickedText = (key: string) => (sourceOf(s, key) === "unreviewed" ? "Picked in this link" : "You picked this");

const linkNote = (): Kid[] => (cameWithLink(s) ? [el("div", { class: "note" }, el("p", {}, "These picks came with the link. They aren't yours yet."), el("button", { type: "button", id: "claim", class: "small", onclick: () => change(claim(s), "These choices are yours now.") }, "Make them mine"))] : []);
/** Why a later step is closed again, and what happened to anything the visitor wrote. */
const reopened = () => (before && !pickedFix(s) ? `New problem, so pick a new fix. Your reason for the ${optionOf(before)!.name.toLowerCase()} is saved.` : "");

/** What a choice did for the case being made. Good and bad never look or read alike. */
const told = (kind: "good" | "so-so" | "bad", said: string, ...more: Kid[]) => el("div", { class: `told ${kind}` }, el("p", { class: "verdict" }, said), ...more.map((x) => (typeof x === "string" ? el("p", {}, x) : x)));

/* ---------- 1. the ask ---------- */
const drawAsk = (): Kid[] => {
  const counted = s.classifications[TESTED_CLAIM] === "evidence", said = statement(TESTED_CLAIM);
  const choice = (kind: "evidence" | "assumption", t: string) => el("button", { type: "button", id: `j-${kind}`, class: `choice${kind === "evidence" ? " wrong" : ""}`, "aria-pressed": String(judged(s) && counted === (kind === "evidence")), onclick: () => { for (const k in kept) kept[k] = judge(kept[k]!, kind); change(judge(s, kind), kind === "evidence" ? "Not a fact yet. Nobody counted." : "Right, it's a guess."); show(".told"); } }, t);
  return [
    ...title("Why do people quit setup?"),
    el("p", { class: "sub" }, "Your boss wants to know."), el("p", { class: "aside" }, `${scenario.product} helps small shops sell online.`),
    el("div", { class: "claim" }, el("p", {}, "Everybody in the meetings says:"), el("q", {}, said.text.split(",")[0]!), el("p", {}, "The AI marked it as a fact."), el("p", {}, "Nobody has measured it."),
      el("p", { class: "do" }, "So which is it?"),
      el("div", { class: "choices", role: "group", "aria-label": "Is it a fact or a guess?" }, choice("assumption", "That's a guess"), choice("evidence", "Call it a fact")),
      judged(s) && (counted ? told("bad", "Not a fact yet.", "Nobody counted. Your boss will ask.") : told("good", "Right, it's a guess.", "Saying it a lot isn't proof."))),
  ];
};

/* ---------- 2. the problem ---------- */
function pickProblem(id: string) {
  mine = "";
  const back = visited(id);
  keep(back ?? withProblem(s, id));
  change(s, `You picked: ${SHORT[id]}. ${pickedFix(s) ? "Your fix and your reason are back." : reopened()}`);
  show(".card.on .lock");
}
/** One thing somebody saw for each problem. The proposal lists all of them. */
const drawProblem = (): Kid[] => [
  ...title("Which would you fix first?", "All three are real. Pick one."),
  el("p", { class: "aside" }, "A bigger number isn't a bigger problem."),
  el("div", { class: "cards", role: "group", "aria-label": "Problems to choose from" }, ...scenario.framings.map((f) => {
    const on = pickedProblem(s) && s.problem.framingId === f.id, text = on ? pickedText(KEY.problem) : "Fix this one";
    return el("article", { class: `card${on ? " on" : ""}` }, el("h2", {}, SHORT[f.id]!), el("p", { class: "seen" }, el("b", {}, SEEN[f.id]!.split(" ")[0]!), SEEN[f.id]!.slice(SEEN[f.id]!.indexOf(" "))), el("p", { class: "but" }, `But ${FACT[f.against!.id]}`),
      el("button", { type: "button", id: `f-${f.id}`, class: "choice", "aria-pressed": String(on), "aria-label": `${text}: ${SHORT[f.id]}`, onclick: () => { if (!on) pickProblem(f.id); } }, text),
      on && reopened() && el("p", { class: "lock" }, reopened()));
  })),
];

/** What each result will mean. It's on the card before anybody picks the test, so the rule can't follow the result. */
const drawRule = (t: TestRule, uncounted = false): Kid[] => [
  uncounted && el("p", { class: "lost" }, NO_COUNT),
  el("p", {}, testRule(t).today), el("ul", { class: "results" }, ...testRule(t).results.map((x) => el("li", {}, x))),
  el("p", { class: "aside" }, t.shows), el("p", { class: "aside" }, t.limit), el("p", { class: "aside" }, t.caution)];

/* ---------- 3. the fix, and the reason for it ---------- */
const toGo = () => (lettersLeft(s) ? `${lettersLeft(s)} more letter${lettersLeft(s) === 1 ? "" : "s"} to go.` : "That's long enough.");
let telling: ReturnType<typeof setTimeout> | undefined;
/** Agree with the AI or not, the page asks why. Pressing a fact answers it, and words are extra. Words alone will do, but then the proposal says no fact is behind them. */
const drawReason = (): HTMLElement => {
  const o = optionOf(s)!, fact = s.decision.fact, typing = s.decision.how === "typed", rated = rating(s), linked = sourceOf(s, KEY.reason) === "unreviewed";
  const left = el("p", { id: "left", class: "aside" }, fact ? "Your fact is enough. Words are extra." : toGo());
  const why = el("textarea", { id: "why", rows: 3, value: s.decision.rationale, "aria-describedby": "left", oninput: () => {
    keep(addWords(s, why.value));
    ownWords[at(s)] = why.value;
    askAgain = "";
    flow.refresh();
    if (fact) return;
    left.textContent = toGo();
    // Said once the typing stops, not on every letter.
    clearTimeout(telling);
    telling = setTimeout(() => flow.say(toGo()), 700);
  } });
  const reason = (id: string, text: string, on: boolean, onclick: () => void) => el("button", { type: "button", id, class: "reason", "aria-pressed": String(on), onclick }, text);
  const saved = !!before && lettersLeft(s) > 0 && before.problem.framingId === s.problem.framingId && at(before) !== at(s);
  return el("div", { class: "why" }, told(rated.kind, rated.said, rated.why), el("h3", { id: "why-h" }, linked ? "The reason in this link" : followed() ? "You agreed with the AI. Why?" : "You went against the AI. Why?"),
    el("p", {}, "Which fact is behind it?"),
    saved && el("p", { class: "aside" }, `Your reason for the ${optionOf(before!)!.name.toLowerCase()} is saved.`),
    askAgain && el("p", { class: "lock" }, askAgain),
    el("div", { class: "reasons", role: "group", "aria-labelledby": "why-h" },
      ...factsFor(o, s.problem.framingId!).map((id) => reason(`r-${id}`, FACT[id]!, fact === id, () => { askAgain = ""; change(pointTo(s, id), `Your fact: ${FACT[id]}`); show(".why"); })),
      reason("r-hunch", HUNCH, !fact && !typing && s.decision.rationale === HUNCH, () => { askAgain = ""; change(setDecisionRationale(s, HUNCH, "pressed"), `Your reason: ${HUNCH} ${NO_FACT}`); show(".why"); }),
      reason("r-own", "Add my own words", typing, () => { if (typing) return; change(addWords(s, ownWords[at(s)] ?? ""), "Write your reason in the box."); document.getElementById("why")?.focus({ preventScroll: true }); show(".why"); })),
    typing && el("div", { class: "own" }, el("label", { for: "why" }, "Your own words"), why, left),
    !fact && (typing || lettersLeft(s) === 0) && el("p", { class: "aside", id: "no-fact" }, NO_FACT));
};
const NO_FACT = "Your proposal will say no fact is behind it.";
const followed = () => aiRecommendation(s.problem.framingId)!.optionId === s.decision.optionId;
function pickFix(id: string) {
  const next = kept[`${s.problem.framingId}/${id}`];
  askAgain = "";
  change(next && pickedFix(next) ? next : withOption(next ?? s, id), "");
  const r = rating(s);
  flow.say(`You picked: ${optionOf(s)!.name}. ${r.said} ${r.why} ${decided(s) ? "Your reason is back." : "Now say why."}`);
  show(".why");
}
const drawFix = (): Kid[] => {
  const f = s.problem.framingId!, rec = aiRecommendation(f)!;
  return [
    ...title("How would you fix it?"),
    el("div", { class: "goal" }, el("p", { class: "aside" }, "The problem you picked:"), el("p", {}, `${SHORT[f]}.`)),
    reopened() && el("p", { class: "note" }, reopened()),
    el("div", { class: "cards", role: "group", "aria-label": "Fixes to choose from" }, ...scenario.options.map((o) => {
      const on = pickedFix(s) && s.decision.optionId === o.id, text = on ? pickedText(KEY.option) : pickLabel(o);
      return el("article", { class: `card${on ? " on" : ""}` }, el("h2", {}, o.name), el("p", {}, o.summary),
        el("p", { class: "aside" }, `${size(o)}.`), el("p", {}, `The catch: ${o.costs[0]!.charAt(0).toLowerCase()}${o.costs[0]!.slice(1)}.`),
        o.test && el("div", { class: "rule", id: "rule" }, ...drawRule(o.test)),
        o.id === rec.optionId ? ai("The AI would pick this") : null,
        el("button", { type: "button", id: `o-${o.id}`, class: "choice", "aria-pressed": String(on), "aria-label": `${text}: ${o.name}`, onclick: () => { if (!on) pickFix(o.id); } }, text),
        on && drawReason());
    })),
  ];
};

/* ---------- 4. the proposal, and what you can do to it ---------- */
/** Closed until somebody wants it. A redraw leaves it the way it is on the page. */
const fold = (id: string, cls: string, label: string, ...kids: Kid[]): HTMLElement =>
  el("details", { id, class: cls, open: !!document.querySelector<HTMLDetailsElement>(`#${id}`)?.open }, el("summary", { id: `${id}-s` }, label), ...kids);
/** Swap the problem here and the whole proposal follows. Each version keeps what the visitor did to it. */
function swap(id: string) {
  const was = s.problem.framingId!;
  if (id === was) return;
  mine ||= was;
  const next = visited(id) ?? withProblem(s, id);
  change(next, `The proposal now says: ${headline(optionOf(next)!)}`);
  show(".change");
}
const drawChange = (): HTMLElement => {
  const now = s.problem.framingId!, first = mine && mine !== now ? visited(mine)! : null;
  const row = (label: string, of: (x: State) => string[]) => el("tr", {}, el("th", { scope: "row" }, label), ...[first!, s].map((x) => el("td", { class: x === s ? "" : "was" }, ...of(x).map((v) => el("div", {}, v)))));
  return el("div", { class: "change" },
    el("div", { class: "choices", role: "group", "aria-label": "Swap the problem" }, ...scenario.framings.map((f) => el("button", { type: "button", id: `swap-${f.id}`, class: "choice", "aria-pressed": String(f.id === now), onclick: () => swap(f.id) }, SHORT[f.id]!))),
    first && el("table", {}, el("caption", { class: "sr" }, "What changed in the proposal"),
      el("thead", {}, el("tr", {}, el("td", {}), el("th", { scope: "col" }, "Your first pick"), el("th", { scope: "col" }, "Now"))),
      el("tbody", {}, row("The plan", (x) => [optionOf(x)!.name]), row("It has to", (x) => activeRequirements(x).map((r) => r.title)), row("The work", (x) => [size(optionOf(x)!)]), row("What somebody saw", (x) => [statement(BASELINE[x.problem.framingId!]!).text]))));
};
const fromTheLink = () => sourceOf(s, KEY.reason) === "unreviewed";
/** Only a reason the visitor gave is shown as theirs, and one with no fact behind it says so. */
const whyThisFix = (): Kid[] =>
  !pickedFix(s) ? [el("p", {}, "This is the AI's pick, not yours."), el("button", { type: "button", id: "pick", class: "small", onclick: () => flow.go(2) }, "Pick for yourself")]
    : [...(s.decision.fact ? [el("p", {}, FACT[s.decision.fact]!), el("p", { class: "aside" }, fromTheLink() ? "This fact came with the link." : "The fact you picked.")] : []),
      ...(s.decision.rationale.trim() ? [el("p", {}, s.decision.rationale), el("p", { class: "aside" }, fromTheLink() ? "This reason came with the link." : s.decision.how === "typed" ? "Your own words." : "A ready-made reason you picked.")] : []),
      reasonGap(s) && el("p", { class: "lock", id: "gap" }, reasonGap(s)), askAgain && el("p", { class: "lock" }, askAgain)];
/** Everything somebody counted, and which of it this fix goes after. Leave a part out and its facts come loose. */
function drawReach(): HTMLElement {
  const all = reach(s), mine = all.filter((r) => r.mine), after = mine.filter((r) => r.reach === "after").length, test = isTest(optionOf(s)!);
  const tile = (r: (typeof all)[number]) => {
    const t = FACT[r.id]!, n = /^\d+(?: of \d+|%)?/.exec(t)![0], parts = r.parts.map((p) => `"${p}"`).join(" and ");
    return el("li", { class: `fact ${r.reach}` }, el("p", {}, el("b", {}, n), t.slice(n.length)), el("small", {}, r.reach === "after" ? parts : r.reach === "dropped" ? `You left out ${parts}.` : test ? "The test will watch for it." : "Not in this fix."));
  };
  return el("section", { class: "reach", "aria-labelledby": "reach-h" }, el("h3", { id: "reach-h" }, "What your fix goes after"),
    el("p", { id: "reach-says" }, test ? "None of it yet. A test finds out what matters." : `${after === mine.length ? `All ${after}` : after ? `${after} of the ${mine.length}` : `None of the ${mine.length}`} facts about your problem.`),
    el("h4", {}, "Your problem"), el("ul", { class: "facts-map" }, ...mine.map(tile)),
    el("h4", {}, "The other two problems"), el("ul", { class: "facts-map" }, ...all.filter((r) => !r.mine).map(tile)));
}
const list = (names: string[]) => names.map((x) => `"${x}"`).join(" and ");
const drawProposal = (): Kid[] => {
  const v = verdict(s), o = optionOf(s)!, all = activeRequirements(s), gone = leftOut(s), md = exportMarkdown(s);
  const tried = all.filter((r) => s.tried?.[r.id]).length, unproven = reliedOn(s).length, open = new Set(v.open.map((c) => c.code));
  const plain: Record<string, Kid> = {
    // Said at the top, next to the button that changes it.
    PF002: null,
    PF006: !gone.length ? null : gone.some((r) => r.main) ? `You left out ${list(gone.filter((r) => r.main).map((r) => r.title))}. That was the main part.` : `You left out ${list(gone.map((r) => r.title))}. Is the rest enough?`,
    PF007: `${unproven === 1 ? "One guess still needs" : `${unproven} guesses still need`} proof.`,
    PF010: open.has("PF006") ? null : "No evidence ties this fix to the problem.",
    PF011: el("button", { type: "button", id: "to-try", class: "link", onclick: () => flow.go(4) }, !tried ? "You haven't tried it yet." : tried < all.length ? `You've tried ${tried} of ${all.length} parts.` : "You tried it all. Does it all work?"),
    PF014: s.decision.fact ? "What does your fact say about this problem?" : "What fact is your reason based on?",
    PF012: "Nobody has a plan for the risks.",
  };
  const against = scenario.framings.find((f) => f.id === s.problem.framingId)!.against!;
  const now = banner(s)!, whole = standing(s)!.gone === "none", missed = !isTest(o) && standing(s)!.fit !== "strong", change = (id: string, label: string, step: number) => el("button", { type: "button", id, class: "small", onclick: () => flow.go(step) }, label);
  return [
    ...title("What you'd show your boss"),
    el("div", { class: "score", role: "group", "aria-label": "How your case looks" },
      told(now.kind, now.said, missed ? change("fix-fit", "Pick another fix", 2) : !whole && change("fix-parts", "See what's left out", 4)),
      s.classifications[TESTED_CLAIM] === "evidence" ? told("bad", "Your main fact is a guess.", 'Nobody measured "setup takes too long."', change("fix-claim", "Change your answer", 0)) : told("good", "You didn't call a guess a fact.")),
    el("article", { class: "proposal", id: "proposal", "aria-label": "The proposal" },
      el("header", {}, el("h2", {}, headline(o)), el("p", {}, gone.length ? `What's still in it: ${all.map((r) => r.title.toLowerCase()).join(", ")}.` : o.summary),
        gone.length > 0 && el("p", { class: "lost" }, `${now.said} Left out: ${gone.map((r) => r.title.toLowerCase()).join(", ")}. ${gone.map((r) => r.without).join(" ")}`)),
      el("div", { class: "cols" },
        el("section", {}, el("h3", {}, "The problem"), el("p", {}, `${SHORT[s.problem.framingId!]}.`), el("p", { class: "but", id: "against" }, `But ${FACT[against.id]}`), el("p", { class: "aside" }, againstNow(s))),
        el("section", {}, el("h3", {}, "Why this one"), ...whyThisFix()),
        el("section", {}, el("h3", {}, "The number to raise"), el("p", {}, OUTCOME), el("p", {}, o.test ? `Target: ${o.test.build} of ${o.test.of} in the test.` : "Nobody has set a target yet."))),
      drawReach(),
      o.test && el("div", { class: "rule" }, el("h3", {}, "How the test decides"), ...drawRule(o.test, standing(s)!.gone === "main")),
      v.open.length > 0 && el("div", { class: "still" }, el("h3", {}, "What your boss will ask"), el("ul", {}, ...v.open.filter((c) => plain[c.code] !== null).map((c) => el("li", {}, plain[c.code] ?? c.message))))),
    fold("more-swap", "more", "Swap the problem", drawChange()),
    fold("more-facts", "more", "Evidence, cost and risks",
      el("div", { class: "facts" },
        el("section", { class: "saw" }, el("h3", {}, "What somebody saw"), el("ul", { class: "quotes" }, ...s.problem.cited.map(seen))),
        el("section", { class: "costs" }, el("h3", {}, "What it costs"), el("p", { class: "size" }, `${size(o)}.`), ...o.costs.map((c) => el("p", {}, `${c}.`))),
        el("section", { class: "unproven" }, el("h3", {}, "What still has to be proven"), el("p", { class: "aside" }, "Nobody has tested these."), el("ul", {}, ...reliedOn(s).map((id) => el("li", {}, statement(id).text)))),
        el("section", { class: "risks" }, el("h3", {}, "What could go wrong"), el("ul", {}, ...o.risks.map((r) => el("li", {}, r.text, el("small", {}, "Still open. The AI suggests:"), el("p", {}, r.mitigation)))))),
      decisions(s, scenario).length > 0 && el("h3", { class: "decided" }, "What you decided"), el("ul", { class: "plain mine" }, ...decisions(s, scenario).map((x) => { const at = x.indexOf(":") + 1; return el("li", {}, el("i", {}, x.slice(0, at)), x.slice(at)); })),
      el("p", { class: "aside" }, cameWithLink(s) ? "The link, the demo or the simulated AI filled in the rest. The full record says which." : "The demo or the simulated AI filled in the rest. The full record says which."),
      md && el("div", { class: "row" }, el("button", { type: "button", id: "save", class: "small", onclick: () => { const a = el("a", { href: URL.createObjectURL(new Blob([md], { type: "text/markdown" })), download: "shelfmate-decision-record.md" }); a.click(); URL.revokeObjectURL(a.href); saved.textContent = "Saved to your downloads."; } }, "Save the full record"), saved)),
  ];
};
const saved = el("p", { role: "status" });

/* ---------- 5. try it ---------- */
/** Each part of the phone keeps what you did in it. */
const parts: Record<string, HTMLElement> = {};
const partKey = (feature: string) => `${at(s)}/${feature}`;
const part = (feature: string) => (parts[partKey(feature)] ??= buildPart(feature, (said) => {
  const r = requirements(s).find((x) => x.feature === feature)!;
  if (!s.tried?.[r.id]) change(markTried(s, r.id), `${said} You tried it. Does it work?`.trim());
}));
const progressOf = () => { const all = activeRequirements(s); return { all: all.length, tried: all.filter((r) => s.tried?.[r.id]).length, works: all.filter((r) => works(s, r.id)).length }; };
/** What was kept can all work while the part that matters is gone. */
const mainGone = () => standing(s)!.gone === "main";
const allWork = () => { const p = progressOf(); return p.works === p.all; };
/** What to do, the part of the phone to do it on, and the question about it, side by side. */
/** The facts nothing goes after once this part is gone. */
const loose = (title: string) => reach(s).filter((r) => r.reach === "dropped" && r.parts.includes(title)).map((r) => ` Nothing goes after this now: ${FACT[r.id]!}`).join("");
const drawTry = (): Kid[] => [
  ...title("Does your fix work?", "Try each part. Then you decide."),
  el("div", { class: "phone", role: "group", "aria-label": "Interactive prototype" }, el("p", { class: "phone-top" }, "Shelfmate (prototype)"),
    el("ol", { class: "reqs" }, ...requirements(s).map((r) => {
      const out = r.review?.status === "rejected", last = !out && activeRequirements(s).length === 1, tried = !!s.tried?.[r.id], ok = works(s, r.id), how = HOW_TO_TRY[r.feature]!;
      const by = sourceOf(s, KEY.requirement(r.id)) === "unreviewed" ? "Left out in this link." : "Left out by you.";
      return el("li", { class: out ? "out" : ok ? "ok" : tried ? "ask" : "" },
        el("div", { class: "what" }, el("h2", {}, r.title), el("p", { class: tried && !out ? "" : "aside", id: `t-${r.id}` }, out ? `${by} ${r.without}${loose(r.title)}` : ok ? "You said it works." : tried ? "You tried it. Does it work?" : `${how.charAt(0).toUpperCase()}${how.slice(1)}.`)),
        out ? el("div", { class: "px-sec gone" }, "Left out") : part(r.feature),
        el("div", { class: "answer" },
          el("div", { class: "row" },
            !out && tried && el("button", { type: "button", id: `v-${r.id}`, class: "choice", "aria-pressed": String(ok), "aria-label": `It works: ${r.title}`, onclick: () => change(sayItWorks(s, r.id, !ok), ok ? "Not yet, then." : `${r.title} works.${allWork() && !mainGone() ? " It all works." : ""}`) }, "It works"),
            last ? el("p", { class: "aside" }, "Keep at least one.") : el("button", { type: "button", id: `k-${r.id}`, class: out || tried ? "small" : "link", "aria-label": `${out ? "Put it back" : "Leave it out"}: ${r.title}`, onclick: () => { delete parts[partKey(r.feature)]; change(out ? putBack(s, r.id) : leaveOut(s, r.id), out ? `${r.title} is back.` : `${r.title} is left out. ${r.without}${loose(r.title)}`); } }, out ? "Put it back" : "Leave it out")),
          !out && fold(`w-${r.id}`, "", "Why is this here?", el("ul", { class: "quotes" }, ...r.evidence.map((e) => seen(e.id))))));
    }))),
  allWork() && (mainGone() ? told("bad", "What you kept works.", "The main part is still left out.") : told("good", "It all works.")),
  el("div", { class: "again" }, el("button", { type: "button", id: "again", class: "small", onclick: () => flow.go(1) }, "Pick another problem")),
  onward(),
];

/* ---------- the address ---------- */
/** What was picked, short enough to share. The visitor's own words never go in it. */
function choices(): Record<string, string> {
  // While the AI's fix for another problem is on show, the visitor's own pick is still the one to come back to.
  const swapped = mine && !pickedFix(s) ? visited(mine) : undefined, x = swapped ?? s, out: Record<string, string> = {};
  if (!judged(x)) return out;
  out.claim = x.classifications[TESTED_CLAIM] === "evidence" ? "fact" : "guess";
  if (!pickedProblem(x)) return out;
  out.problem = x.problem.framingId!;
  if (!pickedFix(x)) return out;
  out.fix = x.decision.optionId!;
  const rs = requirements(x);
  if (x.decision.fact) { out.why = x.decision.fact; if (x.decision.rationale.trim()) out.words = "own"; }
  else if (x.decision.how === "typed") out.why = "own";
  else if (x.decision.rationale === HUNCH) out.why = "hunch";
  const put = (key: string, ids: string[]) => { if (ids.length) out[key] = ids.join("."); };
  put("out", rs.filter((r) => r.review?.status === "rejected").map((r) => r.id));
  put("in", rs.filter((r) => r.review?.status !== "rejected" && sourceOf(x, KEY.requirement(r.id)) !== "demo").map((r) => r.id));
  if (!cameWithLink(x)) { put("tried", rs.filter((r) => x.tried?.[r.id]).map((r) => r.id)); put("works", rs.filter((r) => works(x, r.id)).map((r) => r.id)); }
  if (swapped) out.swap = s.problem.framingId!;
  return out;
}
/** Puts choices back from an address, one at a time, and stops at the first that makes no sense. */
function load(q: URLSearchParams, own: boolean) {
  mine = ""; before = null; askAgain = "";
  for (const m of [kept, lastFix, ownWords, parts] as Record<string, unknown>[]) for (const k in m) delete m[k];
  let n = withFraming("F1");
  const call = q.get("claim"), problem = scenario.framings.find((f) => f.id === q.get("problem")), fix = scenario.options.find((o) => o.id === q.get("fix")), ids: string[] = [KEY.statement(TESTED_CLAIM), KEY.problem, KEY.option, KEY.reason];
  const finish = () => { s = n; keep(own ? n : fromLink(n, ids)); };
  if (call !== "fact" && call !== "guess") return finish();
  n = judge(n, call === "fact" ? "evidence" : "assumption");
  if (!problem) return finish();
  n = withProblem(n, problem.id);
  if (!fix) return finish();
  n = withOption(n, fix.id);
  const old = oldReason(fix, problem.id, q.get("why")), why = old?.fact ?? (old?.hunch ? "hunch" : q.get("why"));
  if (factsFor(fix, problem.id).includes(why ?? "")) {
    n = pointTo(n, why!);
    if (q.get("words")) askAgain = own ? "Your own words weren't saved. Add them again if you like." : "The link left out somebody's own words.";
  } else if (why === "hunch") n = setDecisionRationale(n, HUNCH, "pressed");
  else {
    ids.pop();
    if (old) askAgain = own ? "A reason now points to a fact. Pick the one behind yours." : "This is an older link. Pick the fact behind this choice.";
    if (why === "own") {
      n = setDecisionRationale(n, "", "typed");
      askAgain = own ? "Your own words aren't saved. Please give your reason again." : "The link left out somebody's own words. Give your reason.";
    }
  }
  const named = (key: string) => (q.get(key) ?? "").split(".").filter((id) => fix.requirements.some((r) => r.id === id));
  for (const id of named("in")) { n = putBack(n, id); ids.push(KEY.requirement(id)); }
  for (const id of named("out")) if (activeRequirements(n).length > 1) { n = leaveOut(n, id); ids.push(KEY.requirement(id)); }
  // Trying the phone is something a person did here, so a link can't bring it along.
  if (own) { for (const id of named("tried")) n = markTried(n, id); for (const id of named("works")) n = sayItWorks(n, id, true); }
  finish();
  const other = scenario.framings.find((f) => f.id === q.get("swap") && f.id !== problem.id);
  if (own && other && decided(s)) { mine = problem.id; keep(withProblem(s, other.id)); }
}

/* ---------- the path ---------- */
const flow = createFlow(document.getElementById("app")!, {
  product: "ProductFoundry",
  note: `${scenario.product} is made up. The AI is simulated.`,
  shows: "It shows how to check a claim before building on it.",
  built: `${PORTFOLIO}case-studies/productfoundry-ai/`,
  choices, load, own: () => !cameWithLink(s),
  // Trying another problem from the proposal stays on the proposal, whether or not the visitor picked its fix.
  allowed: () => (!judged(s) ? 0 : !pickedProblem(s) ? 1 : pickedFix(s) && decided(s) || trying() ? 4 : 2),
  steps: [
    { id: "ask", label: "The ask", draw: () => [...linkNote(), ...drawAsk()], next: () => (judged(s) ? { label: s.classifications[TESTED_CLAIM] === "evidence" ? "Go on anyway" : "See the real problems" } : "Fact or guess? You decide.") },
    { id: "problem", label: "The problem", draw: () => [...linkNote(), ...drawProblem()], next: () => (pickedProblem(s) ? { label: "See the fixes" } : "Pick one to fix.") },
    { id: "fix", label: "The fix", draw: () => [...linkNote(), ...drawFix()], next: () => (!pickedFix(s) ? "Pick one to do first." : decided(s) ? { label: "See your proposal" } : "Say why.") },
    { id: "proposal", label: "The proposal", draw: () => [...linkNote(), ...drawProposal()], next: () => ({ label: "Now try it" }) },
    { id: "try", label: "Try it", draw: () => [...linkNote(), ...drawTry()], done: allWork, next: () => { const p = progressOf(); return p.tried < p.all ? `${p.tried} of ${p.all} tried` : p.works < p.all ? "Does it work?" : "All tried."; } },
  ],
});
/** On the proposal with another problem swapped in, and nothing picked for it yet. */
function trying() { return !!mine && !pickedFix(s); }
flow.start();
