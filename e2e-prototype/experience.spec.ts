import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
const next = (page: Page) => page.locator("#next");
const proposal = "#proposal";
/** One choice, then the one button, on every screen. The fix also asks why, and one press answers. */
const PATH = ["#j-assumption", "#f-F1", "#o-O1"] as const;
const WHY = ".reasons .reason:first-child";
async function walk(page: Page, choices: readonly string[] = PATH, each?: (i: number) => Promise<void>) {
  for (const [i, c] of choices.entries()) { await each?.(i); await page.locator(c).click(); if (c.startsWith("#o-")) await page.locator(WHY).click(); await next(page).click(); }
}
/** The parts of the proposal that stay closed until somebody wants one. */
const open = (page: Page, id: "swap" | "facts") => page.locator(`#more-${id}-s`).click();
/** The phone has a step of its own, the last one. */
const toTry = async (page: Page) => { await next(page).click(); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Does your fix work?"); };
const toProposal = (page: Page) => page.locator("#back").click();
async function record(page: Page) {
  if (await page.locator(".s-try").count()) await toProposal(page);
  if (!(await page.locator("#save").isVisible())) await open(page, "facts");
  const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#save").click()]);
  return readFileSync(await file.path(), "utf8");
}
const scan = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(" | ")}`);

test("a first-time visitor can finish by making one choice a screen", async ({ page }) => {
  await expect(page.getByText("Fact or guess? You decide.")).toBeVisible();
  await expect(next(page)).toBeHidden();
  await walk(page);
  await expect(page.locator(proposal)).toContainText("Build the setup map.");
  await expect(page.locator(proposal)).toContainText("Nobody has set a target yet");
  await expect(page.locator("#to-try")).toHaveText("You haven't tried it yet.");
});

for (const [width, height] of [[1280, 720], [375, 667]] as const)
  test(`every screen says what to do, and shows what you did, without scrolling, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const prompts = ["Fact or guess? You decide.", "Pick one to fix.", "Pick one to do first."];
    await walk(page, PATH, async (i) => {
      await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
      await expect(prompts[i] ? page.getByText(prompts[i]!) : next(page)).toBeInViewport({ ratio: 1 });
    });
    await page.locator(".progress button").first().click();
    for (const id of ["#j-evidence", "#j-assumption"]) { await page.locator(id).click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 }); }
    await next(page).click();
    for (const id of ["#f-F2", "#f-F3", "#f-F1"]) { await page.locator(id).click(); await expect(page.locator(id)).toHaveText("You picked this"); await expect(page.locator(id)).toBeInViewport({ ratio: 1 }); await expect(next(page)).toBeInViewport({ ratio: 1 }); }
    await next(page).click();
    // Whatever you pick, the question why comes up right where you pressed, and so does the box to write in.
    for (const id of ["#o-O2", "#o-O3", "#o-O4", "#o-O1"]) {
      await page.locator(id).click(); await expect(page.locator(".why")).toBeInViewport({ ratio: 1 });
      await page.locator("#r-own").click(); await expect(page.locator("#why")).toBeInViewport({ ratio: 1 }); await expect(page.locator("#left")).toBeInViewport({ ratio: 1 });
    }
  });

test("a different problem leads to a different fix and a different phone", async ({ page }) => {
  await page.locator("#j-assumption").click(); await next(page).click();
  await page.getByRole("button", { name: "Fix this one: The product list won't load" }).click();
  await expect(page.locator("#f-F2")).toBeFocused();
  await next(page).click();
  await expect(page.locator(".card", { hasText: "The AI would pick this" })).toContainText("Product list fixer");
  await page.locator("#o-O2").click(); await page.locator(WHY).click(); await next(page).click(); await toTry(page);
  await expect(page.locator(".phone")).toContainText("3 need a fix");
  await page.locator("#k-O2-R2").click();
  await expect(page.locator(".phone")).not.toContainText("3 need a fix");
});

for (const [fix, name, ways] of [["#o-O1", "You agreed with the AI. Why?", 5], ["#o-O3", "You went against the AI. Why?", 4]] as const)
  test(`writing your own reason for ${fix}, by keyboard alone`, async ({ page }) => {
    for (const id of ["#j-assumption", "#f-F1"]) { await page.locator(id).press("Enter"); await next(page).press("Enter"); }
    await page.locator(fix).press("Enter");
    await expect(page.locator(fix)).toBeFocused();
    await expect(next(page)).toBeHidden();
    await expect(page.getByRole("group", { name }).getByRole("button")).toHaveCount(ways);
    await page.locator("#r-own").press("Enter");
    const why = page.getByLabel("Your own words");
    await expect(why).toBeFocused();
    await page.keyboard.type("Seeing it work");
    await expect(page.locator("#left")).toHaveText("6 more letters to go.");
    await expect(page.locator("#app > [role=status]")).toHaveText("6 more letters to go.");
    await expect(next(page)).toBeHidden();
    await page.keyboard.type(" matters more to us than finishing setup.");
    await expect(why).toBeFocused();
    await next(page).press("Enter");
    await expect(page.locator(proposal)).toContainText("Seeing it work matters more to us than finishing setup.");
    await expect(page.locator(proposal)).toContainText("Your own words.");
    expect(await record(page)).toContain('Rationale (human), in your own words: "Seeing it work matters more');
    await expect(page.locator(".score")).toContainText(fix === "#o-O3" ? "This fix mostly misses the problem." : "Your fix goes right at the problem.");
  });

test("a guess called a fact comes back at the end", async ({ page }) => {
  await walk(page, ["#j-evidence", ...PATH.slice(1)]);
  await expect(page.getByText('Nobody measured "setup takes too long."')).toBeVisible();
});

for (const [fix, press, said, saved] of [["#o-O1", "#r-S03", "The fact you picked.", "Rationale (human), a fact: S03: 58%"], ["#o-O2", "#r-hunch", "A ready-made reason you picked.", 'a ready-made reason you pressed: "It\'s a hunch.']] as const)
  test(`one press gives a reason for ${fix}, by keyboard, and the proposal shows that reason`, async ({ page }) => {
    await walk(page, PATH.slice(0, 2));
    await page.locator(fix).press("Enter");
    await expect(next(page)).toBeHidden();
    const text = await page.locator(press).innerText();
    await page.locator(press).press("Enter");
    await expect(page.locator(press)).toBeFocused();
    await expect(page.locator("#why")).toHaveCount(0);
    await next(page).press("Enter");
    await expect(page.locator(proposal)).toContainText(text);
    await expect(page.locator(proposal)).toContainText(said);
    await expect(page.locator("body")).not.toContainText("sample reason");
    expect(await record(page)).toContain(saved);
  });

test("what you leave out is gone, what you tick stays, and the record saves", async ({ page }) => {
  await walk(page);
  await toTry(page);
  await page.locator("#k-O1-R3").click();
  await expect(page.locator(".phone")).not.toContainText("Stop for today");
  await page.getByRole("button", { name: "Put it back: Stop and come back" }).click();
  await expect(page.locator(".phone")).toContainText("Stop for today");
  await page.getByRole("button", { name: "Mark done: Load your products" }).click();
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await page.getByRole("button", { name: "Stop for today" }).click();
  await toProposal(page);
  await expect(page.locator("#to-try")).toHaveText("You tried it all. Does it all work?");
  await toTry(page);
  for (const c of await page.getByRole("button", { name: /^It works/ }).all()) await c.click();
  await expect(page.locator(".phone")).toContainText("✓ Load your products");
  await expect(page.locator(".told.good")).toHaveText("It all works.");
  await toProposal(page);
  await expect(page.locator("#to-try")).toHaveCount(0);
  expect(await record(page)).toContain("Traceability matrix");
  await expect(page.getByText("Saved to your downloads.")).toBeVisible();
});

test("everything it has to do can say why it's there, and swapping the problem swaps the list", async ({ page }) => {
  await walk(page);
  await toTry(page);
  const whys = page.locator(".reqs details");
  await expect(whys).toHaveCount(3);
  for (const w of await whys.all()) {
    await w.locator("summary").click();
    await expect(w.locator("small").first()).toBeVisible();
  }
  await toProposal(page);
  await open(page, "swap");
  await page.locator("#swap-F2").click();
  const cells = page.getByRole("row", { name: /^It has to/ }).getByRole("cell");
  await expect(cells).toHaveCount(2);
  expect(await cells.nth(0).innerText()).not.toBe(await cells.nth(1).innerText());
});

test("the last thing it has to do can't be left out, and Back works", async ({ page }) => {
  await walk(page);
  await toTry(page);
  for (const r of ["R1", "R2"]) await page.locator(`#k-O1-${r}`).click();
  await expect(page.getByText("Keep at least one.")).toBeVisible();
  await expect(page.locator("#k-O1-R3")).toHaveCount(0);
  await page.goBack();
  await expect(page.locator(proposal)).toBeVisible();
  await page.goBack();
  await expect(page.locator("#o-O1")).toHaveText("You picked this");
  await page.locator("#back").click();
  await expect(page.locator("#f-F1")).toHaveText("You picked this");
});

for (const width of [320, 345, 375, 390, 768, 1280])
  test(`no sideways scroll and no accessibility violations on any screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const check = async (at: string) => { expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at).toBeLessThanOrEqual(0); expect(await scan(page), at).toEqual([]); };
    await walk(page, PATH, async (i) => { await check(`screen ${i + 1}`); });
    await check("proposal");
    for (const x of ["swap", "facts"] as const) await open(page, x);
    await check("proposal, everything open");
    await page.locator("#swap-F2").click();
    await check("proposal, another problem");
    await page.locator("#swap-F1").click();
    await toTry(page);
    await check("try it");
    await page.getByRole("button", { name: "Stop for today" }).click();
    await page.locator("#v-O1-R3").click(); await page.locator("#k-O1-R2").click();
    await page.locator("#w-O1-R1-s").click();
    await check("try it, used");
  });

test("prints the proposal on its own", async ({ page }) => {
  await walk(page);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(proposal)).toBeVisible();
  await expect(page.locator("#against")).toBeVisible();
  for (const x of [".top", ".path", ".bar", ".still", "#more-swap", "#again"]) await expect(page.locator(x)).toBeHidden();
});

for (const [width, height] of [[1280, 720], [375, 667]] as const)
  test(`changing the decision changes the requirements, the cost and the phone, on the screen, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await walk(page);
    await open(page, "swap");
    await expect(page.locator(".change table")).toHaveCount(0);
    await page.locator("#swap-F2").click();
    await expect(page.locator(".change tbody tr").first()).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".change tbody tr").first()).toHaveText("The planSetup mapProduct list fixer");
    await expect(page.locator(".change")).toContainText("Medium buildBig build");
    await expect(page.locator(proposal)).toContainText("Build the product list fixer.");
    await toTry(page);
    await expect(page.locator(".reqs")).toContainText("Fix it without starting over");
    await expect(page.locator(".reqs")).not.toContainText("Hand a step to somebody");
    await expect(page.locator(".phone")).toContainText("3 need a fix");
    await toProposal(page);
    await open(page, "swap");
    await page.locator("#swap-F1").click();
    await expect(page.locator(".change table")).toHaveCount(0);
  });

test("swapping the problem and back keeps what you wrote, by keyboard alone", async ({ page }) => {
  await walk(page, PATH.slice(0, 2));
  await page.locator("#o-O2").click();
  await page.locator("#r-own").click();
  await page.locator("#why").fill("My own reason, in my own words.");
  await next(page).click();
  await open(page, "swap");
  await page.locator("#swap-F3").press("Enter");
  await expect(page.locator("#swap-F3")).toBeFocused();
  await expect(page.locator(proposal)).not.toContainText("My own reason");
  await page.locator("#swap-F1").press("Enter");
  await expect(page.locator(proposal)).toContainText("My own reason, in my own words.");
});

for (const width of [320, 345, 1280])
  test(`the proposal leads to trying it, and trying it leads on to somewhere else, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.route(/case-studies\/productfoundry-ai\/$/, (r) => r.fulfill({ contentType: "text/html", body: "<h1>Case study</h1>" }));
    await walk(page);
    for (const x of ["swap", "facts"]) await expect(page.locator(`#more-${x}`)).not.toHaveAttribute("open");
    await expect(next(page)).toHaveText("Now try it");
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    // Solid green is the one thing to press, and it stays in the app.
    const colour = (l: ReturnType<Page["locator"]>) => l.evaluate((x) => getComputedStyle(x).backgroundColor), green = "rgb(18, 56, 43)";
    expect(await colour(next(page))).toBe(green);
    for (const way of ["#to-try", "#next"]) {
      await page.locator(way).press("Enter");
      await expect(page.getByRole("heading", { name: "Does your fix work?" })).toBeFocused();
      await expect(page.locator(".phone .px-btn").first()).toBeInViewport({ ratio: 1 });
      await toProposal(page);
    }
    await toTry(page);
    const read = page.locator("#built");
    await expect(read).toHaveText("How I made it");
    await expect(read).toBeInViewport({ ratio: 1 });
    expect(await colour(read)).toBe("rgb(255, 255, 255)");
    // Each question comes up on the screen, beside the part you just used.
    for (const [i, [r, press]] of TRY.O1!.entries()) {
      await expect(page.locator("#hint")).toHaveText(`${i} of 3 tried`);
      await press(page);
      await expect(page.locator(`#v-O1-${r}`)).toBeInViewport({ ratio: 1 });
      await page.locator(`#v-O1-${r}`).click();
    }
    await expect(page.locator("#hint")).toHaveText("All tried.");
    expect(await colour(read)).toBe(green);
    // Nobody is left at a dead end.
    const on = page.getByRole("region", { name: "Try another app" }).getByRole("link");
    expect(await on.evaluateAll((all) => all.map((a) => new URL((a as HTMLAnchorElement).href).pathname))).toEqual(["/capability-atlas/", "/queryforge/", "/jesse-liebman-portfolio/"]);
    await read.click();
    await expect(page.getByRole("heading", { name: "Case study" })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Does your fix work?" })).toBeVisible();
    await page.getByRole("button", { name: "Pick another problem" }).press("Enter");
    await expect(page.getByRole("heading", { name: "Which would you fix first?" })).toBeFocused();
    await expect(page.locator("#f-F1")).toHaveText("You picked this");
    await expect(read).toBeHidden();
  });

/** What to press for each part of the phone, by the fix it belongs to. */
const TRY: Record<string, [string, (page: Page) => Promise<void>][]> = {
  O1: [["R1", (p) => p.getByRole("button", { name: "Mark done: Connect your bank" }).press("Enter")], ["R2", (p) => p.getByRole("button", { name: "Send", exact: true }).press("Enter")], ["R3", (p) => p.getByRole("button", { name: "Stop for today" }).press("Enter")]],
  O2: [["R1", (p) => p.getByRole("button", { name: "Load my-products.xls" }).press("Enter")], ["R2", (p) => p.getByRole("button", { name: "What's wrong with row 47?" }).press("Enter")], ["R3", async (p) => { await p.getByLabel("Price for Blue Mug").fill("12.50"); await p.getByRole("button", { name: "Save", exact: true }).press("Enter"); }]],
  O3: [["R1", (p) => p.getByRole("button", { name: "Put it up" }).press("Enter")], ["R2", (p) => p.getByRole("button", { name: "See it as a shopper" }).press("Enter")], ["R3", (p) => p.getByRole("button", { name: "Take it down", exact: true }).press("Enter")]],
  O4: [["R1", (p) => p.getByRole("button", { name: "Book it" }).press("Enter")], ["R2", (p) => p.getByRole("button", { name: "Never saw it work" }).press("Enter")], ["R3", (p) => p.getByRole("button", { name: "Count one more" }).press("Enter")]],
};
for (const [fix, parts] of Object.entries(TRY))
  test(`${fix}: nothing can be said to work until that part of the phone was used, by keyboard`, async ({ page }) => {
    await walk(page, [...PATH.slice(0, 2), `#o-${fix}`]);
    await toTry(page);
    for (const [r, press] of parts) {
      const box = page.locator(`#v-${fix}-${r}`), note = page.locator(`#t-${fix}-${r}`);
      await expect(box).toHaveCount(0);
      await expect(note).toHaveText(/^[A-Z].+\.$/);
      await press(page);
      await expect(note).toHaveText("You tried it. Does it work?");
      await expect(page.locator("#app > [role=status]")).toContainText("You tried it. Does it work?");
      // The press never drops a keyboard user back at the top of the page.
      expect(await page.evaluate(() => !!document.activeElement?.closest(".phone")), `${fix}-${r} focus`).toBe(true);
      await box.press("Space");
      await expect(box).toHaveAttribute("aria-pressed", "true");
      await expect(box).toBeFocused();
    }
    const md = await record(page);
    expect(md).not.toContain("[not verified]");
    expect(md).toContain("You tried this and said it works.");
  });

test("a price that isn't a number doesn't count as trying it", async ({ page }) => {
  await walk(page, ["#j-assumption", "#f-F2", "#o-O2"]);
  await toTry(page);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("A price is a number, like 12.50.")).toBeVisible();
  await expect(page.locator("#v-O2-R3")).toHaveCount(0);
});

test("leaving out the part that matters changes the top of the proposal, the questions and the record", async ({ page }) => {
  await walk(page);
  await expect(page.locator(proposal)).toContainText("One page that shows every step");
  await toTry(page);
  for (const r of ["R1", "R2"]) await page.locator(`#k-O1-${r}`).click();
  await expect(page.locator(".reqs .out").first()).toContainText("Left out by you. Sellers still can't see how much is left.");
  await toProposal(page);
  const top = page.locator(`${proposal} header`);
  await expect(top).toContainText("The main part of your fix is gone. Left out: see every step, hand a step to somebody. Sellers still can't see how much is left. Sellers still get stuck waiting on somebody else.");
  await expect(top).not.toContainText("One page that shows every step");
  await expect(page.locator(".still")).toContainText('You left out "See every step". That was the main part.');
  const md = await record(page);
  for (const code of ["PF006", "PF010"]) expect(md).toMatch(new RegExp(`- OPEN ${code}`));
  await toTry(page);
  for (const r of ["R1", "R2"]) await page.locator(`#k-O1-${r}`).click();
  await toProposal(page);
  await expect(top).toContainText("One page that shows every step");
  await expect(top).not.toContainText("Left out");
  await expect(page.locator(".still")).not.toContainText("You left out");
});

test("the shortest path saves a record that credits three decisions", async ({ page }) => {
  await walk(page);
  const md = await record(page), yours = md.slice(md.indexOf("## What you decided"), md.indexOf("## The request")).split("\n").filter((l) => l.startsWith("- "));
  expect(yours).toHaveLength(3);
  await expect(page.locator(".mine li")).toHaveCount(3);
  for (const [i, l] of yours.entries()) expect(l).toContain(await page.locator(".mine li").nth(i).innerText());
  expect(md.match(/\| filled in by the demo \|/g)).toHaveLength(13 + 3);
});

test("changing the problem says which step to redo and why, and keeps what you wrote", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  await walk(page, PATH.slice(0, 2));
  await page.locator("#o-O2").click(); await page.locator("#r-own").click();
  await page.locator("#why").fill("My own reason, in my own words.");
  await next(page).click();
  await page.locator(".progress button").nth(1).click();
  await page.locator("#f-F3").click();
  const why = /New problem, so pick a new fix/;
  await expect(page.locator(".card.on .lock")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".card.on .lock")).toContainText(why);
  await expect(page.locator(".card.on .lock")).toContainText("Your reason for the product list fixer is saved.");
  await expect(page.locator("#app > [role=status]")).toContainText(why);
  await expect(page.locator(".progress button").nth(3)).toBeDisabled();
  await next(page).click();
  await expect(page.locator(".note")).toContainText(why);
  await page.locator("#back").click();
  await page.locator("#f-F1").click();
  await expect(page.locator(".lock")).toHaveCount(0);
  await next(page).click();
  await expect(page.locator("#why")).toHaveValue("My own reason, in my own words.");
  // Another fix for the same problem: the first reason is kept too.
  await page.locator("#o-O3").click();
  await expect(page.locator(".why")).toContainText("Your reason for the product list fixer is saved.");
  await page.locator("#o-O2").click();
  await expect(page.locator("#why")).toHaveValue("My own reason, in my own words.");
});

test("a swapped problem doesn't claim you picked its fix", async ({ page }) => {
  await walk(page);
  await open(page, "swap");
  await page.locator("#swap-F2").click();
  await expect(page.locator(proposal)).toContainText("This is the AI's pick, not yours.");
  expect(await record(page)).not.toContain("Rationale (human)");
  await page.locator("#pick").click();
  await expect(page.locator(".cards [aria-pressed=true]")).toHaveCount(0);
  await page.locator("#o-O2").click(); await page.locator(WHY).click(); await next(page).click();
  await expect(page.locator(proposal)).toContainText("The fact you picked.");
});

/** Firefox reports 44px as 43.999999. Rounded to a hundredth of a pixel. */
const px = (n: number) => Math.round(n * 100) / 100;
const STEPS = ["The ask", "The problem", "The fix", "The proposal", "Try it"];
for (const width of [320, 345, 375])
  test(`the step's count and name always show and the bar stays one short row, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const check = async (i: number) => {
      await expect(page.locator(".now")).toHaveText(`Step ${i + 1} of 5 ${STEPS[i]}`);
      for (const line of await page.locator(".now span").all()) expect(await line.evaluate((x) => x.scrollWidth - x.clientWidth), "the step fits").toBeLessThanOrEqual(0);
      await expect(page.locator(".now")).toBeInViewport({ ratio: 1 });
      expect((await page.locator(".bar").boundingBox())!.height).toBeLessThanOrEqual(84);
      const tops = new Set<number>();
      for (const b of await page.locator(".bar button:visible, .bar a:visible").all()) {
        const box = (await b.boundingBox())!;
        expect(px(box.height)).toBeGreaterThanOrEqual(44);
        tops.add(Math.round(box.y + box.height / 2));
        expect(await b.evaluate((x) => x.scrollWidth - x.clientWidth), "text fits").toBeLessThanOrEqual(0);
      }
      expect(tops.size).toBeLessThanOrEqual(1);
      for (const b of await page.locator(".progress button").all()) expect(px((await b.boundingBox())!.height)).toBeGreaterThanOrEqual(44);
    };
    for (const [i, c] of PATH.entries()) { await check(i); await page.locator(c).click(); await check(i); if (i === 2) await page.locator(WHY).click(); await next(page).click(); }
    await check(3);
    await next(page).click();
    await check(4);
  });

test("the two bars are landmarks with different names", async ({ page }) => {
  await expect(page.getByRole("navigation", { name: "Steps" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Back and next" })).toBeVisible();
});

test("a reload comes back to the same step and choices, on every step", async ({ page }) => {
  const step = async (i: number) => { await page.reload(); await expect(page.locator(".count")).toHaveText(`Step ${i + 1} of 5: ${STEPS[i]}`); expect(new URL(page.url()).hash.slice(1).split("?")[0]).toBe(["ask", "problem", "fix", "proposal", "try"][i]); };
  await page.locator("#j-evidence").click(); await step(0);
  await expect(page.locator("#j-evidence")).toHaveAttribute("aria-pressed", "true");
  await next(page).click(); await page.locator("#f-F2").click(); await step(1);
  await next(page).click(); await page.locator("#o-O4").click(); await page.locator("#r-S13").click(); await step(2);
  await expect(page.locator("#r-S13")).toHaveAttribute("aria-pressed", "true");
  await next(page).click(); await toTry(page);
  await page.getByRole("button", { name: "Book it" }).click(); await page.locator("#v-O4-R1").click(); await page.locator("#k-O4-R2").click();
  await step(4);
  await toProposal(page);
  await expect(page.locator(proposal)).toContainText("Run a two-week test first.");
  await expect(page.locator(".note")).toHaveCount(0);
  await toTry(page);
  await expect(page.locator("#v-O4-R1")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#k-O4-R2")).toHaveText("Put it back");
  expect(await page.evaluate(async () => [document.cookie, localStorage.length, sessionStorage.length])).toEqual(["", 0, 0]);
  await page.locator(".progress button").nth(2).click();
  await expect(page.locator(".count")).toHaveText("Step 3 of 5: The fix");
});

test("a reload with another problem swapped in keeps both", async ({ page }) => {
  await walk(page); await open(page, "swap"); await page.locator("#swap-F3").click();
  await page.reload();
  await expect(page.locator(proposal)).toContainText("Build the one-product start.");
  await open(page, "swap");
  await expect(page.locator(".change tbody tr").first()).toHaveText("The planSetup mapOne-product start");
});

test("your own words stay out of the address, and a reload asks for them again", async ({ page }) => {
  await walk(page, PATH.slice(0, 2));
  await page.locator("#o-O1").click(); await page.locator("#r-own").click();
  await page.locator("#why").fill("Something only I would say.");
  await next(page).click();
  expect(page.url()).not.toMatch(/Something|only/);
  await page.reload();
  await expect(page.locator(".count")).toHaveText("Step 3 of 5: The fix");
  expect(page.url()).toContain("#fix?");
  await expect(page.locator(".lock")).toContainText("Please give your reason again.");
  await expect(page.locator("#why")).toHaveValue("");
});

test("a copied address shows the same proposal, and credits nobody until they say so", async ({ page, context }) => {
  await walk(page);
  await toTry(page);
  await page.getByRole("button", { name: "Stop for today" }).click(); await page.locator("#v-O1-R3").click();
  await toProposal(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(other.locator(proposal)).toContainText("Build the setup map.");
  await expect(other.locator(".note")).toContainText("They aren't yours yet");
  expect(await scan(other)).toEqual([]);
  let md = await record(other);
  expect(md).toContain("You didn't decide anything in this record.");
  expect(md).not.toContain("You tried this and said it works.");
  // A reload doesn't quietly turn somebody else's choices into the visitor's.
  await other.reload();
  await expect(other.locator(".note")).toBeVisible();
  await other.locator("#claim").click();
  await expect(other.locator(".note")).toHaveCount(0);
  md = await record(other);
  expect(md).toContain("Chose the fix: Setup map.");
});

for (const [hash, step, wants] of [
  ["#proposal", 1, "#ask"], ["#nonsense?claim=maybe&problem=F9", 1, "#ask"], ["#proposal?claim=guess&problem=F9&fix=O1", 2, "#problem?claim=guess"],
  ["#proposal?claim=guess&problem=F1&fix=O1&why=7", 3, "#fix?claim=guess&problem=F1&fix=O1"], ["#proposal?claim=guess&problem=F1&fix=O1&why=S01&out=O1-R1.O1-R2.O1-R3.%00<b>", 4, "#proposal?claim=guess&problem=F1&fix=O1&why=S01&out=O1-R1.O1-R2"],
] as const)
  test(`a damaged address opens the furthest step that makes sense: ${hash}`, async ({ page }) => {
    await page.goto("about:blank");
    await page.goto(`./${hash}`);
    await expect(page.locator(".count")).toHaveText(`Step ${step} of 5: ${STEPS[step - 1]}`);
    expect(new URL(page.url()).hash).toBe(wants);
  });

/** Say less: a heading, a button or a short line that wraps on a phone is too long. Quotes, sources and anything folded away may run on. So may the line on who made this: it is two sentences and a link, and has its own test. */
test("nothing on the way through wraps on a phone, and nothing is heavier than a heading", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const look = (at: string) => page.evaluate((where) => {
    const bad: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>("header p, header a, .now span, main h1, main h2, main h3, main p, main q, main button, main summary, .bar button, .bar a, .hint")) {
      if (!e.innerText.trim() || !e.checkVisibility() || e.closest(".sr") || e.closest(".by") || getComputedStyle(e).width === "1px") continue;
      const range = document.createRange(), style = getComputedStyle(e);
      range.selectNodeContents(e);
      if (range.getBoundingClientRect().height > parseFloat(style.lineHeight) * 1.6) bad.push(`${where} wraps: ${e.innerText}`);
      if (Number(style.fontWeight) > (/^(H\d|Q)$/.test(e.tagName) || e.classList.contains("brand") ? 650 : 500)) bad.push(`${where} is heavy: ${e.innerText}`);
    }
    return bad;
  }, at);
  const bad: string[] = [];
  for (const [i, c] of PATH.entries()) {
    bad.push(...await look(`screen ${i + 1}`));
    await page.locator(c).click();
    if (i === 2) for (const o of ["#o-O2", "#o-O3", "#o-O4", "#o-O1"]) { await page.locator(o).click(); bad.push(...await look(o)); }
    if (i === 2) await page.locator(WHY).click();
    bad.push(...await look(`screen ${i + 1}, picked`));
    await next(page).click();
  }
  bad.push(...await look("proposal"));
  await toTry(page);
  bad.push(...await look("try it"));
  for (const [r, press] of TRY.O1!) { await press(page); await page.locator(`#v-O1-${r}`).click(); }
  bad.push(...await look("try it, done"));
  expect(bad).toEqual([]);
});

test("a weak choice never looks like a good one, and each has a way back", async ({ page }) => {
  // The first screen: the two answers read differently, look differently, and lead on differently.
  const look = () => page.locator(".told").evaluate((x) => getComputedStyle(x.querySelector(".verdict")!).color);
  await page.locator("#j-assumption").click();
  await expect(page.locator(".told.good")).toContainText("Right, it's a guess.");
  await expect(next(page)).toHaveText("See the real problems");
  const good = await look();
  await page.locator("#j-evidence").click();
  await expect(page.locator(".told.bad")).toContainText("Not a fact yet.");
  await expect(next(page)).toHaveText("Go on anyway");
  expect(await look()).not.toBe(good);
  await next(page).click();
  await page.locator("#f-F1").click(); await next(page).click();
  await expect(page.locator(".goal")).toContainText("Nobody can see how much is left.");
  await page.locator("#o-O3").click();
  await expect(page.locator(".why .told.bad")).toHaveText("Barely helps.It doesn't show how much is left.");
  await page.locator(WHY).click(); await next(page).click();
  const score = page.locator(".score");
  await expect(score.locator(".bad")).toHaveCount(2);
  expect(await scan(page)).toEqual([]);
  // Both can be put right from here.
  await page.locator("#fix-claim").click();
  await page.locator("#j-assumption").click();
  for (let i = 0; i < 3; i++) await next(page).click();
  await expect(score.locator(".bad")).toHaveCount(1);
  await page.locator("#fix-fit").click();
  await page.locator("#o-O1").click(); await page.locator(WHY).click(); await next(page).click();
  await expect(score.locator(".good")).toHaveCount(2);
  await expect(score.locator(".bad")).toHaveCount(0);
});
