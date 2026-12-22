import "./style.css";
import { exportMarkdown } from "../../src/core/export";
import { activeCriteria, activeRequirements, aiRecommendation, followedAi, MIN_OVERRIDE_RATIONALE, optionOf, reliedOn, requirements, review, setDecisionRationale, setDisposition, setVerified } from "../../src/core/flow";
import type { Level, State } from "../../src/core/types";
import { scenario } from "./scenario";
import { el } from "../../src/ui/dom";
import { buildPhone } from "./phone";
import { BASELINE, decided, judge, MEETING_CLAIMS, SHORT, specified, statement, TESTED_CLAIM, verdict, withFraming, withOption } from "./story";

type Kid = Node | string | null | undefined | false;
const STAGES = ["Problem", "Evidence", "Options", "Decision", "Requirements", "Prototype", "Validation"] as const;
type Stage = (typeof STAGES)[number];
let s: State = withFraming("F1");
let picked = "O1-R1";
let edited = false; // has the visitor changed the example's choices?

const live = el("p", { class: "sr", role: "status" });
const ai = (t = "Simulated AI draft") => el("span", { class: "tag ai" }, t);
const person = (t: string) => el("span", { class: "tag person" }, t);
/** An observation is a finding, not something a person said, so it carries no quotation marks. */
const seen = (id: string) => { const x = statement(id); return el("li", {}, x.text, el("small", {}, x.source)); };

/* ---------- drawing helpers ---------- */
const NS = "http://www.w3.org/2000/svg";
function svg(w: number, h: number, cls: string, paths: [string, string][]): Node {
  const e = document.createElementNS(NS, "svg");
  e.setAttribute("viewBox", `0 0 ${w} ${h}`); e.setAttribute("class", cls); e.setAttribute("aria-hidden", "true"); e.setAttribute("preserveAspectRatio", "xMidYMid slice");
  for (const [d, c] of paths) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("class", c); e.append(p); }
  return e;
}
/** Setup as a maze: rings with one gap each, and a single thread that finds the way through. */
function maze(): Node {
  const cx = 1130, cy = 380, at = (r: number, a: number) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
  const gaps = [2.5, 5.4, 1.1, 4.1, 0.2, 3.3], step = 52;
  const walls = gaps.map((g, i): [string, string] => { const r = 60 + i * step, w = 34 / r; return [`M${at(r, g + w)}A${r} ${r} 0 1 1 ${at(r, g - w)}`, "wall"]; });
  let path = `M${at(60 + 6 * step + 60, 3.3)}`;
  for (let i = gaps.length - 1; i >= 0; i--) {
    const outer = 60 + i * step + step / 2, inner = outer - step, g = gaps[i]!, next = gaps[i - 1];
    path += `L${at(outer, g)}L${at(Math.max(inner, 0), g)}`;
    if (next !== undefined) { const d = next - g; path += `A${inner} ${inner} 0 ${Math.abs(d) > Math.PI ? 1 : 0} ${d > 0 ? 1 : 0} ${at(inner, next)}`; }
  }
  return svg(1440, 760, "maze", [...walls, [path, "thread"]]);
}

/* ---------- stages ---------- */
const box = Object.fromEntries(STAGES.map((n) => [n, el("div", { class: "body" })])) as Record<Stage, HTMLDivElement>;
const sections = Object.fromEntries(STAGES.map((n) => [n, el("section", { id: n.toLowerCase(), class: `stage s-${n.toLowerCase()}`, "aria-label": n }, el("div", { class: "in" }, el("div", { class: "trail", "aria-hidden": "true" }, el("i", {})), box[n]))])) as Record<Stage, HTMLElement>;
const head = (name: Stage, title: string, sub?: string) => [el("p", { class: "where" }, name), el("h2", {}, title), sub ? el("p", { class: "sub" }, sub) : null];

function change(next: State, message: string, skip?: Stage) {
  s = next; edited = true;
  draw(skip);
  live.textContent = message;
}

const draws: Record<Stage, () => Kid[]> = {
  Problem: () => [
    ...head("Problem", "One sentence came down from the top."),
    el("blockquote", {}, scenario.brief),
    el("p", { class: "sub" }, "By the end of the week, everybody had a reason. Nobody had checked one."),
    el("ul", { class: "claims" }, ...MEETING_CLAIMS.map((id) => { const x = statement(id); return el("li", {}, el("q", {}, x.text), el("small", {}, x.source)); })),
  ],
  Evidence: () => {
    const asEvidence = s.classifications[TESTED_CLAIM] === "evidence";
    const choice = (kind: "evidence" | "assumption", t: string) => el("button", { type: "button", id: `j-${kind}`, class: "pick", "aria-pressed": String(asEvidence === (kind === "evidence")), onclick: () => change(judge(s, kind), kind === "evidence" ? "Counted as evidence. It has no observation behind it." : "Treated as an assumption.") }, t);
    return [
      ...head("Evidence", "Everybody says it. Did anybody check?"),
      el("div", { class: "judge" }, el("div", {}, ai("Simulated AI says: evidence"), el("q", { class: "huge" }, statement(TESTED_CLAIM).text), el("p", {}, `${statement(TESTED_CLAIM).source}. Nobody measured it.`)),
        el("div", {}, el("h3", { id: "judge-h" }, "Your call. Is it evidence?"), el("div", { class: "picks", role: "group", "aria-labelledby": "judge-h" }, choice("evidence", "Yes, count it"), choice("assumption", "No, it's an assumption")), el("p", { class: "effect" }, asEvidence ? "Counted. The final check will flag it, because no observation backs it up." : "The AI took repetition for proof. A person caught it."))),
      el("h3", { class: "gap" }, "So what was actually seen? Pick the problem worth solving."),
      el("div", { class: "three", role: "group", "aria-label": "Problems to choose from" }, ...scenario.framings.map((f) => {
        const on = s.problem.framingId === f.id;
        return el("article", { class: `card${on ? " on" : ""}` }, on ? person("Chosen") : ai(), el("h4", {}, SHORT[f.id]!), el("p", {}, f.statement), el("ul", { class: "quotes" }, ...f.supports.map(seen)), el("button", { type: "button", id: `f-${f.id}`, class: "pick", "aria-pressed": String(on), "aria-label": on ? `Chosen: ${SHORT[f.id]}` : `Solve this one: ${SHORT[f.id]}`, onclick: () => { if (on) return; const n = withFraming(f.id, s.classifications[TESTED_CLAIM] === "evidence"); picked = requirements(n)[0]!.id; change(n, `Problem changed to: ${SHORT[f.id]}. Everything after it was rebuilt.`); } }, on ? "Solving this one" : "Solve this one"));
      })),
    ];
  },
  Options: () => {
    const f = s.problem.framingId!, rec = aiRecommendation(f)!;
    const dots = (n: number, label: string) => el("span", { class: "meter" }, el("span", { class: "dots", "aria-hidden": "true" }, ...[1, 2, 3].map((i) => el("i", { class: i <= n ? "f" : "" }))), label);
    const lv = (l: Level) => ({ low: 1, medium: 2, high: 3 })[l];
    return [
      ...head("Options", "Three ways to go. One fits this problem best.", `Judged against "${SHORT[f]!.toLowerCase()}". Change the problem and the ranking changes with it.`),
      el("div", { class: "three", role: "group", "aria-label": "Options to choose from" }, ...scenario.options.map((o) => {
        const on = s.decision.optionId === o.id, fit = o.fit[f]!;
        return el("article", { class: `card${on ? " on" : ""}` }, o.id === rec.optionId ? ai("Simulated AI's pick") : ai(), el("h4", {}, o.name), el("p", {}, o.summary),
          el("dl", {}, el("dt", {}, "Fit"), el("dd", {}, dots({ strong: 3, partial: 2, weak: 1 }[fit], fit)), el("dt", {}, "Reach"), el("dd", {}, dots(lv(o.reach), o.reach)), el("dt", {}, "Effort"), el("dd", {}, dots(lv(o.effort), o.effort))),
          el("p", { class: "cost" }, el("b", {}, "The catch: "), `${o.costs[0]}.`),
          el("button", { type: "button", id: `o-${o.id}`, class: "pick", "aria-pressed": String(on), "aria-label": `${on ? "Chosen" : "Choose"}: ${o.name}`, onclick: () => { if (on) return; const n = withOption(s, o.id); picked = requirements(n)[0]!.id; change(n, followedAi(n) ? `${o.name} chosen.` : `${o.name} chosen against the suggestion. The decision now needs a reason from you.`); } }, on ? "Chosen" : "Choose this"));
      })),
    ];
  },
  Decision: () => {
    const o = optionOf(s)!, over = followedAi(s) === false;
    const note = el("p", { class: "effect", id: "why-note" });
    const setNote = () => { const left = MIN_OVERRIDE_RATIONALE - s.decision.rationale.trim().length; note.textContent = decided(s) ? (over ? "Recorded. You went against the suggestion and said why." : "This goes in the proposal, in your words.") : over ? `You went against the suggestion. Say why, in at least ${MIN_OVERRIDE_RATIONALE} characters${left > 0 && left < MIN_OVERRIDE_RATIONALE ? ` (${left} to go)` : ""}. Everything below waits for it.` : "A decision needs a reason. Everything below waits for it."; };
    const why = el("textarea", { id: "why", rows: 4, value: s.decision.rationale, "aria-describedby": "why-note", oninput: () => { const was = decided(s); s = setDecisionRationale(s, why.value); edited = true; setNote(); draw("Decision"); if (was !== decided(s)) live.textContent = decided(s) ? "Reason recorded. The requirements are open." : "The requirements are waiting for a reason."; } });
    setNote();
    return [
      ...head("Decision", `Build the ${o.name.toLowerCase()}.`),
      el("div", { class: "split" }, el("div", {}, person(edited ? "Your decision" : "A person decided"), el("label", { for: "why" }, "Because"), why, note),
        el("div", {}, el("h3", {}, "What nobody has proven yet"), el("ul", { class: "bets" }, ...reliedOn(s).map((id) => {
          const set = (d: "validate" | "accept-risk", t: string) => el("button", { type: "button", id: `d-${id}-${d}`, "aria-pressed": String(s.dispositions[id] === d), onclick: () => change(setDisposition(s, id, d), d === "validate" ? "Will be tested." : "Accepted as a risk.") }, t);
          return el("li", {}, el("p", { id: `b-${id}` }, statement(id).text), el("div", { class: "seg", role: "group", "aria-labelledby": `b-${id}` }, set("validate", "Test it first"), set("accept-risk", "Accept the risk")));
        })))),
    ];
  },
  Requirements: () => {
    const rs = requirements(s), cur = rs.find((r) => r.id === picked) ?? rs[0]!;
    const dropped = cur.review?.status === "rejected";
    return [
      ...head("Requirements", "Why are we building this? Pull the thread.", "Pick one and follow it back to a real seller who got stuck. If you can't get back to one, don't build it."),
      el("div", { class: "split thread" }, el("div", { class: "reqs", role: "group", "aria-label": "Requirements" }, ...rs.map((r) => el("button", { type: "button", id: `r-${r.id}`, class: `req${r.review?.status === "rejected" ? " gone" : ""}`, "aria-pressed": String(r.id === cur.id), onclick: () => { picked = r.id; draw(); live.textContent = `Showing why ${r.title} exists.`; } }, el("b", {}, r.title), el("span", {}, r.review?.status === "rejected" ? "Dropped" : r.text)))),
        el("div", {}, el("ol", { class: "chain" },
          el("li", {}, el("h3", {}, "We saw this"), el("ul", { class: "quotes" }, ...cur.evidence.map((e) => seen(e.id)))),
          el("li", {}, el("h3", {}, "So the problem is"), el("p", {}, s.problem.statement)),
          el("li", {}, el("h3", {}, "So we decided"), el("p", {}, `Build the ${optionOf(s)!.name.toLowerCase()}. `, s.decision.rationale)),
          el("li", { class: dropped ? "gone" : "" }, el("h3", {}, "So it must"), el("p", {}, cur.text)),
          el("li", { class: dropped ? "gone" : "" }, el("h3", {}, "We'll know it works when"), ...cur.criteria.map((c) => el("p", {}, `Given ${c.given}, when ${c.when}, then ${c.then}.`)))),
          el("div", { class: "keep" }, dropped ? person("A person dropped this") : person(edited ? "Kept" : "A person kept this"), ai("Wording: simulated AI"), el("button", { type: "button", id: "keep", class: "pick", onclick: () => change(review(s, cur.id, dropped ? { status: "accepted" } : { status: "rejected", reason: "Left out of the first release" }), dropped ? `${cur.title} is back in.` : `${cur.title} dropped. It is gone from the prototype too.`) }, dropped ? "Put it back" : "Drop it")))),
    ];
  },
  Prototype: () => {
    const crit = activeCriteria(s);
    return [
      ...head("Prototype", "Try it before you pay for it.", "Only the requirements you kept are in here. Try each one, then tick what you saw work."),
      el("div", { class: "split" }, phone(), el("div", {}, el("h3", {}, `Seen working: ${crit.filter((c) => s.verified[c.id]).length} of ${crit.length}`), el("ul", { class: "ticks" }, ...crit.map((c) => el("li", {}, el("input", { type: "checkbox", id: `v-${c.id}`, checked: !!s.verified[c.id], onchange: (e) => change(setVerified(s, c.id, (e.target as HTMLInputElement).checked), "Saved.") }), el("label", { for: `v-${c.id}` }, `When ${c.when}, ${c.then}.`)))))),
    ];
  },
  Validation: () => {
    const v = verdict(s), o = optionOf(s)!, base = statement(BASELINE[s.problem.framingId!]!), kept = activeRequirements(s), md = exportMarkdown(s);
    const toTest = reliedOn(s).filter((id) => s.dispositions[id] === "validate").length;
    const plain: Record<string, string> = {
      PF002: "A claim nobody measured is being counted as evidence.",
      PF006: "This option is a weak fit for the problem. Expect it not to fix it.",
      PF007: `${toTest} unproven claim${toTest === 1 ? "" : "s"} still to test.`,
      PF011: `${activeCriteria(s).filter((c) => !s.verified[c.id]).length} of ${activeCriteria(s).length} checks not yet seen working in the prototype.`,
    };
    return [
      ...head("Validation", v.title),
      v.open.length ? el("ul", { class: "still" }, ...v.open.map((c) => el("li", {}, plain[c.code] ?? c.message))) : el("p", { class: "sub" }, "Every check passes."),
      el("article", { class: "proposal", id: "proposal", tabindex: "-1", "aria-label": "The proposal" },
        el("header", {}, el("p", {}, `Proposal: ${scenario.product}`), el("h3", {}, `Build the ${o.name.toLowerCase()}.`), el("p", { class: "lede" }, o.summary)),
        el("div", { class: "cols" },
          el("section", {}, el("h4", {}, "The problem"), el("p", {}, s.problem.statement), el("ul", { class: "quotes" }, ...s.problem.cited.map(seen))),
          el("section", {}, el("h4", {}, "Why this"), el("p", {}, s.decision.rationale), el("p", {}, el("b", {}, "The cost: "), `${o.effort} effort. ${o.costs.join(". ")}.`), el("h4", {}, "In the first release"), el("ul", { class: "plain" }, ...kept.map((r) => el("li", {}, r.title)))),
          el("section", {}, el("h4", {}, "The number to move"), el("p", {}, base.text), el("p", {}, "No target yet. Someone has to own that number before this is funded."), el("h4", {}, "What could go wrong"), el("ul", { class: "plain" }, ...o.risks.map((r) => el("li", {}, `${r.text} ${r.mitigation}`))))),
        el("footer", {}, person(edited ? "Problem, option and reason: you" : "Problem, option and reason: a person"), ai("Options and wording: simulated AI"))),
      el("div", { class: "acts" }, md ? el("button", { type: "button", id: "save", class: "btn", onclick: () => { const a = el("a", { href: URL.createObjectURL(new Blob([md], { type: "text/markdown" })), download: "shelfmate-decision-record.md" }); a.click(); URL.revokeObjectURL(a.href); live.textContent = "Decision record saved."; } }, "Save the full record") : null, el("button", { type: "button", id: "print", class: "btn ghost", onclick: () => window.print() }, "Print the proposal"), edited ? el("button", { type: "button", id: "again", class: "btn ghost", onclick: () => { s = withFraming("F1"); picked = "O1-R1"; edited = false; draw(); document.getElementById("problem")!.scrollIntoView(); live.textContent = "Back to the worked example."; } }, "Start over") : null),
    ];
  },
};

/** The phone keeps what you did in it until the kept requirements change. */
let phoneKey = "", phoneEl: HTMLElement;
function phone(): HTMLElement {
  const keys = activeRequirements(s).map((r) => r.feature), k = keys.join();
  if (k !== phoneKey || !phoneEl) { phoneKey = k; phoneEl = buildPhone(keys); }
  return phoneEl;
}

const waits = (name: Stage) => [...head(name, "Waiting on a person."), el("p", { class: "sub" }, !decided(s) ? "The decision has no reason yet. Nothing gets specified until it does." : "Every requirement was dropped. Keep at least one to go on.")];
function draw(skip?: Stage) {
  const focus = document.activeElement?.id;
  STAGES.forEach((n, i) => {
    const locked = (i > 3 && !decided(s)) || (i > 4 && !specified(s));
    sections[n].classList.toggle("locked", locked);
    if (n === skip) return;
    box[n].replaceChildren(...((locked ? waits(n) : draws[n]()).filter(Boolean) as (Node | string)[]));
  });
  if (focus && document.activeElement?.id !== focus) document.getElementById(focus)?.focus({ preventScroll: true });
}

/* ---------- page ---------- */
const links = (cls: string) => el("ol", { class: cls }, ...STAGES.map((n) => el("li", {}, el("a", { href: `#${n.toLowerCase()}` }, n))));
document.getElementById("app")!.append(
  el("p", { class: "proto" }, el("b", {}, "Concept prototype. "), "Shelfmate is a fictional tool that helps small shops sell online. Its data is invented, and the AI drafts were written in advance."),
  el("nav", { class: "bar", "aria-label": "The seven steps" }, links("steps")),
  el("header", { class: "hero" }, maze(), el("div", { class: "in" }, el("h1", {}, "Everyone agrees there's a problem. Nobody agrees which one."), el("p", { class: "sub" }, "Shelfmate helps small shops sell online. Too many people try it and quit before they finish setting up. What would you build? Pick an answer and watch everything after it change."), el("div", { class: "acts" }, el("a", { class: "btn hot", href: "#problem" }, "Start with the ask"), el("a", { class: "btn line", href: "#proposal" }, "Skip to the proposal")),
    el("p", { class: "key" }, ai("Simulated AI draft"), person("A person decided")))),
  el("main", { id: "main", tabindex: "-1" }, ...STAGES.map((n) => sections[n])),
  el("footer", { class: "foot" }, el("div", { class: "in" }, el("p", {}, "A design prototype for ProductFoundry AI, by Jesse Liebman. The live app walks through the same rules one step at a time."), el("a", { href: "https://github.com/jesseliebman/productfoundry-ai" }, "Code on GitHub"))),
  live);
document.querySelector<HTMLAnchorElement>("a.skip")!.addEventListener("click", (e) => { e.preventDefault(); document.getElementById("main")!.focus(); });
draw();

if ("IntersectionObserver" in window) {
  const navs = [...document.querySelectorAll<HTMLAnchorElement>(".steps a")];
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) navs.forEach((a) => (a.hash === `#${e.target.id}` ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current"))); }, { rootMargin: "-40% 0px -55% 0px" });
  for (const n of STAGES) io.observe(sections[n]);
}
