import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const verdict = (page: Page) => page.locator("#answer .verdict");
async function type(page: Page, boxes: Partial<Record<string, string>>) { for (const [id, text = ""] of Object.entries(boxes)) await page.locator(`#${id}`).fill(text); }
const axe = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`);

test("opens with a question, who made it, and an example that's 20% ahead and still inconclusive", async ({ page }) => {
  await page.goto("./your-test/");
  await expect(page).toHaveTitle("ProductFoundry: Did your new ad win, or was it luck?");
  await expect(h1(page)).toHaveText("Did your new ad win, or was it luck?");
  await expect(page.locator(".top .made-up")).toHaveText("By Jesse Liebman. The example is made up.");
  await expect(page.locator("main")).toContainText("Test still running? Wait until it ends.");
  await expect(verdict(page)).toHaveText("Inconclusive.");
  await expect(page.locator("#answer")).toContainText("20% better");
  await expect(page.locator("#answer")).toContainText("from 5.1 fewer to 17 more");
  await expect(page.locator("#size .halves b")).toHaveText(["9,097", "5"]);
  await expect(page.locator("main")).toContainText("Nothing you type is sent or saved.");
  // What it says about luck, both ways and the split is one press away, and stays open while somebody types.
  const range = page.getByText("from 5.1 fewer to 17 more"), trust = page.locator("#sure > div");
  await expect(range).toBeHidden();
  await page.locator("#sure summary").click();
  await expect(range).toBeVisible();
  for (const said of ["Don't run it longer just until something wins.", "about 5 times in 100", "Stopping early", "for better and worse", "about the same number of people"]) await expect(trust).toContainText(said);
  await type(page, { newActs: "110" });
  await expect(trust).toBeVisible();
  await type(page, { newActs: "" }); await type(page, { newActs: "110" });
  await expect(trust).toBeVisible();
});

test("gives each answer as somebody types", async ({ page }) => {
  await page.goto("./your-test/");
  for (const [boxes, said, next] of [
    [{ newActs: "110" }, "It won.", "Use the new ad, if it's worth it."],
    [{ oldActs: "110", newActs: "60" }, "It lost.", "Keep the old ad."],
    [{ oldActs: "60" }, "Inconclusive.", "Keep the old ad."],
    [{ newActs: "9" }, "It lost.", "Keep the old ad."],
    [{ oldActs: "12" }, "Too few to say.", "Keep the old ad for now."],
    [{ newPeople: "2,400", newActs: "90" }, "Check the split first.", "Don't trust this result yet."],
  ] as [Record<string, string>, string, string][]) {
    await type(page, boxes);
    await expect(verdict(page)).toHaveText(said);
    await expect(page.locator("#answer .act-on")).toHaveText(next);
  }
});

test("says what's wrong under the box, and never shows half an answer", async ({ page }) => {
  await page.goto("./your-test/");
  for (const [id, bad, what] of [["oldActs", "", "Type a number."], ["oldActs", "abc", "Use only a number, like 1,000."], ["oldActs", "-4", "Use a number above zero."], ["newPeople", "0", "Use a number above zero."], ["newPeople", "10.5", "Use a whole number."], ["newActs", "2,001", "That's more than saw it."], ["oldPeople", "99999999999999999999", "Use 1,000,000,000 or less."],
    ["rate", "1000", "Everybody does it already, so there's nothing to gain."], ["gain", "3,300", "That's everybody, or more. Use a smaller gain."], ["aWeek", "", "Type a number."]] as const) {
    const box = page.locator(`#${id}`), was = await box.inputValue(), problem = (id.startsWith("old") ? "Old ad: " : id.startsWith("new") ? "New ad: " : "") + what;
    await box.fill(bad);
    await expect(page.locator(`#${id}-wrong`)).toHaveText(problem);
    await expect(box).toHaveAttribute("aria-invalid", "true");
    await expect(box).toHaveAccessibleDescription(problem);
    await expect(page.locator(["rate", "gain", "aWeek"].includes(id) ? "#size .halves" : "#answer .told")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(/NaN|Infinity|undefined/);
    await box.fill(was);
    await expect(box).not.toHaveAttribute("aria-invalid");
    await expect(page.locator(".wrong:not(:empty)")).toHaveCount(0);
  }
});

test("gets one and many right: 1 week out loud, and one number or two to fix", async ({ page }) => {
  await page.goto("./your-test/");
  await type(page, { aWeek: "100,000" });
  await expect(page.locator("[role=status]")).toHaveText("9,097 people for each ad. 1 week.");
  await type(page, { oldActs: "" });
  await expect(page.locator("#answer")).toHaveText("Fix the red box to see the answer.");
  await type(page, { newActs: "x" });
  await expect(page.locator("#answer")).toHaveText("Fix the red boxes to see the answer.");
});

test("says when a test would be too long", async ({ page }) => {
  await page.goto("./your-test/");
  await expect(page.locator("#size .told")).toHaveCount(0);
  await type(page, { gain: "10%" });
  await expect(page.locator("#size .halves b")).toHaveText(["53,209", "27"]);
  await expect(page.locator("#size .told")).toContainText("That's a long test. Try a bigger change");
});

test("works from the keyboard, keeps the cursor, and reads the answer out once", async ({ page }) => {
  await page.goto("./your-test/");
  await page.evaluate(() => { const w = window as unknown as { heard: string[] }; w.heard = []; const live = document.querySelector("[role=status]")!; new MutationObserver(() => w.heard.push(live.textContent!)).observe(live, { childList: true }); });
  await page.locator("#oldPeople").focus();
  for (const id of ["newPeople", "oldActs", "newActs"]) { await page.keyboard.press("Tab"); await expect(page.locator(`#${id}`)).toBeFocused(); }
  await page.keyboard.press("Home"); await page.keyboard.press("Delete"); await page.keyboard.type("9");
  await expect(page.locator("#newActs")).toBeFocused();
  await expect(page.locator("#newActs")).toHaveValue("92");
  expect(await page.locator("#newActs").evaluate((e: HTMLInputElement) => e.selectionStart)).toBe(1);
  await expect(page.locator("[role=status]")).toHaveText("It won. 53% better. Luck rarely does that. Use the new ad, if it's worth it.");
  expect(await page.evaluate(() => (window as unknown as { heard: string[] }).heard.length)).toBe(1);
  await page.keyboard.press("Tab"); await expect(page.locator("#sure summary")).toBeFocused();
  await page.keyboard.press("Enter"); await expect(page.locator("#sure > div")).toBeVisible();
  await page.keyboard.press("Tab"); await expect(page.locator("#plan > summary")).toBeFocused();
  for (const id of ["rate", "gain", "aWeek", "demo"]) { await page.keyboard.press("Tab"); await expect(page.locator(`#${id}`)).toBeFocused(); }
  await page.keyboard.press("Enter");
  await expect(h1(page)).toHaveText("What does our best ad say?");
});

test("the end of the demo links to it, and Back keeps your place", async ({ page }) => {
  await page.goto("./");
  for (const id of ["#s-words", "#turn", "#check", "#next", "#t-deadline", "#out", "#next", "#p-you", "#w-twins", "#next", "#own-end"]) await page.locator(id).click();
  await expect(h1(page)).toHaveText("Did your new ad win, or was it luck?");
  await page.goBack();
  await expect(h1(page)).toHaveText("Here's what you'd propose.");
});

for (const width of [320, 345, 768, 1440])
  test(`your own test passes axe, fits and stays on the site, at ${width}px`, async ({ page }) => {
    const out: string[] = [];
    page.on("request", (r) => { if (!r.url().startsWith("http://127.0.0.1")) out.push(r.url()); });
    await page.setViewportSize({ width, height: 740 });
    await page.goto("./your-test/");
    await expect(page.locator(".top .made-up")).toBeInViewport({ ratio: 1 });
    if (width < 701) await page.locator("#plan > summary").click();
    // The example, a problem in every box, and the biggest numbers there are.
    for (const boxes of [{}, { oldPeople: "", oldActs: "x", newPeople: "1.5", newActs: "9999999999", rate: "1000", gain: "", aWeek: "4,5" }, { oldPeople: "1,000,000,000", oldActs: "500,000,000", newPeople: "1,000,000,000", newActs: "500,100,000", rate: "0.01", gain: "2", aWeek: "1" }, { gain: "9", newActs: "400,000,000", rate: "0.05" }]) {
      await type(page, boxes);
      expect(await axe(page)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      expect(await page.locator("#size .halves p").evaluateAll((all) => all.every((e) => e.scrollWidth <= e.clientWidth + 1))).toBe(true);
    }
    expect(out).toEqual([]);
  });

const SPLIT = { newPeople: "2,400", newActs: "90" }, WRONG = { oldPeople: "", oldActs: "x", newPeople: "1.5", newActs: "9999999999", rate: "1000", gain: "", aWeek: "4,5" };
const HUGE = { oldPeople: "1,000,000,000", oldActs: "500,000,000", newPeople: "1,000,000,000", newActs: "500,100,000", rate: "0.01", gain: "2", aWeek: "1,000,000,000" };
const spot = (page: Page, at: string) => page.locator(at).first().evaluate((e) => { const b = e.getBoundingClientRect(); return { top: b.top + scrollY, bottom: b.bottom + scrollY }; });

/** Every piece of text on the page that takes more than one line. */
const wrapped = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("#app :is(h1, h2, p, label, summary, a, span)")].filter((e) => { if (e.children.length || !e.textContent || !e.checkVisibility() || e.closest(".sr")) return false; const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().height > parseFloat(getComputedStyle(e).fontSize) * 1.9; }).map((e) => e.innerText));

// 345 by 650 is what a common Android phone has left once the browser takes its share.
for (const width of [345, 360, 390, 412])
  test(`a phone opens on the tool, and no line of text wraps, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 650 });
    await page.goto("./your-test/");
    await page.evaluate(() => document.fonts.ready);
    expect((await spot(page, "#oldPeople")).top).toBeLessThanOrEqual(240);
    await expect(page.locator("main details[open]")).toHaveCount(0);
    for (const boxes of [{}, { newActs: "110" }, { oldActs: "110", newActs: "60" }, { oldActs: "60" }, { newActs: "300", oldActs: "0" }, { oldActs: "5", newActs: "7" }, SPLIT, { newActs: "2,001" }, { newPeople: "9999999999" }, { oldPeople: "1,000,000,000", oldActs: "500,000,000", newPeople: "1,000,000,000", newActs: "500,100,000" }]) {
      await type(page, boxes);
      expect(await wrapped(page)).toEqual([]);
      for (const at of ["#newActs", ...((await page.locator(".wrong:not(:empty)").count()) ? [] : ["#answer .verdict", "#answer .act-on", "#sure summary"]), "#plan > summary"]) await expect(page.locator(at)).toBeInViewport({ ratio: 1 });
    }
    await page.goto("./your-test/");
    // Little more than one screen, and few words. The next test is one press away, and its lines don't wrap either.
    const [height, words] = await page.evaluate(() => [document.documentElement.scrollHeight, document.querySelector("main")!.innerText.split(/\s+/).filter(Boolean).length]);
    expect(height).toBeLessThanOrEqual(720);
    expect(words).toBeLessThanOrEqual(75);
    await page.locator("#plan > summary").click();
    await expect(page.locator("#rate")).toBeVisible();
    expect(await wrapped(page)).toEqual([]);
  });

/** Text 30% bigger, the way a phone's own text setting does it: the words grow and the screen doesn't. */
const grow = (page: Page) => page.evaluate(() => { const all = [...document.querySelectorAll<HTMLElement>("#app *")].map((e) => [e, parseFloat(getComputedStyle(e).fontSize)] as const); for (const [e, size] of all) e.style.setProperty("font-size", `${size * 1.3}px`, "important"); });
/** Anything wider than the page, or than the box it's in. */
const spills = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("#app *")].filter((e) => { const b = e.getBoundingClientRect(); return e.checkVisibility() && !e.closest(".sr, .skip") && (b.right > document.documentElement.clientWidth + 1 || b.left < -1 || (getComputedStyle(e).display !== "inline" && e.scrollWidth > e.clientWidth + 1)); }).map((e) => e.id || e.className || e.tagName));

for (const width of [320, 360, 412]) for (const large of [false, true])
  test(`nothing is cut off and the rows stay level, at ${width}px${large ? " with large text" : ""}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    for (const boxes of [{}, SPLIT, { oldPeople: "1,000,000", newPeople: "1,000,000", oldActs: "40,000", newActs: "41,000" }, WRONG, HUGE]) {
      await page.goto("./your-test/");
      await page.locator("#plan > summary").click();
      await type(page, boxes);
      if (large) await grow(page);
      // With large text, a number past 100 million scrolls inside its box, because shrinking it to fit would make it too small to read.
      const long = large ? await page.locator("main input").evaluateAll((all) => (all as HTMLInputElement[]).filter((e) => e.value.replace(/\D/g, "").length > 8).map((e) => e.id)) : [];
      expect((await spills(page)).filter((id) => !long.includes(id))).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      for (const [a, b] of [["#oldPeople", "#newPeople"], ["#oldActs", "#newActs"]] as const) expect((await spot(page, a)).top).toBeCloseTo((await spot(page, b)).top, 0);
    }
  });
