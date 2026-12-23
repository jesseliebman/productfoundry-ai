import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { scenario as sc } from "../src/data/scenario";
import { aiRecommendation, STEPS } from "../src/core/flow";

/**
 * Real-browser tests of the production build: the keyboard journey, the downloaded record,
 * axe with colour contrast, reflow, and that nothing leaves the page.
 */
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const framing = sc.framings[0]!;
const rec = aiRecommendation(framing.id, sc)!;
const other = sc.options.find((o) => o.id !== rec.optionId)!;
const evidenceFor = (f: typeof framing) => f.supports.filter((id) => sc.statements.find((s) => s.id === id)!.kind === "evidence");

/** Presses a key on a focused control: proof it works without a mouse. */
async function press(page: Page, selector: string, key = "Space") {
  const c = page.locator(selector);
  await c.focus();
  await expect(c).toBeFocused();
  await page.keyboard.press(key);
}
const gate = (page: Page) => page.locator(".gate");
const heading = (page: Page) => page.locator("#step-heading");

async function classifyAll(page: Page) {
  for (const st of sc.statements) await press(page, `#cls-${st.id}-${st.kind}`);
}
async function goNext(page: Page, n: number) {
  await press(page, "#next", "Enter");
  await expect(heading(page)).toHaveText(`Step ${n}: ${STEPS[n - 1]}`);
  await expect(heading(page)).toBeFocused();
}
async function defineProblem(page: Page) {
  await press(page, `#adopt-${framing.id}`, "Enter");
  for (const id of evidenceFor(framing).slice(0, 3)) await press(page, `#cite-${id}`);
  await page.locator("#problem-why").fill("These cited observations are the strongest evidence we have.");
}

test.beforeEach(async ({ page }) => {
  await page.goto("./");
});

test.describe("the whole journey, by keyboard", () => {
  test("six steps, a modified and a rejected requirement, an exported record that traces back", async ({ page }) => {
    // 1 Frame
    await expect(heading(page)).toHaveText(`Step 1: ${STEPS[0]}`);
    await expect(page.locator("#next")).toBeDisabled();
    await expect(gate(page)).toContainText("To continue:");
    await classifyAll(page);
    await goNext(page, 2);

    // 2 Define
    await defineProblem(page);
    await goNext(page, 3);

    // 3 Decide: the AI's recommendation is shown and followed
    await expect(page.locator("body")).toContainText("Rule: highest fit, then lower effort.");
    await press(page, `#choose-${rec.optionId}`, "Enter");
    await page.locator("#decision-why").fill("The recommendation fits our problem and the effort is reasonable.");
    for (const id of await page.locator('input[id^="disp-"][id$="-validate"]').evaluateAll((l) => l.map((e) => e.id))) await press(page, `#${id}`);
    await goNext(page, 4);

    // 4 Specify: accept one, modify one, reject one, each with its required reason
    const reqs = sc.options.find((o) => o.id === rec.optionId)!.requirements;
    await press(page, `#rv-${reqs[0]!.id}-accepted`);
    await press(page, `#rv-${reqs[1]!.id}-modified`);
    await expect(page.locator("#next")).toBeDisabled();
    await page.locator(`#rt-${reqs[1]!.id}`).fill("Show the group plan to everyone, with the owner named.");
    await page.locator(`#rr-${reqs[1]!.id}`).fill("Owner needs to be visible.");
    await press(page, `#rv-${reqs[2]!.id}-rejected`);
    await page.locator(`#rr-${reqs[2]!.id}`).fill("Out of scope for this release.");
    await goNext(page, 5);

    // 5 Prototype: it exists, and the visitor verifies every criterion
    await expect(page.getByRole("group", { name: "Interactive prototype" })).toBeVisible();
    for (const id of await page.locator('input[id^="ver-"]').evaluateAll((l) => l.map((e) => e.id))) await press(page, `#${id}`);
    await goNext(page, 6);

    // 6 Validate: risks, then the export
    for (const id of await page.locator('input[id^="risk-"][id$="-mitigate"]').evaluateAll((l) => l.map((e) => e.id))) await press(page, `#${id}`);
    await press(page, "#export", "Enter");
    const md = page.locator("pre.md");
    await expect(md).toContainText("Traceability");
    await expect(md).toContainText("Owner needs to be visible.");
    await expect(md).toContainText("Out of scope for this release.");

    // The downloaded file is the same record
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Download \.md/ }).click()]);
    expect(file.suggestedFilename()).toMatch(/\.md$/);
    const text = readFileSync((await file.path())!, "utf8");
    expect(text).toContain("Traceability");
    expect(text).toContain("Show the group plan to everyone, with the owner named.");
  });

  test("overriding the AI needs a real rationale, and the record says it was an override", async ({ page }) => {
    await classifyAll(page);
    await goNext(page, 2);
    await defineProblem(page);
    await goNext(page, 3);
    await press(page, `#choose-${other.id}`, "Enter");
    await expect(page.locator("body")).toContainText("Overrode the AI recommendation");
    await page.locator("#decision-why").fill("too short");
    await expect(page.locator("#next")).toBeDisabled();
    await page.locator("#decision-why").fill("I am overriding because reach matters more to us than effort right now.");
    for (const id of await page.locator('input[id^="disp-"][id$="-validate"]').evaluateAll((l) => l.map((e) => e.id))) await press(page, `#${id}`);
    await expect(page.locator("#next")).toBeEnabled();
  });

  test("a locked step cannot be reached by clicking the step list; Reset starts over", async ({ page }) => {
    const locked = page.locator("button.stepbtn[disabled]");
    expect(await locked.count()).toBeGreaterThan(0);
    await classifyAll(page);
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(heading(page)).toHaveText(`Step 1: ${STEPS[0]}`);
    await expect(page.locator("input:checked")).toHaveCount(0);
  });

  test("typing in a text field keeps focus through the re-render", async ({ page }) => {
    await classifyAll(page);
    await goNext(page, 2);
    await page.locator(`#adopt-${framing.id}`).click();
    const box = page.locator("#problem-why");
    await box.click();
    await page.keyboard.type("keeps my place while I type");
    await expect(box).toBeFocused();
    await expect(box).toHaveValue("keeps my place while I type");
  });
});

test.describe("accessibility in a real browser, including colour contrast", () => {
  async function audit(page: Page) {
    const r = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(r.violations.map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
  }
  test("axe on every step, with the AI differing from the visitor and an override", async ({ page }) => {
    await audit(page); // step 1, empty
    await classifyAll(page);
    await press(page, `#cls-S05-evidence`); // S05 is the deliberately mis-suggested statement
    await audit(page);
    await goNext(page, 2);
    await audit(page);
    await defineProblem(page);
    await audit(page);
    await goNext(page, 3);
    await audit(page);
    await press(page, `#choose-${other.id}`, "Enter");
    await page.locator("#decision-why").fill("short");
    await audit(page); // override banner, rationale too short
    await press(page, `#choose-${rec.optionId}`, "Enter");
    await page.locator("#decision-why").fill("The recommendation fits our problem and the effort is reasonable.");
    for (const id of await page.locator('input[id^="disp-"][id$="-validate"]').evaluateAll((l) => l.map((e) => e.id))) await press(page, `#${id}`);
    await goNext(page, 4);
    const reqs = sc.options.find((o) => o.id === rec.optionId)!.requirements;
    await press(page, `#rv-${reqs[1]!.id}-modified`);
    await audit(page);
    await press(page, `#rv-${reqs[0]!.id}-accepted`);
    await page.locator(`#rt-${reqs[1]!.id}`).fill("Show the group plan to everyone, with the owner named.");
    await page.locator(`#rr-${reqs[1]!.id}`).fill("Owner needs to be visible.");
    await press(page, `#rv-${reqs[2]!.id}-rejected`);
    await page.locator(`#rr-${reqs[2]!.id}`).fill("Out of scope for this release.");
    await goNext(page, 5);
    await audit(page);
    for (const id of await page.locator('input[id^="ver-"]').evaluateAll((l) => l.map((e) => e.id))) await press(page, `#${id}`);
    await goNext(page, 6);
    await audit(page);
    for (const id of await page.locator('input[id^="risk-"][id$="-mitigate"]').evaluateAll((l) => l.map((e) => e.id))) await press(page, `#${id}`);
    await press(page, "#export", "Enter");
    await expect(page.locator("pre.md")).toBeVisible();
    await audit(page);
  });
});

test.describe("reflow", () => {
  for (const width of [320, 375]) {
    test(`no horizontal page scroll at ${width}px on any step`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("./");
      const check = async (label: string) => {
        const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        const wide = sw <= cw ? [] : await page.evaluate((limit) => [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > limit + 0.5).slice(0, 6).map((e) => `${e.tagName.toLowerCase()}.${e.className} right=${Math.round(e.getBoundingClientRect().right)}`), cw);
        expect(sw, `${label} at ${width}px; wider than the screen: ${wide.join(" | ")}`).toBeLessThanOrEqual(cw);
      };
      await check("step 1");
      await classifyAll(page);
      await goNext(page, 2);
      await check("step 2");
      await defineProblem(page);
      await goNext(page, 3);
      await check("step 3");
      await press(page, `#choose-${rec.optionId}`, "Enter");
      await page.locator("#decision-why").fill("The recommendation fits our problem and the effort is reasonable.");
      for (const id of await page.locator('input[id^="disp-"][id$="-validate"]').evaluateAll((l) => l.map((e) => e.id))) await press(page, `#${id}`);
      await goNext(page, 4);
      await check("step 4");
      const reqs = sc.options.find((o) => o.id === rec.optionId)!.requirements;
      for (const r of reqs) await press(page, `#rv-${r.id}-accepted`);
      await goNext(page, 5);
      await check("step 5");
      for (const id of await page.locator('input[id^="ver-"]').evaluateAll((l) => l.map((e) => e.id))) await press(page, `#${id}`);
      await goNext(page, 6);
      await check("step 6");
    });
  }
});

test.describe("privacy and safety", () => {
  test("makes no requests beyond the app's own files, and stores nothing", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (r) => {
      const u = new URL(r.url());
      if (u.hostname !== "127.0.0.1" && u.protocol.startsWith("http")) external.push(r.url());
    });
    await page.goto("./");
    await classifyAll(page);
    await goNext(page, 2);
    await defineProblem(page);
    expect(external).toEqual([]);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0);
  });

  test("markup typed into a field is shown as text, never run", async ({ page }) => {
    await classifyAll(page);
    await goNext(page, 2);
    await page.locator(`#adopt-${framing.id}`).click();
    await page.locator("#problem-text").fill('<img src=x onerror="window.__pwned=1">hello');
    await expect(page.locator("#app img")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
  });
});
