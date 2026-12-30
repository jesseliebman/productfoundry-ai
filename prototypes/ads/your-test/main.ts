import "../frame.css";
import "../style.css";
import "./style.css";
import { el } from "../dom";
import { PORTFOLIO, type Kid } from "../flow";
import { explain, planTest, readPlan, readResult, type PlanBox, type ResultBox } from "../test-math";

/** Reads a test somebody ran, and plans the next one. The math is in ../test-math. Nothing typed here leaves the page or is kept. */
const p = (...kids: Kid[]) => el("p", {}, ...kids);
const part = (id: string, name: string, ...kids: Kid[]) => el("section", { class: `part ${id}-part`, "aria-labelledby": id }, el("h2", { id }, name), ...kids);

/** The example the page opens with: 20% more, and still inconclusive. */
const EXAMPLE = { oldPeople: "2,000", oldActs: "60", newPeople: "2,000", newActs: "72" };
const NEXT = { rate: "30", gain: "25", aWeek: "4,000" };

/** Boxes by name, each with its label and a place under it for what's wrong. Drawn once, so typing never moves the cursor. */
function boxes<K extends string>(start: Record<K, string>, changed: () => void) {
  const all = {} as Record<K, { input: HTMLInputElement; wrong: HTMLElement }>;
  return {
    box(k: K, label: string, mode: "numeric" | "decimal" = "numeric") {
      const wrong = el("p", { class: "wrong", id: `${k}-wrong` });
      const input = el("input", { id: k, type: "text", inputmode: mode, autocomplete: "off", value: start[k], oninput: changed });
      all[k] = { input, wrong };
      return el("div", { class: "field" }, el("label", { for: k }, label), input, wrong);
    },
    typed: () => Object.fromEntries((Object.keys(all) as K[]).map((k) => [k, all[k].input.value])) as Record<K, string>,
    mark(problems: Partial<Record<K, string>>) {
      for (const k of Object.keys(all) as K[]) {
        const { input, wrong } = all[k], problem = problems[k];
        wrong.textContent = problem ?? "";
        if (problem) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", wrong.id); } else { input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); }
      }
    },
  };
}

/** Read out once somebody stops typing, not at every key. */
const live = el("p", { class: "sr", role: "status" });
let wait: ReturnType<typeof setTimeout> | undefined;
function say(text: string) { clearTimeout(wait); wait = setTimeout(() => { live.textContent = text; }, 900); }
const said = (problems: Partial<Record<string, string>>) => Object.values(problems)[0]!;
const fix = (problems: Partial<Record<string, string>>, what: string) => el("p", { class: "fix" }, `Fix the number${Object.keys(problems).length > 1 ? "s" : ""} marked above to see the ${what}.`);

const answer = el("div", { id: "answer" });
const test = boxes<ResultBox>(EXAMPLE, () => say(drawAnswer()));
/** True for every test, so it's in the fold whatever the answer is. */
const TRUST = ["If both ads were just as good, luck would still pick a winner or a loser about 5 times in 100. Stopping early, or checking until something wins, makes that worse.",
  "This page checks both ways, better and worse. It also checks that both ads got about the same number of people."];
/** How wide a number is, about: a digit takes 0.61 of the text size, and a comma 0.27. */
const room = (t: string) => t.replace(/\D/g, "").length * 0.61 + t.replace(/\d/g, "").length * 0.27;
/** Draws the answer, and gives back the short version to read out. The fold stays open while somebody types. */
let unfolded = false;
function drawAnswer(): string {
  const typed = test.typed(), { numbers, problems } = readResult(typed);
  // The room the longest number needs, so with large text and huge numbers the two ads stack instead of being cut off.
  pair.style.setProperty("--fit", `${Math.min(6.9, Math.max(4.8, ...Object.values(typed).map(room)))}em`);
  test.mark(problems);
  if (!numbers) { answer.replaceChildren(fix(problems, "answer")); return said(problems); }
  const e = explain(numbers);
  const sure = el("details", { class: "fold", id: "sure", open: unfolded }, el("summary", {}, "How sure is this?"), el("div", {}, ...e.why.filter((w) => !e.short.includes(w)).map((w) => p(w)), ...TRUST.map((t) => p(t))));
  sure.addEventListener("toggle", () => { if (sure.isConnected) unfolded = sure.open; });
  answer.replaceChildren(el("div", { class: `told ${e.kind}` }, el("p", { class: "verdict" }, e.said), p(e.short), el("p", { class: "todo" }, el("b", {}, "Next: "), e.next), sure));
  return `${e.said} ${e.short}`;
}

const size = el("div", { id: "size" });
const next = boxes<PlanBox>(NEXT, () => say(drawSize()));
function drawSize(): string {
  const { numbers, problems } = readPlan(next.typed());
  next.mark(problems);
  if (!numbers) { size.replaceChildren(fix(problems, "plan")); return said(problems); }
  const plan = planTest(numbers), big = (name: string, n: string) => el("p", { class: "yes" }, el("span", {}, name), el("b", {}, n));
  size.replaceChildren(el("div", { class: "halves" }, big("People for each ad", plan.people), big("Whole weeks", plan.weeks)),
    ...plan.lines.map((line, i) => (plan.long && !i ? el("div", { class: "told so-so" }, p(line)) : p(line))), p("Pick the end date now, and look once, at the end."));
  return `${plan.people} people for each ad. ${plan.weeks} ${plan.weeks === "1" ? "week" : "weeks"}.`;
}

/** The two ads share their rows, so the boxes stay level however long a message under one gets. */
const ad = (name: string, people: ResultBox, acts: ResultBox) => el("div", { class: "group", role: "group", "aria-labelledby": `${people}-ad` }, el("p", { class: "which", id: `${people}-ad` }, name), test.box(people, "Saw it"), test.box(acts, "Clicked"));
const pair = el("div", { class: "pair" }, ad("Old ad", "oldPeople", "oldActs"), ad("New ad", "newPeople", "newActs"));
const main = el("main", { id: "main", tabindex: "-1" }, el("div", { class: "in your-test" },
  el("h1", { tabindex: "-1" }, "Did your new ad win, or was it luck?"),
  el("p", { class: "sub" }, "Is your test over? Type your numbers over this example. If it's still running, wait."),
  el("p", { class: "maker" }, "Made by Jesse Liebman. ", el("a", { href: "../" }, "Try the demo")),

  el("div", { class: "parts" },
    part("read", "Read your test",
      pair,
      answer,
      el("p", { class: "aside" }, "Count each person once. Signups or sales work too. Nothing you type is sent or saved.")),

    part("plan", "How long should your next test run?",
      p("Another example. Decide these before you start."),
      el("div", { class: "trio" },
        next.box("rate", "Clicks now, per 1,000 people", "decimal"),
        next.box("gain", "Smallest gain to catch, in\u00a0%", "decimal"),
        next.box("aWeek", "People a week, across both ads")),
      size)),
  el("p", { class: "row" }, el("a", { class: "next", id: "demo", href: "../" }, "Go to the demo"), el("a", { id: "how", href: `${PORTFOLIO}stories/best-ad/` }, "How I made it"))));
drawAnswer();
drawSize();

document.getElementById("app")!.append(
  el("header", { class: "top" }, el("p", { class: "brand" }, "ProductFoundry"), el("p", { class: "plain-line" }, "Check a test of your own"), el("a", { href: PORTFOLIO }, "← Jesse's site"), el("p", { class: "made-up" }, "The example is made up.")),
  main, live);
document.querySelector<HTMLAnchorElement>("a.skip")?.addEventListener("click", (e) => { e.preventDefault(); main.focus(); });
