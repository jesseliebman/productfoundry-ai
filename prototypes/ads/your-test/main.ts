import "../frame.css";
import "../style.css";
import "./style.css";
import { el } from "../dom";
import { PORTFOLIO, type Kid } from "../flow";
import { END_DATE, explain, planTest, readPlan, readResult, type PlanBox, type ResultBox } from "../test-math";

/** Reads a test somebody ran, and plans the next one. The math is in ../test-math. Nothing typed here leaves the page or is kept. */
const p = (...kids: Kid[]) => el("p", {}, ...kids);
const part = (id: string, name: string, ...kids: Kid[]) => el("section", { class: "part", "aria-labelledby": id }, el("h2", { id }, name), ...kids);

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
/** Draws the answer, and gives back the short version to read out. */
function drawAnswer(): string {
  const { numbers, problems } = readResult(test.typed());
  test.mark(problems);
  if (!numbers) { answer.replaceChildren(fix(problems, "answer")); return said(problems); }
  const e = explain(numbers);
  answer.replaceChildren(el("div", { class: `told ${e.kind}` }, el("p", { class: "verdict" }, e.said), ...e.why.map((w) => p(w)), el("p", { class: "todo" }, el("b", {}, "What to do next: "), e.next)));
  return `${e.said} ${e.why[0]}`;
}

const size = el("div", { id: "size" });
const next = boxes<PlanBox>(NEXT, () => say(drawSize()));
function drawSize(): string {
  const { numbers, problems } = readPlan(next.typed());
  next.mark(problems);
  if (!numbers) { size.replaceChildren(fix(problems, "plan")); return said(problems); }
  const plan = planTest(numbers), big = (name: string, n: string) => el("p", { class: "yes" }, el("span", {}, name), el("b", {}, n));
  size.replaceChildren(el("div", { class: "halves" }, big("People for each ad", plan.people), big("Whole weeks", plan.weeks)),
    ...plan.lines.map((line, i) => (plan.long && !i ? el("div", { class: "told so-so" }, p(line)) : p(line))));
  return `${plan.people} people for each ad. ${plan.weeks} ${plan.weeks === "1" ? "week" : "weeks"}.`;
}

const ad = (name: string, people: ResultBox, acts: ResultBox) => el("fieldset", {}, el("legend", {}, name), test.box(people, "People who saw it"), test.box(acts, "People who clicked"));
const main = el("main", { id: "main", tabindex: "-1" }, el("div", { class: "in your-test" },
  el("h1", { tabindex: "-1" }, "Did your new ad win, or was it luck?"),
  el("p", { class: "sub" }, "Say 60 of 2,000 people clicked your old ad, and 72 of 2,000 clicked the new one. That's 20% better, and it's still inconclusive."),
  el("p", { class: "maker" }, "Made by Jesse Liebman. The numbers tell you which ad is ahead. They don't tell you if it was luck, so I made this to check. ", el("a", { id: "how", href: `${PORTFOLIO}stories/best-ad/` }, "How I made the demo")),

  part("read", "Read your test",
    p("Use this when your test is over. Still running? Finish it as planned."),
    p("These numbers are the example. Type yours over them. Count each person once. Signups or sales work too."),
    el("div", { class: "pair" }, ad("Old ad", "oldPeople", "oldActs"), ad("New ad", "newPeople", "newActs")),
    answer,
    el("p", { class: "aside" }, "Nothing you type is sent or saved.")),

  part("trust", "Before you trust it",
    p("If both ads were just as good, luck would still pick a winner or a loser about 5 times in 100. Stopping early makes that worse."),
    p("This page checks both ways, better and worse. It also checks that both ads got about the same number of people."),
    p(END_DATE)),

  part("plan", "How long should your next test run?",
    p("This is an example too. Decide these before you start."),
    el("div", { class: "trio" },
      next.box("rate", "Out of 1,000 people, how many click now?", "decimal"),
      next.box("gain", "Smallest gain worth catching, in %", "decimal"),
      next.box("aWeek", "People a week who'd see either ad")),
    size),
  el("p", { class: "row" }, el("a", { class: "back", id: "demo", href: "../" }, "Go to the demo"))));
drawAnswer();
drawSize();

document.getElementById("app")!.append(
  el("header", { class: "top" }, el("p", { class: "brand" }, "ProductFoundry"), el("p", { class: "plain-line" }, "Check a test of your own"), el("a", { href: PORTFOLIO }, "← Jesse's site"), el("p", { class: "made-up" }, "The example is made up.")),
  main, live);
document.querySelector<HTMLAnchorElement>("a.skip")?.addEventListener("click", (e) => { e.preventDefault(); main.focus(); });
