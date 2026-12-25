import "../../experience/style.css";
import "../style.css";
import "./style.css";
import { el } from "../../../src/ui/dom";
import { PORTFOLIO, type Kid } from "../../experience/flow";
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
  ["Ads with made-up text", String(r.madeUp.ads), "None invented"],
  ["Knew if it says “you”", `${b.says_you.got} of ${b.says_you.of}`, `${b.says_you.need} or more`],
  ["Knew if it has a deadline", `${b.has_deadline.got} of ${b.has_deadline.of}`, `${b.has_deadline.need} or more`],
  ["Knew if it has a rating", `${b.has_rating.got} of ${b.has_rating.of}`, `${b.has_rating.need} or more`],
  ["Ads with a mistake the rules missed", String(b.past.got), `${b.past.need} or fewer`],
  ["Same answers the second time", `${b.same!.got} of ${b.same!.of}`, `${b.same!.need} or more`],
];

type Saved = { result: { structured_output: { headline: string; text: string | null; button: string | null } } };
const shown = (saved: Saved, src: string, name: string, alt: string, why: string) => {
  const { headline, text, button } = saved.result.structured_output;
  return el("article", { class: "reading" }, el("h3", {}, name), el("img", { src, alt, loading: "lazy" }), p(why),
    el("dl", { class: "fields" }, ...([["Headline", headline], ["Text", text], ["Button", button]] as const).map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v ?? "None")))));
};

const main = el("main", { id: "main", tabindex: "-1" }, el("div", { class: "in ai-test" },
  el("h1", { tabindex: "-1" }, `A real AI read all ${r.perfect} ads exactly right.`),
  el("p", { class: "sub" }, "It passed the bar that was set before it ran. But these ads were made up for the test, and 50 is a small test."),
  el("p", { class: "aside" }, `The model is Claude Opus 5.6, run on ${day}. The demo itself is still simulated.`),

  part("score", "How it did",
    el("table", { class: "sheet" }, el("caption", {}, "The bar was written down before the model saw an ad."),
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

  part("person", "What a person would still have to check",
    el("ul", { class: "dots" },
      el("li", {}, "Whether the ad is true. The AI can copy a wrong price or an old rating perfectly."),
      el("li", {}, "How a cut-off line was meant to end."),
      el("li", {}, "Ads that don't look like these, such as real photos, fancy lettering or other languages."),
      el("li", {}, "A few ads from every batch, against the screenshot."))),

  part("cost", "What it cost",
    p(`About ${r.cents.toFixed(1)} cents and ${Math.round(r.seconds)} seconds an ad. At that rate, 1,000 ads would be about $${Math.round(r.cents * 10)}.`),
    p("Cost and time weren't properly tested, so they were dropped from the bar before the run. The model ran through Claude Code, a coding tool that adds its own text to every request. The cost is an estimate from the model's list price.")),

  part("work", "Before I used it at work",
    el("ol", { class: "dots" },
      el("li", {}, "Get a yes to send the company's screenshots to an outside AI."),
      el("li", {}, "Test it on real screenshots, with the true text typed by a person."),
      el("li", {}, "Make the test harder until it fails. I still don't know where it breaks."),
      el("li", {}, "Add a rule that looks for cut-off words."),
      el("li", {}, "Test again whenever the model or the instructions change."))),

  part("limits", "What this test can't tell you",
    p("Getting 50 out of 50 could still mean it gets as many as 1 in 14 wrong."),
    p("A script drew the ads, so they're cleaner than real ones. Claude wrote the ads, the instructions and the scoring, and Claude is also the model that was tested. The true text came from the drawing script, and plain code did the counting."),
    p("There was one set of instructions, and nothing was fixed and tried again. The second run only checked that the answers stayed the same."),
    p("Check the count: ", link(`${REPO}/blob/main/docs/AI_TEST_PLAN.md`, "the plan"), ", ", link(`${REPO}/tree/main/ai-test/round-1`, "the ads and true text"), ", ", link(`${REPO}/tree/main/ai-test/answers`, "every answer"), " and ", link(`${REPO}/blob/main/ai-test/score.ts`, "the script that counts"), ".")),
  el("p", { class: "row" }, el("a", { class: "back", id: "demo", href: "../" }, "Go to the demo"))));

document.getElementById("app")!.append(
  el("header", { class: "top" }, el("p", { class: "brand" }, "ProductFoundry"), el("p", { class: "plain-line" }, "Can a real AI read the ads?"), link(PORTFOLIO, "← Jesse's site"), el("p", { class: "made-up" }, "The ads are made up. The AI in this test is real.")),
  main);
document.querySelector<HTMLAnchorElement>("a.skip")?.addEventListener("click", (e) => { e.preventDefault(); main.focus(); });
