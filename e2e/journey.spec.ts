import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Locator } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const PATH = [["#s-words", "#turn", "#check"], ["#t-deadline", "#out"], ["#p-you", "#w-twins"]];
async function walk(page: Page, path = PATH, each?: () => Promise<void>) {
  for (const step of path) { await each?.(); for (const c of step) { await page.locator(c).click(); await each?.(); } await page.locator("#next").click(); }
  await each?.();
}

test("a first-time visitor gets from the sheet to a proposal they can save", async ({ page }) => {
  await expect(page.locator("#next")).toBeHidden();
  await walk(page);
  await expect(page.locator("#plan")).toContainText("Test this: say “you” in the headline.");
  await expect(page.locator("#older, .mine, #all")).toHaveCount(0);
  const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#save").click()]);
  const saved = readFileSync(await file.path(), "utf8");
  expect(saved).toContain("# Test this: say “you” in the headline");
  expect(saved).toContain("You: the trend and the reason. The trend is not the one the AI picked.");
  expect(saved).toContain("The app: first ad, test size, pass mark.");
  await expect(page.locator(".who-chose li")).toHaveCount(3);
  await expect(page.locator("#built")).toHaveAttribute("href", /stories\/best-ad\/$/);
});

test("the first pass finds what the sheet didn't say", async ({ page }) => {
  await page.locator("#s-words").click();
  await expect(page.locator(".told")).toContainText("Good start.");
  await expect(page.locator(".fields")).toHaveCount(0);
  await page.locator("#turn").click();
  await expect(page.locator(".fields")).toContainText("74 characters");
  await expect(page.locator("#next")).toBeHidden();
  await page.locator("#check").click();
  await expect(h1(page)).toHaveText("The sheet said all 14 were live.");
  await expect(page.locator(".found section")).toHaveCount(3);
  await expect(page.locator(".found")).toContainText("Tea class");
});

test("taking out the best ad turns the deadline result around", async ({ page }) => {
  await walk(page, PATH.slice(0, 1));
  await page.locator("#t-deadline").click();
  await expect(page.locator(".halves")).toContainText("37");
  await expect(page.locator(".bars li")).toHaveCount(12);
  await page.locator("#out").click();
  await expect(page.locator(".halves")).toContainText("14");
  await expect(page.locator(".told")).toContainText("It falls apart.");
  await expect(page.locator(".bars li")).toHaveCount(11);
});

test("nobody gets past Ask it without taking out Holiday pies", async ({ page }) => {
  await walk(page, PATH.slice(0, 1));
  const fill = (c: string) => page.locator(c).evaluate((e) => getComputedStyle(e).backgroundColor);
  await page.locator("#t-you").click();
  await expect(page.locator("#next")).toBeHidden();
  await expect(page.locator("#hint")).toHaveText("Take out Holiday pies first.");
  await expect(page.locator(".progress button").nth(2)).toBeDisabled();
  expect(await fill("#out")).toBe("rgb(18, 56, 43)");
  expect(await fill("#t-you")).not.toBe("rgb(18, 56, 43)");
  await page.reload();
  await expect(page.locator("#next")).toBeHidden();
  await page.locator("#out").click();
  await expect(page.locator("#next")).toBeVisible();
  await expect(page.locator(".chart")).toContainText("96 of 276 signups");
  // Somebody who only asks about "you" is told where to see one fall apart.
  await expect(page.locator(".chart")).toContainText("Now ask about ads with a deadline. That one falls apart.");
  // Once is enough, even after a reload with it back in.
  await page.locator("#out").click(); await expect(page.locator("#next")).toBeVisible();
  await page.reload(); await expect(page.locator("#next")).toBeVisible();
});

test("agreeing with the AI takes one press for the reason, and every reason is in view", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  await walk(page, PATH.slice(0, 2));
  await page.locator("#p-deadline").click();
  await expect(page.locator("#why-h")).toHaveText("You agreed with the AI. Why?");
  for (const r of await page.locator(".reason").all()) await expect(r).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#next")).toBeHidden();
  await page.locator("#w-average").click();
  await expect(page.locator("#next")).toBeVisible();
});

test("each verdict folds the rest away, and it stays open once opened", async ({ page }) => {
  await walk(page, PATH.slice(0, 2));
  await page.locator("#p-you").click();
  const more = page.getByText("1 time in 330");
  await expect(more).toBeHidden();
  await page.getByText("How sure is this?").click();
  await expect(more).toBeVisible();
  await page.locator("#w-twins").click();
  await expect(more).toBeVisible();
});

test("the proposal is short on a phone, and a rating says it can't run yet", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  await walk(page, PATH.slice(0, 2));
  for (const [t, why] of ["you", "deadline", "rating"].flatMap((t) => [[t, "average"], [t, "hunch"]] as const)) {
    await page.locator(`#p-${t}`).click(); await page.locator(`#w-${why}`).click(); await page.locator("#next").click();
    await expect(page.locator("#plan details[open]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollHeight), `${t}, ${why}`).toBeLessThan(1720);
    // The links to the other two apps are one line each, with nothing sticking out.
    for (const width of [345, 320]) { await page.setViewportSize({ width, height: 740 }); for (const a of await page.locator(".onward .go").all()) expect(await a.evaluate((e) => [e.clientHeight <= 56, e.scrollWidth <= e.clientWidth + 1])).toEqual([true, true]); }
    await page.setViewportSize({ width: 345, height: 740 });
    if (t === "rating") await expect(page.locator(".needs")).toContainText("This can't run until somebody has a real rating and legal has checked it.");
    await page.locator("#again").click();
  }
});

test("agreeing with the AI is allowed, and the proposal says the numbers don't back it", async ({ page }) => {
  await walk(page, [...PATH.slice(0, 2), ["#p-deadline", "#w-hunch"]]);
  await expect(page.locator(".in")).toContainText("the numbers don't back it");
  await expect(page.locator("#plan")).toContainText("No fact is behind this yet.");
  await expect(page.locator("#plan")).toContainText("No gain we can show.");
});

for (const [trait, why] of [["you", "twins"], ["you", "average"], ["deadline", "hunch"], ["rating", "average"]] as const)
  test(`the saved plan says everything the screen does: ${trait}, ${why}`, async ({ page }) => {
    await walk(page, [...PATH.slice(0, 2), [`#p-${trait}`, `#w-${why}`]]);
    const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#save").click()]);
    const saved = readFileSync(await file.path(), "utf8");
    const screen = await page.locator(".in > .sub, #plan p, #plan li").allTextContents();
    expect(screen.length).toBeGreaterThan(15);
    for (const line of screen) expect(saved).toContain(line);
  });

test("the page says how often luck would do it, and sets the rule before the test", async ({ page }) => {
  await walk(page, PATH.slice(0, 1));
  for (const [t, odds] of [["you", "1 time in 330"], ["deadline", "40 times in 100"], ["rating", "1 time in 165"]] as const) {
    await page.locator(`#t-${t}`).click();
    if (t === "you") await page.locator("#out").click();
    await expect(page.locator(".told")).toContainText(odds);
  }
  await page.locator("#next").click();
  await page.locator("#p-you").click(); await page.locator("#w-twins").click(); await page.locator("#next").click();
  await expect(page.locator("#plan")).toContainText("Show each version to 25,000 people");
  await expect(page.locator("#plan")).toContainText("That takes 4 weeks.");
  await expect(page.locator(".rules li")).toHaveText([/^At least 50 more people clicked: it won\./, /^At least 50 fewer: it lost\./, /^In between: inconclusive\..*Don't run it longer just until something wins\./]);
  for (const li of await page.locator(".rules li").all()) await expect(li).toBeVisible();
  await expect(page.getByText("look once, at the end")).toBeHidden();
  await page.locator("#f-check summary").click();
  await expect(page.getByText("look once, at the end")).toBeVisible();
  await expect(page.locator("#f-check")).toContainText("more than about 740 apart");
  await expect(page.locator("#plan")).toContainText("Maybe 5 to 135 more signups.");
});

test("a reload keeps your place, and a shared link opens the same step without calling it yours", async ({ page, context }) => {
  await walk(page);
  await page.reload();
  await expect(h1(page)).toHaveText("Here's what you'd propose.");
  await page.goBack();
  await expect(h1(page)).toHaveText("Which trend would you test first?");
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(h1(other)).toHaveText("Which trend would you test first?");
  await expect(other.locator(".from-link")).toContainText("The choices here came with the link.");
  await expect(other.locator("#p-you")).toHaveText("Picked in the link");
  await other.locator("#next").click();
  await expect(h1(other)).toHaveText("Here's what the link proposes.");
  await expect(other.locator(".who-chose")).toContainText("The link: the trend and the reason.");
  await expect(other.locator("main")).not.toContainText(/You picked|You agreed|You:/);
  // Still the link's after a reload, and yours once you pick a reason.
  await other.reload();
  await expect(h1(other)).toHaveText("Here's what the link proposes.");
  await other.goBack();
  await other.locator("#w-hunch").click();
  await expect(other.locator(".from-link")).toHaveCount(0);
  await expect(other.locator("#p-you")).toHaveText("You picked this");
  await other.locator("#next").click();
  await expect(h1(other)).toHaveText("Here's what you'd propose.");
  // Or start with nothing picked.
  const third = await context.newPage();
  await third.goto(page.url());
  await third.locator("#mine").click();
  await expect(h1(third)).toHaveText("What does our best ad say?");
  await expect(third.locator("[aria-pressed=true], .from-link")).toHaveCount(0);
});

for (const width of [320, 345, 1440]) test(`a shared link fits and is accessible at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 740 });
  for (const [step, heading] of [["first", "Which trend would you test first?"], ["plan", "Here's what the link proposes."]]) {
    await page.goto("about:blank");
    await page.goto(`./#${step}?start=words&read=1&checked=1&trait=deadline&out=1&tried=1&pick=deadline&why=hunch`);
    await expect(h1(page)).toHaveText(heading!);
    await expect(page.locator(".from-link")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test("the whole journey works from the keyboard", async ({ page }) => {
  for (const c of [...PATH.flatMap((step) => [...step, "#next"])]) {
    await page.locator(c).focus();
    await expect(page.locator(c)).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await expect(h1(page)).toBeFocused();
  await expect(h1(page)).toHaveText("Here's what you'd propose.");
});

for (const width of [320, 375, 390, 768, 1280])
  test(`every state passes axe and fits, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await walk(page, PATH, async () => {
      expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
    const unfold = () => page.locator("#plan details").evaluateAll((all) => all.forEach((d) => d.setAttribute("open", "")));
    await unfold();
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // The other two proposals say different things, so they're checked too.
    for (const [t, why] of [["deadline", "hunch"], ["rating", "average"]]) {
      await page.locator("#again").click(); await page.locator(`#p-${t}`).click(); await page.locator(`#w-${why}`).click(); await page.locator("#next").click(); await unfold();
      expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
    await page.locator(".progress button").nth(1).click();
    await page.locator("#each-s").click();
    await page.locator("#all-s").click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

for (const [width, height] of [[1280, 720], [390, 844], [375, 667]] as const)
  test(`what a press did is on the screen, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.locator("#s-sort").click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 });
    await page.locator("#turn").click(); await expect(page.locator("#check")).toBeInViewport({ ratio: 1 });
    await page.locator("#check").click(); await expect(h1(page)).toBeInViewport({ ratio: 1 }); await expect(h1(page)).toBeFocused(); await expect(page.locator(".found section").first()).toBeInViewport({ ratio: 1 });
    await page.locator("#next").click();
    for (const t of ["you", "deadline", "rating"]) { await page.locator(`#t-${t}`).click(); await expect(page.locator(".halves")).toBeInViewport({ ratio: 1 }); await expect(page.locator("#out")).toBeInViewport({ ratio: 1 }); }
    await page.locator("#out").click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 });
    for (const t of ["you", "deadline", "rating"]) { await page.locator(`#t-${t}`).click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 }); }
    await page.locator("#next").click();
    for (const t of ["rating", "deadline", "you"]) { await page.locator(`#p-${t}`).click(); await expect(page.locator(".why")).toBeInViewport({ ratio: 1 }); }
  });

test("nothing leaves the page", async ({ page }) => {
  const out: string[] = [];
  page.on("request", (r) => { if (!r.url().startsWith("http://127.0.0.1") && !r.url().startsWith("blob:")) out.push(r.url()); });
  await page.reload();
  await walk(page);
  expect(out).toEqual([]);
});

test("the first step is one page, and Back goes through its parts", async ({ page }) => {
  await expect(page.locator("#back")).toBeHidden();
  await page.locator("#s-sort").click();
  // Choosing comes before being graded, and the grade leads the next screen.
  await expect(page.locator(".told")).toContainText("You'd know which ad won, not why.");
  await expect(h1(page)).toBeFocused();
  await page.locator("#turn").click(); await expect(h1(page)).toHaveText("Now it's text.");
  await page.locator("#check").click(); await expect(page.locator(".sub")).toHaveText("5 had a problem, and nobody knew.");
  await page.reload(); await expect(h1(page)).toHaveText("The sheet said all 14 were live.");
  for (const said of ["Now it's text.", "Right now it's only an image.", "What does our best ad say?"]) { await page.locator("#back").click(); await expect(h1(page)).toHaveText(said); }
  await expect(page.locator("#back")).toBeHidden();
  await expect(page.locator(".told")).toHaveCount(0);
});

test("an old link to the first pass opens the first step, with its choice kept", async ({ page }) => {
  await page.goto("about:blank"); await page.goto("./#check?start=words");
  await expect(h1(page)).toHaveText("Right now it's only an image.");
});

test("four steps, each named on a phone, and no screen is a wall of text", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  await expect(page.locator(".progress .name")).toHaveText(["The sheet", "Ask it", "Pick one", "The test"]);
  for (const n of await page.locator(".progress .name").all()) await expect(n).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".by")).toHaveText("A demo by Jesse Liebman. It puts what ads say next to how they did. How I made it");
  await page.evaluate(() => document.fonts.ready);
  // The proposal has a limit of its own, above. The frame's words count too.
  await walk(page, PATH, async () => {
    if (await page.locator("#plan").count()) return;
    const [w, h] = await page.evaluate(() => [document.body.innerText.split(/\s+/).filter(Boolean).length, document.documentElement.scrollHeight]);
    expect(w).toBeLessThanOrEqual(170); expect(h).toBeLessThanOrEqual(1200);
  });
});

for (const width of [320, 345, 768, 1280])
  test(`each button to another app is one line at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 }); await walk(page);
    const n = await page.locator(".onward .go strong").evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)))); expect(n).toEqual([1, 1]);
  });

/** What a phone screen says in a size or a typeface it shouldn't. */
const oddType = (page: Page) => page.evaluate(() => {
  const out = new Set<string>(), words = document.createTreeWalker(document.querySelector("#app")!, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const e = words.currentNode.parentElement!;
    if (!words.currentNode.textContent!.trim() || !e.checkVisibility() || e.closest(".sr")) continue;
    const { fontSize, fontStyle } = getComputedStyle(e), sizes = e.closest(".top, .path") ? ["15px", "25px"] : ["15px", "16px", "17px", "18px", "26px", "30px", "44px"];
    if (!sizes.includes(fontSize) || fontStyle !== "normal" || (e.closest("h1") && fontSize !== "30px")) out.add(`${fontSize} ${fontStyle}: ${e.textContent!.trim().slice(0, 40)}`);
  }
  return [...out];
});

test("a phone reads in a few sizes on every screen, and nothing is under 15px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await walk(page, PATH, async () => { expect(await oddType(page)).toEqual([]); });
});

test("a phone's header is the name, what is made up and the steps", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  await expect(page.locator(".made-up")).toBeVisible();
  await expect(page.locator(".by")).toBeHidden();
  expect(await h1(page).evaluate((e) => e.getBoundingClientRect().top)).toBeLessThanOrEqual(155);
});

test("the real AI's results keep the bar they had to pass on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 }); await page.goto("./ai-test/");
  await expect(page.getByRole("columnheader", { name: "The bar" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "None", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

/** How many lines the words of the first match take. */
const lines = (at: Locator) => at.first().evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); let n = 0, end = -1e9; for (const b of [...r.getClientRects()].filter((x) => x.width > 1).sort((x, y) => x.top - y.top)) { if ((b.top + b.bottom) / 2 > end) { n += 1; end = b.bottom; } } return n; });
test("what fits on one line of a phone stays on one line", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  const seen: string[] = [];
  await walk(page, PATH, async () => {
    const title = h1(page), said = (await title.textContent())!; seen.push(said);
    if (["What does our best ad say?", "Right now it's only an image.", "Here's what you'd propose."].includes(said)) expect(await lines(title), said).toBe(1);
    for (const b of await page.locator(".bar :is(button, a):visible, .go strong:visible").all()) expect(await lines(b), (await b.textContent())!).toBe(1);
  });
  expect(seen).toContain("Here's what you'd propose.");
  await page.goto("./ai-test/");
  for (const row of await page.locator(".sheet :is(th, td):visible, :is(.sub, .aside) span").all()) expect(await lines(row), (await row.textContent())!).toBe(1);
});

for (const width of [345, 1440]) test(`every ad's whole headline can be read, at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 740 });
  await walk(page, PATH.slice(0, 1)); await page.locator("#t-deadline").click(); await page.locator("#each-s").click(); await page.locator("#all-s").click();
  for (const td of await page.locator(".scroll tbody td:nth-child(2)").all()) { const b = (await td.boundingBox())!; expect(b.x + b.width).toBeLessThanOrEqual(width); expect(await td.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true); }
  await expect(page.locator(".scroll [role=row]")).toHaveCount(15);
});
for (const width of [345, 1440]) test(`the test and what to do next have pictures on a phone only, at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 740 }); await walk(page);
  await page.locator("#f-next summary").click(); const pics = page.locator("#plan .mini"); await expect(pics).toHaveCount(5);
  for (const p of await pics.all()) await expect(p).toBeVisible({ visible: width < 481 });
});

test("on a phone, the side by side list has the ads in it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await walk(page, PATH.slice(0, 1)); await page.locator("#t-deadline").click();
  await expect(page.locator(".bars")).toBeHidden();
  await page.locator("#each-s").click();
  for (const li of await page.locator(".bars li").all()) { await expect(li).toBeVisible(); await expect(li.locator(".val")).toHaveText(/^\d+$/); }
  await expect(page.locator(".bars li")).toHaveCount(12);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("with large text, the buttons in the bar keep their words inside", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await walk(page, PATH, async () => {
    expect(await page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>(".bar *, .path *")].map((e) => [e, parseFloat(getComputedStyle(e).fontSize)] as const);
      for (const [e, size] of all) e.style.setProperty("font-size", `${size * 1.3}px`, "important");
      const out = [...document.querySelectorAll<HTMLElement>(".bar :is(button, a), .progress button")].filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent), wide = document.documentElement.scrollWidth - innerWidth;
      for (const [e] of all) e.style.removeProperty("font-size");
      return [...out, ...(wide > 0 ? [`${wide}px too wide`] : [])];
    })).toEqual([]);
  });
});

test("the links at the end of the demo are easy to tap, and checking your own ad is a button", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); await walk(page);
  await expect(page.locator("#own-end")).toHaveClass("small");
  for (const id of ["#save", "#again", "#own-end", "#real-end"]) expect((await page.locator(id).boundingBox())!.height, id).toBeGreaterThanOrEqual(44);
});
