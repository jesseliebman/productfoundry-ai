// @vitest-environment jsdom
import axe from "axe-core";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { scenario as sc } from "../src/data/scenario";
import { aiRecommendation, STEPS } from "../src/core/flow";

/**
 * Drives the real UI in jsdom through the journey, including the override, modify and reject paths,
 * and runs an axe audit (WCAG 2.x A and AA plus best practices) in every state it reaches.
 * jsdom has no layout, so colour contrast and reflow are checked separately (docs/VERIFICATION.md).
 */
const wait = () => new Promise((r) => setTimeout(r, 0));
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel);
const $$ = <T extends HTMLElement = HTMLElement>(sel: string) => [...document.querySelectorAll<T>(sel)];
const byText = (sel: string, text: string | RegExp) => $$(sel).find((e) => (typeof text === "string" ? e.textContent?.includes(text) : text.test(e.textContent ?? "")));

const click = async (sel: string) => {
  const e = $(sel);
  if (!e) throw new Error(`not found: ${sel}`);
  e.click();
  await wait();
};
const typeInto = async (sel: string, value: string) => {
  const e = $<HTMLTextAreaElement>(sel);
  if (!e) throw new Error(`not found: ${sel}`);
  e.focus(); // a user types into a focused field; the app restores focus across its re-renders
  e.value = value;
  e.dispatchEvent(new Event("input", { bubbles: true }));
  await wait();
};
const next = async () => {
  const b = $<HTMLButtonElement>("#next");
  if (!b || b.disabled) throw new Error(`Next is not available: ${$(".gate")?.textContent}`);
  b.click();
  await wait();
};
const reset = async () => {
  byText("button", "Reset")!.click();
  await wait();
};
const heading = () => $("#step-heading")!.textContent;
const gate = () => $(".gate")?.textContent ?? "";

async function audit(label: string) {
  const res = await axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
    rules: { "color-contrast": { enabled: false } },
  });
  const summary = res.violations.map((v) => `${v.id} (${v.impact}): ${v.help} -> ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  expect(summary, `axe violations in "${label}"`).toEqual([]);
}

// ---- journey helpers, driven from the scenario so they stay correct if the scenario changes ----
const framing = sc.framings[0]!;
const classifyAll = async (label: (st: (typeof sc.statements)[number]) => string = (st) => st.kind) => {
  for (const st of sc.statements) await click(`#cls-${st.id}-${label(st)}`);
};
const evidenceSupporting = () => framing.supports.filter((id) => sc.statements.find((s) => s.id === id)!.kind === "evidence");
const defineProblem = async () => {
  await click(`#adopt-${framing.id}`);
  for (const id of evidenceSupporting().slice(0, 3)) await click(`#cite-${id}`);
  await typeInto("#problem-why", "These cited observations are the strongest evidence we have.");
};
const fid = framing.id;
const rec = aiRecommendation(fid, sc)!;
const reqsOf = (optionId: string) => sc.options.find((o) => o.id === optionId)!.requirements;
// The app re-renders after every change, so look each control up again by id instead of holding stale nodes.
const clickAll = async (sel: string) => {
  const ids = $$<HTMLInputElement>(sel).map((e) => e.id);
  for (const id of ids) await click(`#${id}`);
};
// "Relies on" dispositions are rendered as radio groups; choose "Plan to validate" for each.
const dispositions = () => clickAll('input[id^="disp-"][id$="-validate"]');
const decide = async (optionId: string, rationale: string) => {
  await click(`#choose-${optionId}`);
  await typeInto("#decision-why", rationale);
};

beforeAll(async () => {
  window.scrollTo = () => {};
  const html = readFileSync("index.html", "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
  document.documentElement.innerHTML = html.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, "");
  document.documentElement.lang = "en";
  await import("../src/ui/main");
  await wait();
});

describe("axe audit through the followed-recommendation journey", () => {
  it("step 1 (frame): empty", async () => {
    expect(heading()).toBe(`Step 1: ${STEPS[0]}`);
    await audit("step 1 empty");
  });
  it("step 1: classified, including a statement where the visitor differs from the AI", async () => {
    await classifyAll();
    expect($$(".diff").length).toBeGreaterThan(0);
    await audit("step 1 classified");
    expect(gate()).toBe("");
  });
  it("step 2 (define): before choosing a framing", async () => {
    await next();
    expect(heading()).toBe(`Step 2: ${STEPS[1]}`);
    expect(document.activeElement).toBe($("#step-heading")); // focus moves to the step heading
    await audit("step 2 empty");
  });
  it("step 2: framing adopted, with an uncounted citation warning", async () => {
    await click(`#adopt-${framing.id}`);
    const notEvidence = framing.supports.find((id) => sc.statements.find((s) => s.id === id)!.kind !== "evidence");
    if (notEvidence) {
      await click(`#cite-${notEvidence}`);
      expect(document.body.textContent).toContain("Not counted");
    }
    await audit("step 2 adopted, uncounted citation");
    if (notEvidence) await click(`#cite-${notEvidence}`);
  });
  it("step 2: complete", async () => {
    for (const id of evidenceSupporting().slice(0, 3)) await click(`#cite-${id}`);
    await typeInto("#problem-why", "These cited observations are the strongest evidence we have.");
    await typeInto("#problem-text", framing.statement + " (edited by the visitor)");
    expect(document.activeElement?.id).toBe("problem-text"); // typing keeps focus through re-renders
    expect(document.body.textContent).toContain("Modified by you");
    await audit("step 2 complete");
  });
  it("step 3 (decide): options and a followed recommendation", async () => {
    await next();
    expect(heading()).toBe(`Step 3: ${STEPS[2]}`);
    await audit("step 3 empty");
    await decide(rec.optionId, "The recommendation fits our problem and the effort is reasonable.");
    await dispositions();
    await audit("step 3 followed");
  });
  it("step 4 (specify): requirements reviewed, one modified, one rejected, reasons given", async () => {
    await next();
    expect(heading()).toBe(`Step 4: ${STEPS[3]}`);
    await audit("step 4 empty");
    const reqs = reqsOf(rec.optionId);
    expect(reqs.length).toBeGreaterThanOrEqual(3);
    await click(`#rv-${reqs[0]!.id}-accepted`);
    await click(`#rv-${reqs[1]!.id}-modified`);
    await audit("step 4 modified, reason missing");
    await typeInto(`#rt-${reqs[1]!.id}`, "Show the group plan to everyone, with the owner named.");
    await typeInto(`#rr-${reqs[1]!.id}`, "Owner needs to be visible.");
    await click(`#rv-${reqs[2]!.id}-rejected`);
    await typeInto(`#rr-${reqs[2]!.id}`, "Out of scope for this release.");
    await audit("step 4 reviewed");
  });
  it("step 5 (prototype): the prototype and acceptance-criteria checklist", async () => {
    await next();
    expect(heading()).toBe(`Step 5: ${STEPS[4]}`);
    await audit("step 5 prototype");
    expect($$('input[id^="ver-"]').length).toBeGreaterThan(0);
    await clickAll('input[id^="ver-"]');
    await audit("step 5 verified");
  });
  it("step 6 (validate): checks, then the generated export", async () => {
    await next();
    expect(heading()).toBe(`Step 6: ${STEPS[5]}`);
    await clickAll('input[id^="risk-"][id$="-mitigate"]');
    await audit("step 6 checks");
    await click("#export");
    expect($("pre.md")?.textContent).toContain("Traceability");
    await audit("step 6 exported");
  });
  it("reset returns to an empty step 1", async () => {
    await reset();
    expect(heading()).toBe(`Step 1: ${STEPS[0]}`);
    expect($$("input:checked")).toHaveLength(0);
  });
});

describe("axe audit through the override path", () => {
  it("overrides the AI recommendation with a short rationale, then a good one", async () => {
    await classifyAll();
    await next();
    await defineProblem();
    await next();
    const other = sc.options.find((o) => o.id !== rec.optionId)!;
    await click(`#choose-${other.id}`);
    expect(document.body.textContent).toContain("Overrode the AI recommendation");
    await typeInto("#decision-why", "too short");
    await audit("step 3 override, rationale too short");
    expect(gate()).toContain("To continue");
    await typeInto("#decision-why", "I am overriding because reach matters more to us than effort right now.");
    await dispositions();
    await audit("step 3 override complete");
    expect($<HTMLButtonElement>("#next")!.disabled).toBe(false);
  });
  it("locked steps are announced as locked", async () => {
    await reset();
    const locked = $$("button.stepbtn[disabled]");
    expect(locked.length).toBeGreaterThan(0);
    for (const b of locked) expect(b.textContent).toContain("(locked)");
    await audit("locked steps");
  });
});

describe("structure and gates", () => {
  it("has a skip link, one h1, one main landmark and a labelled step list", () => {
    expect($('a.skip[href="#main"]')).not.toBeNull();
    expect($$("h1")).toHaveLength(1);
    expect($$("main")).toHaveLength(1);
    expect($("ol.steps")?.getAttribute("aria-label")).toBe("Journey steps");
  });
  it("marks the current step with aria-current", () => {
    expect($$("button.stepbtn[aria-current=step]")).toHaveLength(1);
  });
  it("gates explain themselves in words, not only by disabling", async () => {
    const nextBtn = $<HTMLButtonElement>("#next")!;
    expect(nextBtn.disabled).toBe(true);
    expect(gate()).toContain("To continue:");
  });
  it("every radio group is a fieldset with a legend, and every control has a name", () => {
    for (const g of $$("fieldset.radios")) expect(g.querySelector("legend")?.textContent?.length).toBeGreaterThan(0);
    for (const c of $$("input, select, textarea")) {
      const named = c.getAttribute("aria-label") || (c.id && document.querySelector(`label[for="${c.id}"]`)) || c.closest("label");
      expect(named, c.outerHTML).toBeTruthy();
    }
  });
});

describe("the audit itself", () => {
  it("detects real violations, so a clean run is meaningful", async () => {
    const bad = document.createElement("section");
    bad.id = "axe-probe";
    bad.innerHTML = '<img src="a.png"><input type="text"><button></button>';
    document.body.append(bad);
    const res = await axe.run(bad, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } });
    bad.remove();
    expect(res.violations.map((v) => v.id).sort()).toEqual(expect.arrayContaining(["button-name", "image-alt", "label"]));
  });
});
