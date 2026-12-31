import "../frame.css";
import "../style.css";
import "./style.css";
import { el } from "../dom";
import { PORTFOLIO, type Kid } from "../flow";
import { explain, planTest, readPlan, readResult, type PlanBox, type ResultBox } from "../test-math";

/** Reads a test somebody ran, and plans the next one. The math is in ../test-math. Nothing typed here leaves the page or is kept. */
const p = (...kids: Kid[]) => el("p", {}, ...kids);

/** The example the page opens with: 20% more, and still inconclusive. */
const EXAMPLE = { oldPeople: "2,000", oldActs: "60", newPeople: "2,000", newActs: "72" };
const NEXT = { rate: "30", gain: "25", aWeek: "4,000" };

/** How wide a number is, about: a digit takes 0.61 of the text size, and a comma 0.27. A box shrinks a number that's too long for it. */
const room = (t: string) => t.replace(/\D/g, "").length * 0.61 + t.replace(/\d/g, "").length * 0.27;
/** Boxes by name, each with a place for what's wrong. Drawn once, so typing never moves the cursor. */
function boxes<K extends string>(start: Record<K, string>, changed: () => void) {
  const all = {} as Record<K, { input: HTMLInputElement; wrong: HTMLElement }>;
  const fit = (input: HTMLInputElement) => input.style.setProperty("--long", String(Math.max(1, room(input.value))));
  return {
    /** The box, and the line for its problem, which starts with `whose` when two boxes share a row. */
    box(k: K, mode: "numeric" | "decimal", props: Record<string, string> = {}, whose = "") {
      const wrong = el("p", { class: "wrong", id: `${k}-wrong`, "data-whose": whose });
      const input = el("input", { id: k, type: "text", inputmode: mode, autocomplete: "off", value: start[k], oninput: () => { fit(input); changed(); }, ...props });
      all[k] = { input, wrong }; fit(input);
      return [el("span", { class: "box" }, input), wrong] as const;
    },
    typed: () => Object.fromEntries((Object.keys(all) as K[]).map((k) => [k, all[k].input.value])) as Record<K, string>,
    mark(problems: Partial<Record<K, string>>) {
      for (const k of Object.keys(all) as K[]) {
        const { input, wrong } = all[k], problem = problems[k];
        wrong.textContent = problem ? wrong.dataset.whose! + problem : "";
        if (problem) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", wrong.id); } else { input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); }
      }
    },
  };
}

/** Read out once somebody stops typing, not at every key. */
const live = el("p", { class: "sr", role: "status" });
let wait: ReturnType<typeof setTimeout> | undefined;
function say(text: string) { clearTimeout(wait); wait = setTimeout(() => { live.textContent = text; }, 900); }
/** Which ad the first problem is about, for whoever can't see the box. */
const id = (problems: Partial<Record<string, string>>) => (Object.keys(problems)[0]!.startsWith("old") ? "Old ad: " : "New ad: ");
const said = (problems: Partial<Record<string, string>>) => Object.values(problems)[0]!;
const fix = (problems: Partial<Record<string, string>>, what: string) => el("p", { class: "fix" }, `Fix the red box${Object.keys(problems).length > 1 ? "es" : ""} to see the ${what}.`);

const answer = el("div", { id: "answer" });
const test = boxes<ResultBox>(EXAMPLE, () => say(drawAnswer()));
/** True for every test, so it's in the fold whatever the answer is. */
const TRUST = ["Even when two ads are equal, luck picks a winner or loser about 5 times in 100. Stopping early, or checking until something wins, makes that worse.",
  "This page checks for better and worse, and that both ads got about the same number of people. Count each person once. Signups or sales work too."];
/** Draws the answer, and gives back the short version to read out. The fold stays open while somebody types. */
let unfolded = false;
function drawAnswer(): string {
  const { numbers, problems } = readResult(test.typed());
  test.mark(problems);
  if (!numbers) { answer.replaceChildren(fix(problems, "answer")); return `${id(problems)}${said(problems)}`; }
  const e = explain(numbers);
  const sure = el("details", { class: "fold", id: "sure", open: unfolded }, el("summary", {}, "Why, and what to do next"), el("div", {}, p(e.next.replace(/^Keep the old one( for now)?\. /, "")), p(e.why.filter((w, i) => i || !w.startsWith("In this test,")).join(" ")), ...TRUST.map((t) => p(t))));
  sure.querySelector("summary")!.addEventListener("click", () => { unfolded = !sure.open; });
  answer.replaceChildren(el("div", { class: `told ${e.kind}` }, el("p", { class: "verdict" }, e.said), p(e.short), el("p", { class: "act-on" }, e.act), sure));
  return `${e.said} ${e.short} ${e.act}`;
}

const size = el("div", { id: "size" });
const next = boxes<PlanBox>(NEXT, () => say(drawSize()));
function drawSize(): string {
  const { numbers, problems } = readPlan(next.typed());
  next.mark(problems);
  if (!numbers) { size.replaceChildren(fix(problems, "plan")); return said(problems); }
  const plan = planTest(numbers), big = (name: string, n: string) => el("p", { class: "yes" }, el("span", {}, name), el("b", {}, n));
  size.replaceChildren(el("div", { class: "halves" }, big("People per ad", plan.people), big("Whole weeks", plan.weeks)),
    ...plan.lines.map((line, i) => (plan.long && !i ? el("div", { class: "told so-so" }, p(line)) : p(line))), p("Set an end date. Don't look early."));
  return `${plan.people} people for each ad. ${plan.weeks} ${plan.weeks === "1" ? "week" : "weeks"}.`;
}

/** A small table: an ad across the top, a count down the side. What's wrong goes under the row, across the whole width. */
const row = (id: string, name: string, was: ResultBox, now: ResultBox) => {
  const [a, aWrong] = test.box(was, "numeric", { "aria-labelledby": "old-ad " + id }, "Old ad: "), [b, bWrong] = test.box(now, "numeric", { "aria-labelledby": "new-ad " + id }, "New ad: ");
  return [el("label", { id, for: was }, name), a, b, aWrong, bWrong];
};
const pair = el("div", { class: "pair" }, el("p", { class: "which", id: "old-ad" }, "Old ad"), el("p", { class: "which", id: "new-ad" }, "New ad"), ...row("saw", "Saw it", "oldPeople", "newPeople"), ...row("clicked", "Clicked", "oldActs", "newActs"));
const ask = (k: PlanBox, label: string) => { const [box, wrong] = next.box(k, "decimal"); return el("div", { class: "field" }, el("label", { for: k }, label), box, wrong); };
const wide = matchMedia("(min-width: 701px)");
const main = el("main", { id: "main", tabindex: "-1" }, el("div", { class: "in your-test" },
  el("h1", { tabindex: "-1" }, "Did your new ad win, or was it luck?"),
  el("p", { class: "sub" }, "Type your numbers over this example."),

  el("div", { class: "parts" },
    el("section", { class: "part", "aria-label": "Read your test" },
      pair,
      answer,
      el("p", { class: "aside" }, "Test still running? Wait until it ends.")),

    // Folded on a phone, so the page opens on one job.
    el("details", { class: "part plan-part", id: "plan", open: wide.matches },
      el("summary", {}, el("h2", {}, "How long should your next test run?")),
      p("Decide these before you start."),
      el("div", { class: "trio" }, ask("rate", "Clicks per 1,000 people"), ask("gain", "Smallest gain, in\u00a0%"), ask("aWeek", "People a week, both ads")),
      size)),
  el("p", { class: "row" }, el("a", { class: "next", id: "demo", href: "../" }, "Try the demo"), el("a", { id: "how", href: `${PORTFOLIO}stories/best-ad/` }, "How I made it")),
  el("p", { class: "aside" }, "Nothing you type is sent or saved.")));
wide.addEventListener("change", () => { main.querySelector<HTMLDetailsElement>("#plan")!.open = wide.matches; });
drawAnswer();
drawSize();

document.getElementById("app")!.replaceChildren(
  el("header", { class: "top" }, el("p", { class: "brand" }, "ProductFoundry"), el("p", { class: "plain-line" }, "Check a test of your own"), el("a", { href: PORTFOLIO }, "← Jesse's site"), el("p", { class: "made-up" }, "By Jesse Liebman. The example is made up.")),
  main, live);
document.querySelector<HTMLAnchorElement>("a.skip")?.addEventListener("click", (e) => { e.preventDefault(); main.focus(); });
