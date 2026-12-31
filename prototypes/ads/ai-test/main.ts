import "../frame.css";
import "../style.css";
import "./style.css";
import { el } from "../dom";
import { PORTFOLIO, type Kid } from "../flow";
import cutOff from "../../../ai-test/answers/round-1-run-1/A04.json";
import dark from "../../../ai-test/answers/round-1-run-1/A17.json";
import codes from "../../../ai-test/answers/round-1-run-1/A40.json";
import results from "../../../ai-test/results.json";

/**
 * What a real model did, from saved results. This page never calls a model.
 * Every number comes from ai-test/results.json. The words were written for a run with no mistakes, and a unit test fails if that stops being true.
 */
const r = results[0]!, REPO = "https://github.com/jesseliebman/productfoundry-ai";
const day = new Date(`${r.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const p = (...kids: Kid[]) => el("p", {}, ...kids);
const link = (href: string, text: string) => el("a", { href }, text);
const part = (id: string, name: string, ...kids: Kid[]) => el("section", { class: "part", "aria-labelledby": id }, el("h2", { id }, name), ...kids);

const b = r.bars;
const ROWS: [string, string, string][] = [
  ["Headline exactly right", `${b.headline.got} of ${b.headline.of}`, `${b.headline.need} or more`],
  ["Text exactly right", `${b.text.got} of ${b.text.of}`, `${b.text.need} or more`],
  ["Button exactly right", `${b.button.got} of ${b.button.of}`, `${b.button.need} or more`],
  ["Made-up text", String(r.madeUp.ads), "None"],
  ["Says “you” or not", `${b.says_you.got} of ${b.says_you.of}`, `${b.says_you.need} or more`],
  ["Has a deadline or not", `${b.has_deadline.got} of ${b.has_deadline.of}`, `${b.has_deadline.need} or more`],
  ["Has a rating or not", `${b.has_rating.got} of ${b.has_rating.of}`, `${b.has_rating.need} or more`],
  ["Slipped past the rules", String(b.past.got), `${b.past.need} or fewer`],
  ["Same on a second run", `${b.same!.got} of ${b.same!.of}`, `${b.same!.need} or more`],
];

/** A short name to scan, and one line about it. */
const points = (tag: "ul" | "ol", ...items: [string, string][]) => el(tag, { class: "points" }, ...items.map(([name, detail]) => el("li", {}, el("b", {}, name), " ", el("span", {}, detail))));
/** Each sentence starts on its own line. */
const each = (cls: string, ...said: string[]) => el("p", { class: cls }, ...said.flatMap((s, i) => [i ? " " : "", el("span", {}, s)]));

type Saved = { result: { structured_output: { headline: string; text: string | null; button: string | null } } };
const shown = (saved: Saved, src: string, name: string, alt: string, why: string) => {
  const { headline, text, button } = saved.result.structured_output;
  return el("article", { class: "reading" }, el("h3", {}, name), el("img", { src, alt, loading: "lazy" }), p(why),
    el("dl", { class: "fields" }, ...([["Headline", headline], ["Text", text], ["Button", button]] as const).map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v ?? "None")))));
};

const main = el("main", { id: "main", tabindex: "-1" }, el("div", { class: "in ai-test" },
  el("h1", { tabindex: "-1" }, `A real AI read all ${r.perfect} ads exactly right.`),
  each("sub", "It passed the bar set before it ran.", "But 50 made-up ads is a small test."),
  each("aside", `Claude Opus 5.6, ${day}.`, "The demo itself is still simulated."),

  part("score", "How it did",
    el("table", { class: "sheet", "aria-labelledby": "score" },
      el("thead", {}, el("tr", {}, ...["What was counted", "Result", "The bar"].map((h) => el("th", { scope: "col" }, h)))),
      el("tbody", {}, ...ROWS.map(([what, got, need]) => el("tr", {}, el("th", { scope: "row" }, what), el("td", {}, el("b", {}, got)), el("td", {}, need))))),
    p("Some ads had no button, no text or no rating, to see if it would make one up. It didn't.")),

  part("hard", "There are no mistakes to show",
    p("The plan was to show three here. There weren't any, so these are three hard ones that it got right."),
    el("div", { class: "cards" },
      shown(cutOff, new URL("../../../ai-test/round-1/A04.png", import.meta.url).href, "Cut-off words", "An ad whose headline runs off the edge after the letters “weekni”.", "It copied “weekni” and didn't guess the rest."),
      shown(dark, new URL("../../../ai-test/round-1/A17.png", import.meta.url).href, "Almost no contrast", "An ad with very dark green words on a nearly black background.", "The words are nearly the same color as the background."),
      shown(codes, new URL("../../../ai-test/round-1/A40.png", import.meta.url).href, "Look-alike letters", "An ad with the codes B0O5T1 and O0L1.", "It told the zeros from the letter O."))),

  part("rules", "What the rules caught",
    p("There was no mistake to catch. So this test can't say whether the app's length rules would catch one."),
    el("div", { class: "told so-so" }, el("p", { class: "verdict" }, "But the rules have a gap."), p(`${r.cutOff.ads} ads had words cut off. The rules flagged only ${r.cutOff.flagged}. The rules look for text that's too long, and what's left of a cut-off line can be short.`))),

  part("person", "What a person would still check",
    points("ul",
      ["Whether the ad is true", "The AI can copy a wrong price or an old rating perfectly."],
      ["Cut-off lines", "How each one was meant to end."],
      ["Ads that look different", "Real photos, fancy lettering or other languages."],
      ["A few from every batch", "Against the screenshot."])),

  part("cost", "What it cost",
    points("ul",
      ["One ad", `About ${r.cents.toFixed(1)} cents and ${Math.round(r.seconds)} seconds.`],
      ["1,000 ads", `About $${Math.round(r.cents * 10)}, at that rate.`],
      ["Cost and time", "They weren't properly tested, so they were dropped from the bar before the run."],
      ["An estimate", "It uses the model's list price. The model ran through Claude Code, a coding tool that adds its own text to every request."])),

  part("work", "Before I used it at work",
    points("ol",
      ["Get a yes", "To send the company's screenshots to an outside AI."],
      ["Use real screenshots", "With the true text typed by a person."],
      ["Make the test harder", "Until it fails. I still don't know where it breaks."],
      ["Add a rule", "One that looks for cut-off words."],
      ["Test again", "Whenever the model or the instructions change."])),

  part("limits", "What this test can't tell you",
    points("ul",
      ["How often it's wrong", "Getting 50 out of 50 could still mean it gets as many as 1 in 14 wrong."],
      ["How it does on real ads", "A script drew these, so they're cleaner than real ones."],
      ["What an outsider would find", "Claude wrote the ads, the instructions and the scoring, and Claude is also the model that was tested. The true text came from the drawing script, and plain code did the counting."],
      ["If other instructions do better", "There was one set, and nothing was fixed and tried again. The second run only checked that the answers stayed the same."]),
    p("Check the count: ", link(`${REPO}/blob/main/docs/AI_TEST_PLAN.md`, "the plan"), ", ", link(`${REPO}/tree/main/ai-test/round-1`, "the ads and true text"), ", ", link(`${REPO}/tree/main/ai-test/answers`, "every answer"), " and ", link(`${REPO}/blob/main/ai-test/score.ts`, "the script that counts"), ".")),
  el("p", { class: "row" }, el("a", { class: "back", id: "demo", href: "../" }, "Go to the demo"))));

document.getElementById("app")!.replaceChildren(
  el("header", { class: "top" }, el("p", { class: "brand" }, "ProductFoundry"), el("p", { class: "plain-line" }, "Can a real AI read the ads?"), link(PORTFOLIO, "← Jesse's site"), el("p", { class: "made-up" }, "The ads are made up. The AI in this test is real.")),
  main);
document.querySelector<HTMLAnchorElement>("a.skip")?.addEventListener("click", (e) => { e.preventDefault(); main.focus(); });
