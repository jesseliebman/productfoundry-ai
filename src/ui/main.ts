import "./styles.css";
import { scenario as sc } from "../data/scenario";
import { exportMarkdown } from "../core/export";
import {
  MIN_CITED, STEPS, activeCriteria, activeRequirements, adoptFraming, aiRecommendation, chooseOption, classify, clearReview, contributions, countedCitations, editProblem, followedAi, initialState,
  optionOf, problemOrigin, reliedOn, requirements, review, setDecisionRationale, setDisposition, setProblemRationale, setRiskAction, setVerified, stepStatus, toggleCite,
} from "../core/flow";
import { READINESS_LABEL, canExport, readiness, validate } from "../core/validate";
import type { Disposition, Kind, State } from "../core/types";
import { el } from "./dom";
import { buildPrototype } from "./prototype";

let s: State = initialState();
let step = 0;
let exported: string | null = null;
let protoCache: { key: string; node: HTMLElement } | null = null;
const root = document.getElementById("app") as HTMLElement;

function set(next: State, opts: { keepExport?: boolean } = {}) {
  s = next;
  if (!opts.keepExport) exported = null;
  render();
}
function go(n: number) {
  step = n;
  exported = null;
  render();
  document.getElementById("step-heading")?.focus();
}

/* ---------- shared bits ---------- */
const KIND_LABEL: Record<Kind, string> = { evidence: "Evidence", assumption: "Assumption", hypothesis: "Hypothesis" };
const aiBadge = (t = "Simulated AI draft") => el("span", { class: "badge ai" }, "AI · " + t);
const youBadge = (t: string) => el("span", { class: "badge you" }, "You · " + t);
const statusIcon = { pass: "✓", warn: "!", fail: "✕" } as const;
const statusWord = { pass: "Passed", warn: "Warning", fail: "Failed" } as const;

function textArea(id: string, label: string, value: string, oninput: (v: string) => void, hint = "") {
  return el("div", { class: "field" }, el("label", { for: id }, label), hint ? el("p", { class: "hint", id: id + "-h" }, hint) : null, el("textarea", { id, rows: 3, "aria-describedby": hint ? id + "-h" : undefined, value, oninput: (e) => oninput((e.target as HTMLTextAreaElement).value) }));
}

function radioGroup<T extends string>(name: string, legend: string, options: { value: T; label: string }[], current: T | undefined, onchange: (v: T) => void) {
  return el("fieldset", { class: "radios" }, el("legend", {}, legend), ...options.map((o) => el("label", { class: "radio" }, el("input", { type: "radio", name, id: `${name}-${o.value}`, value: o.value, checked: current === o.value, onchange: () => onchange(o.value) }), " " + o.label)));
}

function stmtCard(id: string, extra: Node[] = []) {
  const st = sc.statements.find((x) => x.id === id)!;
  return el("div", { class: "stmt" }, el("p", {}, el("strong", {}, id + ": "), st.text), el("p", { class: "src" }, `Source: ${st.source} (${st.sourceType})`), ...extra);
}

/* ---------- step 1: frame ---------- */
function stepFrame() {
  const done = Object.keys(s.classifications).length;
  return el(
    "div",
    {},
    el("div", { class: "card" }, el("h3", {}, "The ambiguous brief"), el("p", { class: "brief" }, `"${sc.brief}"`), el("p", {}, "Before deciding anything, separate what is known from what is believed. Classify each statement. A simulated AI suggests a label for each; you decide.")),
    el("div", { class: "card" }, el("h3", {}, "Definitions"), el("ul", {}, el("li", {}, el("strong", {}, "Evidence:"), " something observed or measured, with a source."), el("li", {}, el("strong", {}, "Assumption:"), " something believed but not verified."), el("li", {}, el("strong", {}, "Hypothesis:"), " a prediction you could test."))),
    el("p", { class: "progress", role: "status" }, `${done} of ${sc.statements.length} classified`),
    ...sc.statements.map((st) => {
      const mine = s.classifications[st.id];
      const differs = mine && mine !== st.aiSuggestion;
      return el(
        "div",
        { class: "card" },
        stmtCard(st.id),
        el("p", {}, aiBadge("Suggests " + KIND_LABEL[st.aiSuggestion]), " ", el("span", { class: "muted" }, st.aiNote)),
        radioGroup(`cls-${st.id}`, `Your classification of ${st.id}`, (["evidence", "assumption", "hypothesis"] as Kind[]).map((k) => ({ value: k, label: KIND_LABEL[k] })), mine, (v) => set(classify(s, st.id, v))),
        mine ? el("p", {}, youBadge("Classified as " + KIND_LABEL[mine]), differs ? el("span", { class: "diff" }, "  You differ from the AI suggestion.") : null) : null,
      );
    }),
  );
}

/* ---------- step 2: define ---------- */
function stepDefine() {
  const counted = countedCitations(s).length;
  const origin = problemOrigin(s, sc);
  const framing = sc.framings.find((f) => f.id === s.problem.framingId);
  const cite = (id: string) => {
    const mine = s.classifications[id];
    return el(
      "div",
      { class: "cite" },
      el("label", {}, el("input", { type: "checkbox", id: `cite-${id}`, checked: s.problem.cited.includes(id), onchange: () => set(toggleCite(s, id)) }), " Cite ", el("strong", {}, id)),
      stmtCard(id, [mine === "evidence" ? el("p", {}, youBadge("Counts as evidence")) : el("p", { class: "warnline" }, `Not counted: you classed this as ${mine ? KIND_LABEL[mine] : "unclassified"}.`)]),
    );
  };
  const others = sc.statements.filter((x) => !framing?.supports.includes(x.id)).map((x) => x.id);
  return el(
    "div",
    {},
    el("div", { class: "card" }, el("h3", {}, "Three ways to frame the problem"), el("p", {}, "The simulated AI proposes framings, each with the statements that support it. Adopt one, then make it yours.")),
    ...sc.framings.map((f) =>
      el(
        "div",
        { class: "card" + (s.problem.framingId === f.id ? " chosen" : "") },
        el("p", {}, aiBadge(), " ", el("strong", {}, f.id)),
        el("p", { class: "big" }, f.statement),
        el("p", { class: "muted" }, f.why),
        el("p", { class: "muted" }, `Supported by: ${f.supports.join(", ")}. Relies on: ${f.reliesOn.join(", ")}.`),
        el("button", { type: "button", class: "btn secondary", id: `adopt-${f.id}`, onclick: () => set(adoptFraming(s, sc, f.id)), "aria-pressed": String(s.problem.framingId === f.id) }, s.problem.framingId === f.id ? "Adopted" : "Adopt this framing"),
      ),
    ),
    framing
      ? el(
          "div",
          { class: "card" },
          el("h3", {}, "Your problem definition"),
          el("p", {}, origin === "ai-accepted" ? aiBadge("Framing adopted as drafted") : youBadge("Modified by you")),
          textArea("problem-text", "Problem statement (edit freely)", s.problem.statement, (v) => set(editProblem(s, v))),
          el("h4", {}, "Cite supporting statements"),
          el("p", { class: "progress", role: "status" }, `Counted evidence: ${counted} of ${MIN_CITED} needed. Only statements you classed as evidence count.`),
          ...framing.supports.map(cite),
          el("details", {}, el("summary", {}, "Cite other statements"), ...others.map(cite)),
          textArea("problem-why", "Why is this the right problem? (your rationale)", s.problem.rationale, (v) => set(setProblemRationale(s, v))),
        )
      : null,
  );
}

/* ---------- step 3: decide ---------- */
function stepDecide() {
  const fid = s.problem.framingId!;
  const rec = aiRecommendation(fid, sc)!;
  const opt = optionOf(s, sc);
  const followed = followedAi(s, sc);
  const rel = reliedOn(s, sc);
  return el(
    "div",
    {},
    el("div", { class: "card" }, el("h3", {}, "Your problem"), el("p", { class: "big" }, s.problem.statement), el("p", {}, aiBadge("Recommendation"), " ", sc.options.find((o) => o.id === rec.optionId)!.name, ". ", el("span", { class: "muted" }, rec.explanation)), el("p", { class: "muted" }, "You may follow or override the recommendation. Overriding needs a stronger rationale.")),
    el(
      "div",
      { class: "options" },
      ...sc.options.map((o) =>
        el(
          "div",
          { class: "card" + (s.decision.optionId === o.id ? " chosen" : "") },
          el("p", {}, aiBadge(), o.id === rec.optionId ? el("span", { class: "badge rec" }, " Recommended") : null),
          el("h4", {}, o.name),
          el("p", {}, o.summary),
          el("p", { class: "fit " + o.fit[fid] }, `Fit for your problem: ${o.fit[fid]}`),
          el("p", { class: "muted" }, `Effort: ${o.effort}. Reach: ${o.reach}.`),
          el("p", {}, el("strong", {}, "Benefits")),
          el("ul", {}, ...o.benefits.map((b) => el("li", {}, b))),
          el("p", {}, el("strong", {}, "Costs")),
          el("ul", {}, ...o.costs.map((b) => el("li", {}, b))),
          el("button", { type: "button", class: "btn secondary", id: `choose-${o.id}`, "aria-pressed": String(s.decision.optionId === o.id), onclick: () => set(chooseOption(s, o.id)) }, s.decision.optionId === o.id ? "Chosen" : "Choose this option"),
        ),
      ),
    ),
    opt
      ? el(
          "div",
          { class: "card" },
          el("h3", {}, "Your decision"),
          el("p", {}, youBadge(followed ? "Followed the AI recommendation" : "Overrode the AI recommendation")),
          textArea("decision-why", followed ? "Why this option? (your rationale)" : "Why override the recommendation? (20+ characters)", s.decision.rationale, (v) => set(setDecisionRationale(s, v))),
          el("h4", {}, "What this decision relies on"),
          el("p", { class: "muted" }, "Each of these is unproven. Decide how you will treat it."),
          ...rel.map((id) => {
            const st = sc.statements.find((x) => x.id === id)!;
            return el("div", { class: "stmt" }, stmtCard(id), el("p", { class: "muted" }, `Type: ${KIND_LABEL[st.kind]}`), radioGroup<Disposition>(`disp-${id}`, `Disposition for ${id}`, [{ value: "validate", label: "Plan to validate" }, { value: "accept-risk", label: "Accept as risk" }], s.dispositions[id], (v) => set(setDisposition(s, id, v))));
          }),
        )
      : null,
  );
}

/* ---------- step 4: specify ---------- */
function stepSpecify() {
  const reqs = requirements(s, sc);
  return el(
    "div",
    {},
    el("div", { class: "card" }, el("h3", {}, "Review the drafted requirements"), el("p", {}, `These were drafted from your decision (${optionOf(s, sc)!.name}). Accept, modify, or reject each. Modifying or rejecting needs a reason.`)),
    ...reqs.map((r) => {
      const rv = r.review;
      return el(
        "div",
        { class: "card" },
        el("p", {}, aiBadge(), " ", el("strong", {}, r.id + " · " + r.title), rv ? el("span", {}, " ", youBadge(rv.status[0]!.toUpperCase() + rv.status.slice(1))) : el("span", { class: "muted" }, " Not yet reviewed")),
        el("p", { class: "big" }, r.text),
        rv?.status === "modified" ? el("p", { class: "muted" }, `AI original: ${r.originalText}`) : null,
        el("div", { class: "trace", "aria-label": "Traceability" }, el("span", { class: "chip" }, `Problem ${r.trace.problemId}`), " → ", el("span", { class: "chip" }, `Decision ${r.trace.decisionId}`), " → ", ...r.evidence.flatMap((e) => [el("span", { class: "chip" + (e.counted ? "" : " bad") }, e.counted ? `Evidence ${e.id}` : `Evidence ${e.id} (not counted: you did not class it as evidence)`), " "]), "→ ", ...r.criteria.map((c) => el("span", { class: "chip" }, c.id))),
        el("details", {}, el("summary", {}, `Acceptance criteria (${r.criteria.length})`), ...r.criteria.map((c) => el("p", { class: "gwt" }, el("strong", {}, c.id + " "), "Given ", c.given, ", when ", c.when, ", then ", c.then, "."))),
        radioGroup(`rv-${r.id}`, `Your review of ${r.id}`, [{ value: "accepted", label: "Accept" }, { value: "modified", label: "Modify" }, { value: "rejected", label: "Reject" }] as { value: "accepted" | "modified" | "rejected"; label: string }[], rv?.status, (v) => set(review(s, r.id, v === "modified" ? { status: v, text: rv?.text ?? r.text, reason: rv?.reason ?? "" } : v === "rejected" ? { status: v, reason: rv?.reason ?? "" } : { status: v }))),
        rv?.status === "modified" ? textArea(`rt-${r.id}`, "Your wording", rv.text ?? r.text, (v) => set(review(s, r.id, { ...rv, text: v }))) : null,
        rv && rv.status !== "accepted" ? textArea(`rr-${r.id}`, "Reason (required)", rv.reason ?? "", (v) => set(review(s, r.id, { ...rv, reason: v }))) : null,
        rv ? el("button", { type: "button", class: "btn link", onclick: () => set(clearReview(s, r.id)) }, "Clear my review") : null,
      );
    }),
  );
}

/* ---------- step 5: prototype ---------- */
function stepPrototype() {
  const act = activeRequirements(s, sc);
  const key = act.map((r) => r.feature).join(",") + "|" + s.decision.optionId;
  if (!protoCache || protoCache.key !== key) protoCache = { key, node: buildPrototype(act.map((r) => r.feature)) };
  const acs = activeCriteria(s, sc);
  const rejected = requirements(s, sc).filter((r) => r.review?.status === "rejected");
  return el(
    "div",
    { class: "split" },
    el("div", {}, el("div", { class: "card" }, el("h3", {}, "Try it"), el("p", { class: "muted" }, "A scripted simulation. It contains only the requirements you accepted or modified."), rejected.length ? el("p", { class: "muted" }, `Left out (rejected): ${rejected.map((r) => r.title).join(", ")}.`) : null), protoCache.node),
    el(
      "div",
      { class: "card" },
      el("h3", {}, "Verify acceptance criteria"),
      el("p", { class: "muted" }, `Use the prototype, then mark each criterion you confirmed. ${acs.filter((a) => s.verified[a.id]).length} of ${acs.length} verified.`),
      ...acs.map((a) => el("label", { class: "verify" }, el("input", { type: "checkbox", id: `ver-${a.id}`, checked: !!s.verified[a.id], onchange: (e) => set(setVerified(s, a.id, (e.target as HTMLInputElement).checked)) }), " ", el("strong", {}, a.id + " "), `Given ${a.given}, when ${a.when}, then ${a.then}.`)),
    ),
  );
}

/* ---------- step 6: validate ---------- */
function stepValidate() {
  const checks = validate(s, sc);
  const rd = readiness(checks);
  const ct = contributions(s, sc);
  const opt = optionOf(s, sc)!;
  const rel = reliedOn(s, sc);
  const ok = canExport(checks);
  const fails = checks.filter((c) => c.status === "fail");
  return el(
    "div",
    {},
    el("div", { class: `banner ${rd}`, role: "status" }, el("span", { "aria-hidden": "true" }, rd === "ready" ? "✓" : rd === "ready-open" ? "!" : "✕"), ` ${READINESS_LABEL[rd]}: ${checks.filter((c) => c.status === "pass").length} passed, ${checks.filter((c) => c.status === "warn").length} warnings, ${fails.length} failed`),
    el(
      "div",
      { class: "two" },
      el("div", { class: "card" }, el("h3", {}, aiBadge("Contributed").textContent), el("ul", {}, el("li", {}, `${ct.ai.suggestions} classification suggestions`), el("li", {}, `${ct.ai.framings} problem framings`), el("li", {}, `${ct.ai.options} solution options with tradeoffs`), el("li", {}, `${ct.ai.draftedRequirements} drafted requirements`), el("li", {}, "A recommendation (deterministic rule)"))),
      el(
        "div",
        { class: "card" },
        el("h3", {}, youBadge("Decided").textContent),
        el("ul", {}, el("li", {}, `Classified ${ct.human.classified} statements; differed from the AI on ${ct.human.overridesOfAi}`), el("li", {}, `Problem: ${ct.human.problem === "ai-accepted" ? "adopted AI framing" : "modified the AI framing"}`), el("li", {}, `Decision: ${ct.human.decisionFollowedAi ? "followed" : "overrode"} the AI recommendation`), el("li", {}, `Requirements: ${ct.human.accepted} accepted, ${ct.human.modified} modified, ${ct.human.rejected} rejected`), el("li", {}, `${ct.human.verified} acceptance criteria verified`)),
      ),
    ),
    el("div", { class: "card" }, el("h3", {}, "Checks"), el("ul", { class: "checks" }, ...checks.map((c) => el("li", { class: `check ${c.status}` }, el("span", { class: "icon", "aria-hidden": "true" }, statusIcon[c.status]), el("div", {}, el("strong", {}, `${statusWord[c.status]}: ${c.title}`), el("span", { class: "code" }, " " + c.code), el("div", {}, c.message), c.status !== "pass" ? el("button", { type: "button", class: "btn link", onclick: () => go(c.step - 1) }, `Go to step ${c.step}: ${STEPS[c.step - 1]}`) : null))))),
    el(
      "div",
      { class: "two" },
      el("div", { class: "card" }, el("h3", {}, "Unresolved assumptions"), rel.length ? el("ul", {}, ...rel.map((id) => { const st = sc.statements.find((x) => x.id === id)!; const d = s.dispositions[id]; return el("li", {}, `${id}: ${st.text} `, el("strong", {}, d === "validate" ? "(open: plan to validate)" : d === "accept-risk" ? "(accepted as risk)" : "(no disposition)")); })) : el("p", {}, "None.")),
      el("div", { class: "card" }, el("h3", {}, "Remaining risks"), ...opt.risks.map((r) => el("div", { class: "stmt" }, el("p", {}, el("strong", {}, r.id + ": "), r.text), el("p", { class: "muted" }, aiBadge("Suggested mitigation").textContent + ": " + r.mitigation), radioGroup<"mitigate" | "accept">(`risk-${r.id}`, `Your response to ${r.id}`, [{ value: "mitigate", label: "Adopt mitigation" }, { value: "accept", label: "Accept risk" }], s.riskActions[r.id], (v) => set(setRiskAction(s, r.id, v), { keepExport: false }))))),
    ),
    el("div", { class: "card" }, el("h3", {}, "Export the decision record"), ok ? el("p", {}, "Markdown with the decision, traceability matrix, who-did-what, and validation results.") : el("p", { class: "warnline" }, `Export is blocked while checks fail: ${fails.map((f) => f.code).join(", ")}.`), el("button", { type: "button", class: "btn", id: "export", disabled: !ok, onclick: () => { exported = exportMarkdown(s, sc); render(); } }, "Generate Markdown"), exported ? el("div", {}, el("p", {}, el("button", { type: "button", class: "btn secondary", onclick: () => { void navigator.clipboard?.writeText(exported!); } }, "Copy"), " ", el("button", { type: "button", class: "btn secondary", onclick: () => download(exported!) }, "Download .md")), el("pre", { class: "md", tabindex: "0", "aria-label": "Exported Markdown" }, exported)) : null),
  );
}

function download(text: string) {
  const a = el("a", { href: URL.createObjectURL(new Blob([text], { type: "text/markdown" })), download: "fernwood-decision-record.md" });
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------- shell ---------- */
function render() {
  const active = document.activeElement as HTMLInputElement | null;
  const focusId = active?.id;
  const selStart = active?.selectionStart ?? null;
  const selEnd = active?.selectionEnd ?? null;

  const st = stepStatus(s, sc);
  // If earlier work was changed so this step is no longer reachable, fall back to the last open step.
  while (step > 0 && !st[step]!.unlocked) step--;
  const panels = [stepFrame, stepDefine, stepDecide, stepSpecify, stepPrototype, stepValidate];
  const nav = el("ol", { class: "steps", "aria-label": "Journey steps" }, ...STEPS.map((name, i) => el("li", {}, el("button", { type: "button", class: "stepbtn" + (i === step ? " current" : ""), disabled: !st[i]!.unlocked, "aria-current": i === step ? "step" : undefined, onclick: () => go(i) }, el("span", { class: "num" }, st[i]!.complete ? "✓" : String(i + 1)), " ", name, st[i]!.unlocked ? null : el("span", { class: "sr" }, " (locked)")))));
  const gate = st[step]!;
  const canNext = step < 5 && gate.complete;
  const footer = el("div", { class: "foot" }, el("button", { type: "button", class: "btn secondary", disabled: step === 0, onclick: () => go(step - 1) }, "Back"), el("div", { class: "gate", role: "status" }, step < 5 && !gate.complete ? el("span", {}, "To continue: " + gate.reasons.join("; ")) : null), step < 5 ? el("button", { type: "button", class: "btn", id: "next", disabled: !canNext, onclick: () => go(step + 1) }, `Next: ${STEPS[step + 1]}`) : null);

  const header = el("header", { class: "top" }, el("div", { class: "wrap bar" }, el("div", { class: "brand" }, el("h1", {}, "ProductFoundry AI"), el("p", {}, "From an ambiguous problem to a traceable decision")), el("div", { class: "pills" }, el("span", { class: "pill" }, `Fictional product: ${sc.product}`), el("span", { class: "pill" }, "Synthetic data"), el("span", { class: "pill ai" }, "AI is simulated: no model is called"), el("button", { type: "button", class: "btn link", onclick: () => { s = initialState(); step = 0; exported = null; protoCache = null; render(); } }, "Reset"))));
  const legend = el("p", { class: "legend" }, "Labels: ", aiBadge("Simulated AI draft"), " is machine-drafted scenario content. ", youBadge("Your decision"), " is something you decided.");
  const main = el("main", { id: "main", class: "wrap" }, nav, legend, el("h2", { id: "step-heading", tabindex: "-1" }, `Step ${step + 1}: ${STEPS[step]}`), panels[step]!(), footer);
  root.replaceChildren(header, main);

  if (focusId) {
    const t = document.getElementById(focusId) as HTMLInputElement | null;
    if (t) {
      t.focus();
      if (selStart !== null && typeof t.setSelectionRange === "function" && t.type !== "radio" && t.type !== "checkbox") try { t.setSelectionRange(selStart, selEnd ?? selStart); } catch { /* not a text control */ }
    }
  }
}

render();
