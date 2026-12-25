import { activeRequirements, againstNow, aiRecommendation, banner, contributions, followedAi, isFilled, KEY, leftOut, optionOf, reach, reliedOn, requirements, sourceOf, standing } from "./flow";
import { md } from "./markdown";
import { READINESS_LABEL, readiness } from "./validate";
import type { Check, Scenario, Source, State, TestRule } from "./types";

/** The five things a line of the record can say about itself. Every line says exactly one. */
export const SOURCE_LABEL: Record<Source, string> = {
  you: "decided by you",
  demo: "filled in by the demo",
  ai: "suggested by the simulated AI",
  unreviewed: "not reviewed",
  unverified: "not verified",
};
const MEANING: Record<Source, string> = {
  you: "you pressed it or typed it.",
  demo: "a made-up fact, or a choice that was already made when you got there.",
  ai: "written in advance and offered as the AI's idea. No model was called.",
  unreviewed: "nobody was asked about it, or nobody answered.",
  unverified: "nobody tried it and said it works.",
};
const EFFORT = { low: "Small", medium: "Medium", high: "Big" };
/** The rule in words. The page and the record print the same ones. */
export const testRule = (t: TestRule) => ({
  today: `${t.rate} finish today, about ${t.today} of ${t.of}.`,
  results: [`${t.build} or more finish: build the fix.`, `${t.again} to ${t.build - 1}: fix what stopped them, test again.`, `Fewer than ${t.again}: stop.`],
});
export const NO_COUNT = "You left out the count, so nobody can use this rule.";
export const kindWord = (kind: string | undefined) => (kind === "evidence" ? "a fact" : kind === "hypothesis" ? "an idea to test" : "a guess");

/** What the visitor decided, in full. The page and the saved record both print this list. */
export function decisions(s: State, sc: Scenario): string[] {
  const out: string[] = [], opt = optionOf(s, sc), problem = sc.framings.find((f) => f.id === s.problem.framingId);
  for (const x of sc.statements) if (!isFilled(s, KEY.statement(x.id))) out.push(`Judged one statement: "${x.text}" You called it ${kindWord(s.classifications[x.id])}.`);
  if (problem && !isFilled(s, KEY.problem)) out.push(`Chose the problem: ${problem.statement}`);
  if (opt && !isFilled(s, KEY.option)) out.push(`Chose the fix: ${opt.name}. ${followedAi(s, sc) ? "You agreed with the AI" : "You went against the AI"}${s.decision.fact ? (s.decision.rationale.trim() ? ", pointed to a fact and added your own words." : ", and pointed to a fact.") : s.decision.how === "typed" ? ", and wrote your own reason, with no fact behind it." : ", and pressed a ready-made reason, with no fact behind it."}`);
  for (const r of requirements(s, sc)) {
    if (!isFilled(s, KEY.requirement(r.id))) out.push(`${r.review?.status === "rejected" ? "Left out" : "Kept"}: ${r.title}.`);
    if (r.review?.status !== "rejected" && r.criteria.every((c) => s.verified[c.id])) out.push(`Tried it and said it works: ${r.title}.`);
  }
  return out;
}

/** The record when some values were filled in: every line ends by saying where it came from. */
export function filledRecord(s: State, checks: Check[], sc: Scenario): string {
  const opt = optionOf(s, sc)!, framing = sc.framings.find((f) => f.id === s.problem.framingId)!, rec = aiRecommendation(framing.id, sc)!;
  const lines: string[] = [];
  const L = (x = "") => lines.push(x);
  const from = (key: string): Source => sourceOf(s, key);
  /** One line, one origin. */
  const item = (text: string, source: Source) => L(`- ${text} [${SOURCE_LABEL[source]}]`);
  const row = (source: Source, ...cells: string[]) => L(`| ${[...cells, SOURCE_LABEL[source]].join(" | ")} |`);
  const table = (...heads: string[]) => { L(`| ${[...heads, "Where this came from"].join(" | ")} |`); L(`|${"---|".repeat(heads.length + 1)}`); };

  L(`# Decision record: ${md(sc.product)}`);
  L();
  L("> The company and every number are made up. The AI is simulated: its ideas were written in advance, and no model was called.");
  L();
  L("## How to read this");
  L("Every line below says where it came from, in one of five ways:");
  for (const k of Object.keys(SOURCE_LABEL) as Source[]) L(`- **${SOURCE_LABEL[k]}**: ${MEANING[k]}`);
  L();
  L("## What you decided");
  const mine = decisions(s, sc);
  for (const x of mine) item(md(x), "you");
  L(mine.length ? "\nYou decided nothing else in this record." : "Nothing. You didn't decide anything in this record.");
  L();
  L("## The request");
  item(md(sc.brief), "demo");
  item(`Where it stands: ${READINESS_LABEL[readiness(checks)]}`, "demo");
  L();
  L("## Statements");
  L(`The AI had its own suggestion for each one. ${contributions(s, sc).human.classified === 1 ? "You were asked about one." : "You weren't asked about these."}`);
  L();
  table("Id", "Statement", "Source", "The AI's suggestion", "Counted as");
  for (const x of sc.statements) row(from(KEY.statement(x.id)), x.id, md(x.text), md(x.source), kindWord(x.aiSuggestion), kindWord(s.classifications[x.id]));
  L();
  L("## The problem (P1)");
  item(`Which problem: ${framing.id}`, from(KEY.problem));
  item(`How it's worded: ${md(s.problem.statement)}`, "ai");
  item(`Evidence listed for it: ${s.problem.cited.join(", ")}`, "demo");
  if (framing.against) {
    const { id } = framing.against, still = againstNow(s, sc);
    item(`The strongest fact against it: ${id}: ${md(sc.statements.find((x) => x.id === id)!.text)} ${md(still)}${s.problem.cited.includes(id) ? " It is listed above too, because the full wording of this problem includes waiting on somebody else" : ""}`, "demo");
  }
  item(`Note: ${md(s.problem.rationale)}`, "demo");
  L();
  L(`## The fix (D-${opt.id})`);
  item(`Which fix: **${md(opt.name)}**`, from(KEY.option) === "demo" ? "ai" : from(KEY.option));
  item(`${leftOut(s, sc).length ? "What it was before some was left out" : "What it is"}: ${md(opt.summary)}`, "ai");
  item(`How well ${leftOut(s, sc).length ? "all of it would fit" : "it fits"} the problem: ${opt.fit[framing.id]}`, "ai");
  for (const r of leftOut(s, sc)) {
    item(`Left out: ${md(r.title)}`, from(KEY.requirement(r.id)));
    item(`What leaving that out weakens: ${md(r.without!)}`, "ai");
  }
  item(`How it looks now: ${banner(s, sc)!.said}`, "ai");
  item(`Size of the job: ${EFFORT[opt.effort]}`, "ai");
  item(`What it costs: ${md(opt.costs.join(". "))}`, "ai");
  item(`What the AI would pick: ${md(sc.options.find((o) => o.id === rec.optionId)!.name)}. Its rule is the best fit, then the smaller job`, "ai");
  const { fact, rationale } = s.decision, linked = from(KEY.reason) === "unreviewed", by: Source = linked ? "unreviewed" : "you";
  if (fact) {
    item(`${linked ? "Reason that came with the link" : "Rationale (human)"}, a fact: ${fact}: ${md(sc.statements.find((x) => x.id === fact)!.text)}${s.problem.cited.includes(fact) ? "" : " It is about a different problem"}`, by);
    if (rationale.trim()) item(`Rationale (human), in your own words: "${md(rationale)}"`, "you");
  } else if (linked) item(`Reason that came with the link: "${md(rationale)}"`, "unreviewed");
  else if (isFilled(s, KEY.option)) item("Reason: none. You didn't pick this fix, so nobody has said why", "unreviewed");
  else item(`Rationale (human), ${s.decision.how === "typed" ? "in your own words" : "a ready-made reason you pressed"}: "${md(rationale)}"`, "you");
  if (!fact && from(KEY.option) !== "demo") item("That reason doesn't point to a fact", by);
  L();
  if (framing.against) {
    L("## What the fix goes after");
    if (opt.test) item("A test goes after none of these yet. It finds out which ones matter", "ai");
    for (const r of reach(s, sc)) {
      const parts = r.parts.map((p) => `"${md(p)}"`).join(" and ");
      item(`${r.id}${r.mine ? "" : ", about another problem"}: ${md(sc.statements.find((x) => x.id === r.id)!.text)} ${r.reach === "after" ? `${parts} goes after it. Nobody has shown it works` : r.reach === "dropped" ? `Nothing goes after it now that ${parts} is left out` : "Nothing in the fix goes after it"}`, "ai");
    }
    L();
  }
  if (sc.outcome) {
    L("## The number to move");
    item(`${sc.outcome.id}: ${md(sc.outcome.text)} ${md(sc.outcome.source)}`, "demo");
    if (opt.test) item(`Target for the test: ${opt.test.build} of ${opt.test.of} finish`, "demo");
    else item("Target: none. Nobody has set one", "unreviewed");
    L();
  }
  if (opt.test) {
    const t = testRule(opt.test);
    L("## How the test decides");
    item("This rule was on the screen before the test was picked", "demo");
    for (const x of [t.today, ...t.results, opt.test.shows, opt.test.limit, opt.test.caution]) item(md(x), "demo");
    if (standing(s, sc)!.gone === "main") item(NO_COUNT, "ai");
    L();
  }
  L("## What still has to be proven");
  for (const id of reliedOn(s, sc)) item(`${id}: ${md(sc.statements.find((x) => x.id === id)!.text)} The plan is to test it. Nobody has yet`, from(KEY.assumption(id)));
  L();
  L("## What it has to do");
  L("The simulated AI wrote the wording. The last column is about whether it stays in.");
  L();
  table("Id", "Requirement", "In or out");
  for (const r of requirements(s, sc)) {
    const out = r.review?.status === "rejected", by = from(KEY.requirement(r.id));
    row(by, r.id, md(r.text), by === "unreviewed" ? `${out ? "left out" : "kept"} in the link` : out ? "left out by you, and you weren't asked why" : by === "demo" ? "kept by default" : "kept by you");
  }
  L();
  L("## Traceability matrix (what was kept)");
  table("Requirement", "Problem", "Decision", "Evidence", "Acceptance criteria");
  for (const r of activeRequirements(s, sc)) row("ai", r.id, "P1", r.trace.decisionId!, r.evidence.map((e) => e.id + (e.counted ? "" : " (not counted)")).join(", "), r.criteria.map((a) => a.id).join(", "));
  L();
  L("## Acceptance criteria");
  for (const r of activeRequirements(s, sc)) for (const a of r.criteria) {
    const works = !!s.verified[a.id], tried = !!s.tried?.[r.id];
    item(`**${a.id}** Given ${md(a.given)}, when ${md(a.when)}, then ${md(a.then)}.${works ? " You tried this and said it works." : tried ? " You tried this and didn't say it works." : ""}`, works ? "you" : "unverified");
  }
  L();
  L("## Checks");
  for (const k of checks) item(`${{ pass: k.source === "demo" ? "DEFAULT" : k.source === "unreviewed" ? "NOT REVIEWED" : "PASS", warn: "OPEN", fail: "FAIL" }[k.status]} ${k.code} ${md(k.title)}: ${md(k.message)}`, k.source!);
  L();
  L("## Risks");
  for (const k of opt.risks) {
    item(`${k.id} is open: ${md(k.text)}`, "unreviewed");
    item(`${k.id}, one way to handle it: ${md(k.mitigation)}`, "ai");
  }
  return lines.join("\n") + "\n";
}
