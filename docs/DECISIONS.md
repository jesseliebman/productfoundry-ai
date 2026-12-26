# Decisions (ADRs)

## ADR-001: Journey and gates over a single-screen generator
- **Why:** The product's point is judgment under ambiguity. Gating forces the order: problem, decision, then requirements. A one-screen "generate PRD" would hide the part that matters.
- **Cost:** More clicks; a first-time visitor needs about 3 minutes.

## ADR-002: Simulated AI, labeled everywhere
- **Options:** Call an LLM API; bundle a model; deterministic scenario content.
- **Chosen:** Deterministic content behind a `Drafter` interface; the badge says "Simulated AI draft" and the header says no model is called.
- **Why:** No key, cost, or flakiness; reproducible tests; honest framing. The demonstration is the human-in-the-loop structure, not generation quality.
- **Cost:** It cannot respond to novel input. It is a scripted scenario.

## ADR-003: One deliberately wrong AI suggestion
- The AI suggests "evidence" for "Planning takes too long" (a repeated opinion). This makes the human's judgment matter and lets the validator show that repetition is not evidence.

## ADR-004: Evidence counts only by the visitor's classification
- A problem cites statements, but only those the *visitor* classed as evidence count. This ties later steps to the visitor's own reasoning rather than the scenario's answer key. A separate warning (PF002) flags evidence without an observation source.

## ADR-005: AI recommendation is a transparent rule
- Highest fit for the chosen problem, then lower effort. Deterministic and explained in the UI. Overriding requires a rationale of 20+ characters and is recorded.

## ADR-006: Reset downstream work on upstream change
- Changing the framing or option clears dependent state. Safer than carrying stale citations and reviews that no longer trace to anything.

## ADR-007: Assumption dispositions are required to leave the Decide step
- "Plan to validate" or "Accept as risk". Unvalidated assumptions then appear on the dashboard as open items instead of disappearing.

## ADR-008: Prototype as scripted simulations, not a builder
- Nine small interactions keyed by requirement. It is truly interactive (state changes on actions) and reflects accepted requirements, without the scope of a design tool.
- **Cost:** Only the three scenario options have prototypes.

## ADR-009: Vanilla TypeScript, same stack as QueryForge
- Consistent tooling, small bundle, `textContent`-only rendering. Full re-render on each action with focus and selection restored; the prototype is cached outside the render cycle so its state persists.

## ADR-010: No persistence
- State lives in memory; Reset restores the start. Avoids storage concerns and keeps the demo stateless. Saved projects are on the Later list.

## ADR-011: End-to-end tests drive the installed Chrome against the production build
- Rejected: downloading Playwright's bundled browsers (large, and Chrome is on developers' machines and CI runners) and testing the dev server (visitors get the built artifact). Real Chrome gives colour contrast and layout, which jsdom cannot. Cost: Chrome only by default. A separate workflow runs the front page in Firefox and WebKit.

## ADR-012: The experience prototype is a separate build
- Rejected: a second page inside the live build, which would publish it on the next merge. `npm run build` never includes it. It runs the live app's rules, checks and export, so it cannot drift from them, on its own scenario and phone. Cost: a second config. See [PROTOTYPE_EXPERIENCE.md](https://github.com/jesseliebman/productfoundry-ai/blob/8c57a0e/docs/PROTOTYPE_EXPERIENCE.md), which is only in git now.

## ADR-013: The new design is the front page, and the first version stays
- Replaces ADR-012's "not in the live build". One build makes both: the new design at `/`, the first version unchanged at `/first-version/`. Rejected: deleting the first version (it has the full classification, rewording and risk steps, which the new design leaves out) and a second repository (the shared rules would drift). The build checks which app is at the front and fails if it's wrong. Cost: two apps to keep working, and the folder is still called `prototypes`.

## ADR-014: Mark what was filled in, not what was chosen
- The new design fills in most of a full decision. Its record used to read as if a person had done all of it. Values nobody chose are now marked, and a person setting a value takes the mark off. Rejected: a separate state for the new design, which would let its rules drift from the first version's. Cost: anything new that the demo fills in has to be marked, and a test on the untouched example holds that nothing in it is credited to anybody.

## ADR-015: Choices live in the address
- ADR-010 still holds: no cookies and no storage. The new design puts what was picked in the part of the address after `#`, so a reload or the browser's own Back keeps it. Words somebody typed never go there. Choices from a link somebody else opened are marked as not reviewed until the visitor takes them on.

## ADR-016: One standing for the fix
- The banner on the proposal used to look only at how well the whole option fits, so it kept praising a fix whose main part had been left out. `standing` in `src/core/flow.ts` now works it out once, from the fit and the parts kept. The banner, check PF006 and the record all read it. Rejected: a second rule for the banner, which is how they came apart.

## ADR-017: A reason points to a fact, or says it doesn't
- Twenty letters of anything used to pass as judgment, and so did a ready-made sentence. The visitor now presses the fact behind the choice. Without one the choice still stands, and the proposal and record say no fact is behind it. The app compares the fact with the ones listed for the problem and does nothing with the words, because it can't judge writing. Rejected: refusing a reason with no fact, which would teach people to press any fact.
- Replaces the ready-made reasons, one of which always admitted a doubt. "It's a hunch" does that now. Links shared before the change keep every pick. One old sentence was a fact and one was the hunch, so those carry over. For the rest the page asks for the fact, since guessing one would put words in somebody's mouth.

## ADR-018: The visitor judges first
- The ratings used to sit on every fix, so the page answered before the visitor did. A rating now shows only on the fix that's picked, with one line on why. The others stay unrated until they are picked. "The AI would pick this" still shows, because agreeing or not with the AI is part of the exercise.

## ADR-019: The fact against a problem is on its card
- 58% of the people who quit had stopped at a step that needed somebody else, and the choice screen never said so. It is the strongest fact against all three problems, so all three show it. For the first problem it also counts as evidence, because that problem's full wording includes waiting on somebody else, and the record says why it is on both sides. Rejected: a different, weaker fact for each card just so they'd look different.

## ADR-020: The test's rule comes before the test
- Of 20 sellers, 13 or more finishing means build, 10 to 12 means fix what stopped them and test again, and fewer means stop. Fewer than 10 is too close to the 8 who'd finish anyway. If nothing changed, the rule says stop about 81% of the time, test again 18% and build 1%. If the fix really got 60% to finish, it says build 42% of the time, test again 46% and stop 13%, so testing again is an ordinary result and not a failure. Rejected: testing again from 8, which made stop and test again equally likely when nothing had changed. That is why the page says 20 sellers can't prove a small gain. A unit test holds the arithmetic.
- Only the test has a target. Nobody in the scenario set one for the other fixes, and the page still says so.

## ADR-021: The front page is about ads, from work the author did
- The author couldn't connect the second version to their own work on AI systems. The front page now follows the shape of a job they did: words in screenshots, numbers in a dashboard, nobody able to ask both. The company, the ads and every number are invented, no employer is named, and a test checks the page against a private list that isn't in this repo. It's skipped where the list is missing, CI included. Rejected: changing the second version's scenario, because its steps start from facts that somebody already gathered, and gathering them is the point here. Cost: three apps to keep working.
- Links shared before the change hold a step name only the second version has, so the front page sends those there.

## ADR-022: The averages mislead on purpose
- One holiday ad makes deadlines look best and hides what saying "you" does. The simulated AI goes by the averages. Taking that ad out is one press, and two ads that ran with two headlines give a fair comparison. A rating also looks good, but nothing ran both ways, so the page says it isn't proven. Every verdict is worked out from the data. Rejected: one right answer. Saying "you" has the fairer comparison, and a rating the bigger gap.
- It used to say nothing about chance. ADR-024 adds that.

## ADR-023: Follow the order the work really happened in
- The first draft asked the visitor to catch a number the AI misread. The author said that isn't what happened. It was a sheet with everything in it but the words, then screenshots into text, a first pass against the standards, the numbers connected, questions, and a proposal to test new copy. The screens now go in that order. The misread is gone, and the trends are about the words, because the words are what the test changes.
- The test changes only the headline. The text that was cut off is fixed in both versions, or the result couldn't say which change did it.

## ADR-024: Say how often luck would do it, and set the test's rule first
- **The trends** are checked by shuffling: deal the same label out to the same 11 ads every possible way, and count how often the gap is at least as big in either direction. Rejected: treating every view as its own coin flip. That calls all three gaps real, even the deadline one, because it ignores that ads differ for reasons nobody wrote down. Limits: Holiday pies was taken out after looking, and with it in, luck makes the "you" gap about 66 times in 100. The two ads that ran both ways don't depend on that choice, so they come first. They also sit in the shuffle as four separate ads.
- **The two ads that ran twice** use a 95% range on the ratio: 1.5 to 2.0 times for the soup class, 1.6 to 2.0 for the meal plan. The sheet counts views, not people, so somebody who saw an ad often counts more than once. Both gaps still clear luck if everybody saw the ad five times. What luck can't answer is whether both versions ran on the same days, so the page says that under what could be wrong.
- **The test** used to call any gap a win. For clicks it is now 25,000 people for each version, and 50 more who click. From 12 clicks in 1,000, luck passes that about 2 times in 100 and a real 25% gain passes more than 8 times in 10. A smaller gain will often be missed. 25% is the same gap the page already asked of a trend. If the old headline gets far more than 12 in 1,000, 50 is too small a gap and the rule needs working out again.
- **A rating** is judged on signups, which are 3 in 10,000. That takes 80,000 people for each version and 15 more signups, and it can only catch a doubling. It counts signups from everybody shown the ad, not from those who clicked, because the headline changes who clicks. The page says this is more people than the ad's views so far.
- **The estimate** used to turn extra clicks into extra signups and give one number, about 50. It is now 5 to 135, from the signups of the two ads that ran both ways (28 without "you", 49 with it). It assumes the other ads gain as much, and the page says so. The estimate for a rating, about 100, is gone: no ad ran both ways, so it treated a trend as a cause.
- The screen and the saved plan read the same lines from `plan` in `model.ts`.

## ADR-025: A new headline is the old one with one thing added
- The page said to change one thing, and then its own test swapped "Save 20% on a knife set" for "You cook a lot. Get sharp knives". That adds "you" and drops the discount, so a win couldn't say which did it. Now each new headline keeps every word of the old one: "You save 20% on a knife set", "Save 20% on a knife set today" and "Save 20% on a [?]-star knife set". All fit in 32 characters. A test checks that nothing is taken away and only one thing is added.
- **The rating is a blank.** The sheet has no rating for this ad. The page and the file say the test can't run until somebody has a real one and legal has checked it. Rejected: "Rated 4.8 by 2,000 cooks", which was made up. Cost: one of the three proposals can't be run as it is.
- **"Today" has to be true,** so the page says to run it only on the sale's last day. Rejected: "by Sunday", which is one character too long. Cost: it's hard to show 50,000 people an ad in one day.
- **The two ads that ran both ways** had the same problem. "Learn 3 soups in an hour" now runs against "You'll learn 3 soups in an hour", and "Dinner planned for the week" against "Dinner planned for your week". The numbers didn't change.

## ADR-026: Say only what the numbers can hold
- "It holds up." is now "Worth testing.", because only two ads ran both ways. "It holds, but it isn't proven." is now "It isn't proven." Nothing ran both with a rating and without one, so it can't sound surer than "Worth testing". "It falls apart." stays.
- **One number with each verdict.** The rest, luck included, is under "How sure is this?" Rejected: cutting it. Cost: somebody who never opens it doesn't see how often luck would do the same. This replaces the part of ADR-024 that put it all in view.
- **Holiday pies** brought 96 of 276 signups. Leaving it out of the average is right, but the page never asked why it worked. It asks now, and the proposal says to run it again in a week with no holiday.

## ADR-027: Nobody gets past "It falls apart"
- "Pick a trend" stays hidden until Holiday pies has been taken out once, and "Take out Holiday pies" is the one filled button on the screen until then. The question that was picked goes pale so it doesn't compete. Putting the ad back doesn't close the way on again, and the address remembers it.
- Somebody can take it out while asking about "you" or a rating, so those two say that the deadline one falls apart. Rejected: holding everybody until they ask about deadlines, which is a second gate for one point. Cost: one more press for somebody in a hurry.

## ADR-028: A reason, even when the visitor agrees with the AI
- The AI's pick here is the weak one. Agreeing is easy, so that's when a reason matters most. It's one press, and the reasons are all in view at 345x740 as soon as a trend is picked. A hunch counts, and the proposal says so. Rejected: asking only when somebody disagrees, which would let the weak pick through without a word. Cost: one press for everybody.

## ADR-029: Say who decided what
- The visitor chose the trend and the reason. The app chose the first ad, the size of the test and the pass mark. The old list gave the visitor the trend and left the app's choices out. The proposal now has three lines on it, and the file adds the detail. Cost: it shows how much the app decided.
- **The proposal is under 1,700px at 345px wide,** down from 2,550 to 2,790. It shows the two headlines, the reason, the test, the rule, who decided what and one line on Holiday pies. Four folds hold the rest, and the file holds all of it. Rejected: cutting lines. Cost: "What could be wrong" is now a press away.

## ADR-030: The name stays, with a plain line beside it
- "ProductFoundry" doesn't say what the app does. "Find out which ad words work" is now beside it in the header and in the page title. Rejected: a new name, which would break the links and the case study. Cost: one more line at the top on a phone. The older versions share the header code, and theirs doesn't change.

## Wording the case study repeats
The portfolio's case study for ProductFoundry says some of the same things. This is how they compared on 2026-12-25, so a later session can match them.

| The case study says | The app says now | Match? |
|---|---|---|
| Ads that say "you": "It holds up." | "Worth testing." | **No. Change the case study.** |
| "Two ads ran with both headlines. The one that says "you" won each time. It's the fairest comparison in the demo." | The same facts. The app adds that it's only two ads. | Yes, but it could say "only two" |
| "It falls apart." | "It falls apart." | Yes |
| "37 clicks for every 1,000 views. All the others got 17." and "Take it out and it's 14 against 17." | The same numbers | Yes |
| Ads with a rating: "It isn't proven." | "It isn't proven." | Yes, since ADR-026 |
| "They got twice the signups for every click." | "2.0 times the signups per click" | Yes |
| "Better products get better ratings. It may be the product, not the words." | The same, under "How sure is this?" | Yes |
| "Change one thing in the test." | True of every test and both pairs, since ADR-025 | Yes |
| "Take out the biggest one." | "Take out Holiday pies" | Yes. It could add that the app now asks why that ad worked. |
| The name alone, "ProductFoundry" | "ProductFoundry" and "Find out which ad words work" | The case study could add the line |
| The homepage's pictures: "All 14 ads are live." and "5 have a problem." | "The sheet said all 14 were live." and "5 had a problem, and nobody knew." | Yes |

## ADR-031: A real model is tested, and the demo stays simulated
**Chosen:** a real model read 50 made-up ads, once for the result and once more to see if the answers stayed the same. The answers are saved, and the page at `ai-test/` is built from them. The bar was committed first, in `docs/AI_TEST_PLAN.md`.
**Rejected:** calling a model from the browser. It would need a key, cost money on every visit and could fail in front of a visitor.
**Cost:** the page shows one model on one day. It has to be run again when the model changes.

## ADR-032: The model is reached through Claude Code
**Chosen:** a new Claude Opus 5.6 for each ad, with no tools, through Claude Code. There was no API key to use.
**Rejected:** waiting for a key, or showing simulated results.
**Cost:** cost and time include what Claude Code adds, so they were dropped from the bar before the run. The model is also a Claude, like the one that wrote the ads, the instructions and the scoring. A model from another company would be a more independent test.

## ADR-033: No mistakes, so the page shows three hard ads instead
**Chosen:** the model got all 50 right, both times. The page says there are no mistakes to show, and shows three hard ads it read correctly: cut-off words, almost no contrast, and look-alike letters. These three were picked by hand after the run.
**Rejected:** making the ads harder until something broke and calling that the result, and running round 2. Round 2 was only for testing changed instructions, and nothing needed changing.
**Cost:** the test doesn't show where the model breaks, or whether the length rules would catch a mistake.

## ADR-034: The link at the end is one short line
**Chosen:** "See how a real AI did on this job." The full sentence made the proposal 1,745px tall on a phone, over its limit of 1,700.
**Rejected:** raising the limit.
**Cost:** the end of the demo doesn't repeat that its own AI is simulated. The header still says so on every step.

## ADR-035: A shared link opens where it was shared
**Chosen:** a link opens on the step it was copied from. It says "The choices here came with the link", the proposal credits the link and not you, and "Start my own" clears it. Pick a trend or a reason and it's yours.
**Rejected:** starting everybody at the first step, which kept other people's choices from being called yours but meant a finished test couldn't be shown to anyone. Also rejected: opening it with no label.
**Cost:** somebody who opens a link to the end sees a verdict before choosing. Opening your own saved link also says the choices came with it, because the page can't tell.

## ADR-036: Four steps, and one thing to look at on each screen
**Chosen:** the sheet and the first pass are one step. Each press replaces what the last one showed, and Back goes through the parts. All three of Jesse's apps now have four steps, the same header with each step named on a phone, and the same words for the case study link, "How I made it".
**Folded or cut:** the chart of every ad is one press away, beside the table. The line about Holiday pies is under "How sure is this?" The proposal keeps the headlines, why, and the test with its rule in the open. What to do next and who decided what are folded, and the saved file still has everything. How many ads a trend is for shows once it's picked.
**Rejected:** cutting the check of all 14 ads, because "5 had a problem, and nobody knew" is the point of the step.
**Cost:** the picture of one ad towering over the rest is no longer in view when the visitor is asked to take it out. The two big numbers and one sentence have to carry it. An old link to the first pass opens the start.

## ADR-037: The links to the other apps are one line
**Chosen:** each says the app's name. Jesse said buttons shouldn't run to two lines. All three apps do the same.
**Rejected:** keeping the question each app answers, because no question and name fit on one line of a phone.
**Cost:** the link says which app, not what it answers.

## ADR-038: One version
**Chosen:** the ads demo is the whole app. This replaces ADR-013, and the part of ADR-021 that kept the older apps. The author found them hard to follow, and nothing in the demo led to them. The case study's one link to them is gone too. Old addresses lead to the demo, and the code stays in git at `8c57a0e`. ADR-001 to ADR-020 are about the older apps.
**Rejected:** bringing the setup story in as a side path. It's a different company and a different question, and the demo already shows choosing, giving a reason and setting a rule before the test.
**Cost:** these are no longer online: sorting statements into evidence and guesses, comparing options, accepting or rewording drafted requirements, a small working model of the ones that were kept, and the full record that ties each requirement to its reason. Their tests went with them. The proposal still says who decided what.

## ADR-039: It looks like a poster, and reads like the other apps
**Chosen:** Jesse asked for each app to feel like its own product, and for all of them to be equally easy to read. This one has a green header, tall narrow headlines (Barlow Condensed) like the ones on an ad, and round shapes, on every screen size. On a phone, reading works the same in every app: 18 to read, 20 for small headlines, 16 for labels, 15 in the header, one typeface for reading, wide margins, and space instead of boxes. The phone header drops the line on what the demo does and the line on who made it. It keeps "Larder is made up. The AI is simulated."
**Rejected:** a different size or layout of text for each app, because that is what made them hard to read. Cutting the line about what is made up. Hiding the links to the other two apps on a phone, because by name they take one short row.
**Cost:** one more font to load (22 KB). A phone leaves out the "Kept in" column, and the link to the real story waits until the last step. The longest proposal is still a little taller, so its height limit went from 1,500 to 1,560.
**Update (2026-12-26):** Jesse then saw lines that used to fit on one line of a phone wrap onto two or three. Reading went back to 17, small headlines to 18, and the side margins to 18, and headlines are 30 at most. A test lists lines that have to stay on one. Rejected: keeping 18 and cutting words, because the words are approved. Cost: the type is one size smaller than in the first version of this look.

## ADR-040: The AI test page is a list you can scan
**Chosen:** Jesse said the page read like a block of text on a phone. Now each point has a short bold name and one short line under it, each sentence at the top has its own line, and every row of the table fits on one line. Every result, bar and limit is still there.
**Rejected:** folding the limits away, because they have to be read with the result.
**Cost:** the table's row names are shorter, so "Has a deadline or not" stands for "Knew if it has a deadline". The page no longer says the bar was "written down" before the run, only that it was set.

## Later
Try a real AI on real screenshots.
