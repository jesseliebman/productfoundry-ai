# Verification Log

The first section is the first version, checked on 2026-12-21. The newest section is at the end, and its counts are the current ones.

## Automated
| Gate | Result |
|---|---|
| `npm test` | 66 tests passing: 49 core (`tests/core.test.ts`) and 17 UI and accessibility (`tests/a11y.test.ts`) |
| `npm run e2e` | 9 real-browser tests (Playwright driving Chrome against the production build) passing locally and in CI |
| axe-core audit (WCAG 2.0, 2.1, 2.2 A and AA, plus best practices) | 0 violations in 17 audited states: all six steps, a framing with an uncounted citation, an override with a too-short rationale, a modified and a rejected requirement, locked steps, and the generated export. The audit is shown to fail on a deliberately broken fragment, so a clean result is meaningful |
| `npm run typecheck` | clean (`strict`, `noUncheckedIndexedAccess`) |
| `npm run build` | succeeds; 43.8 kB JS (14.5 kB gzip), 7.2 kB CSS |
| Full-journey test | The whole journey is scripted with no DOM for all 9 framing and option combinations (AC-34) |
| Bug found by manual verification | Steps 4 and 5 showed a completed check before any work was done. Fixed in `stepStatus` with a regression test |
| Polish bug found | Download progress bar reset to empty on re-render; fixed |

## Acceptance criteria status
| AC | Status | Evidence |
|---|---|---|
| AC-01 | Met (manual) | One fictional scenario, brief shown in step 1 |
| AC-02..07 | Met | scenario integrity tests (counts, sources, references, unique ids, no vague wording in drafts) |
| AC-08..10 | Met | classification and gating tests; browser: AI suggestions labeled, "You differ" notice shown |
| AC-11..13 | Met | problem origin, counted-citation, and gating tests |
| AC-14 | Met (manual) | Options shown side by side with fit for the chosen problem |
| AC-15..18 | Met | recommendation determinism, override rationale, disposition, and no-requirements-before-decision tests |
| AC-19..22 | Met | traced requirements, review-reason, counted-evidence tests; browser: trace chips displayed, uncounted evidence flagged |
| AC-23 | Met (manual) | Browser: all three option prototypes exercised. Group plan (share, confirm, gear), offline maps (download, airplane mode, freshness), conditions (best-day route switch, alert on and off, effort display) |
| AC-24 | Met | tests and browser: rejected requirement removed its feature; offline map without a download shows "no map stored" |
| AC-25 | Met | verify tests; browser: checkbox state persisted across re-renders |
| AC-26..30 | Met | validation, readiness, who-did-what, export-blocking, and escaping tests; browser: export generated with override and modification content |
| AC-31 | Met (manual) | No network calls; Reset restores the start |
| AC-32 | Mostly met | Keyboard: real Tab and Space keystrokes reach and operate controls, focus ring visible (2.4 px), focus survives re-render. 375px: no horizontal overflow on any of the six steps (scripted drive). Contrast: all measured pairs 5.76:1 or better (AA needs 4.5:1). Automated audit added later (see above). E2E: the whole journey, including the override path, a modified and a rejected requirement, the prototype checklist and the export, is performed by focusing controls and pressing Space or Enter; axe with colour contrast enabled runs in Chrome on every step (a deliberate mutation that lightened the muted text made it fail); no horizontal scroll at 320 and 375 px on all six steps. **Not done:** screen-reader pass; operating the prototype's own controls by keyboard (it is only checked for verification boxes) |
| AC-33 | Met | `textContent`-only rendering; vague-word lint tests |
| AC-34 | Met | scripted journey test |
| AC-35 | Met locally; CI unverified | commands pass; workflows not yet run on GitHub |

## Known gaps
- E2E runs in Chrome only, not Firefox or Safari, and at two phone widths rather than on real devices.
- Accessibility is partly verified: automated axe audits pass in jsdom and in real Chrome (with contrast), and the journey runs by keyboard, but there is no real screen-reader pass.
- Content is one scripted scenario; the AI is simulated and cannot respond to novel input.

## The new design as the front page

Run on the release candidate: type check clean; 78 unit tests pass; 38 browser tests pass against the production build (27 of the new design, 9 of the first version and 2 of what the site serves). They cover every step with the tour never opened, the optional tour, keyboard use, the ending and its case study link, reflow at 320 and 375px, and axe. The first version's own code is unchanged.

Checked by hand-run script on the same build, with every page answering at its public address: open the app, finish it with and without the tour, read the case study, open the app again from there, and go back to the portfolio, at 320, 375 and 1280px. Putting the first version at the front on purpose made the build check fail.

Chromium only. Not checked with a screen reader, on a real phone, or with somebody seeing it for the first time.

## Shorter path (2026-12-23)
Type check clean; 78 unit tests pass; 32 browser tests pass against the production build (21 of the new design, 9 of the first version and 2 of what the site serves). The tour and its tests are gone. Not done: a real phone, a real screen reader, Safari itself.

## Honest record, clearer path (2026-12-24)
Type check clean. 128 unit tests pass. 57 browser tests pass in Chrome against the production build: 46 of the new design, 9 of the first version and 2 of what the site serves.

| Browser, in CI | Front-page tests | Skipped |
|---|---|---|
| Firefox 162.0.1 | 48 of 48 | None |
| WebKit 27.2, the engine Safari is built on | 48 of 48 | None |

Both include the axe checks. The first Firefox run failed one test, which read a 44px button as 43.999999px. The measurement is now rounded to a hundredth of a pixel. The first version's own tests run in Chrome only.

- **The record:** saved after nothing pressed, the shortest path, going against the AI, a swapped problem and something left out. Tests hold that every line has exactly one origin on all five.
- **The first version:** its record was compared before and after for all nine pairings and one edited journey. Only the traceability check differs, on the six pairings where the option isn't the best fit.
- **Contrast axe couldn't judge** (main path, 345 and 1280px, 26 places, each an overlap or a sticky bar): measured by calculation. Body text and the outlined link in the bar are 18.57:1, and small gray text is 7.8:1. The yellow button is 12.55:1. Nothing is under 4.5:1.

Not done: a real phone, a real screen reader, Safari itself, or somebody seeing it for the first time.

## Step count on a phone (2026-12-24)
Up to 700px wide, the bar at the top named the step but not how many there are. It now reads "Step 2 of 5" above the name, in the same height as before. The browser tests at 320, 345 and 375px check both lines show in full on every step.

## Decisions with the evidence in view (2026-12-24)
Type check clean. 177 unit tests pass. 83 browser tests pass in Chrome against the production build: 72 of the new design, 9 of the first version and 2 of what the site serves. Criteria ND-01 to ND-07 are met by those tests.

- **Reproduced first:** the praise after the main part was left out, "Because I said so ok" passing as a reason, the missing 58%, and the ratings before a pick. The new browser tests all fail on the build from before these changes.
- **Every fix, every set of parts:** 84 combinations of problem, fix and kept parts. The banner, check PF006 and the record agree on all of them.
- **The test's arithmetic,** by hand and in a unit test: at 38%, about 8 of 20 finish, and 13 or more happens about 1.3% of the time. At 60%, 13 or more happens about 42% of the time. Fewer than 10, which means stop, happens about 81% of the time at 38% and 13% at 60%. Chance alone moves the result about 21 points either way.
- **Widths:** axe and sideways scroll at 320, 345, 390 and 1280px on every changed screen.

Not done: a real phone, a real screen reader, or somebody seeing it for the first time.

## The ads demo as the front page (2026-12-25)
Type check clean. 196 unit tests pass. 98 browser tests pass in Chromium against the production build, across the front page, the second version and the first version. The build check failed as it should while the new share picture was missing.

- **The front page:** the whole journey by mouse and by keyboard, the saved plan, a reload, a shared link, axe and sideways scroll in every state on the path at 320, 375, 768 and 1280px, and nothing leaving the page.
- **The earlier versions:** their own browser tests, unchanged, at their new addresses. Links shared from the old front page still open the second version.

Not done: Firefox and WebKit (the other-browsers workflow runs on a pull request), a real phone, a real screen reader, or somebody seeing it for the first time.

## A link and a contradiction (2026-12-25)
Type check clean. 197 unit tests and 98 browser tests pass in Chrome against the production build. The link to QueryForge asks the homepage's question. In the second version, the line under the fact against the problem follows from the parts still in the fix, checked for every problem, fix and set of parts.

## Numbers that hold up (2026-12-25)
Type check clean. 204 unit tests and 105 browser tests pass in Chrome against the production build. Criteria AD-01 to AD-06 are met by those tests.

- **The test's math** adds up every possible result, not an approximation. A unit test holds it for both sizes of test.
- **Luck:** the shuffle is counted in full, and matches counts done by hand of how many ways there are (330, 165 and 55).
- **The screen and the saved plan:** every line compared in the browser for all three trends, with facts and with a hunch.
- **Widths:** axe and sideways scroll at 320, 375, 390, 768 and 1280px, now on all three proposals. The changed screens were also looked at, at 320, 390 and 1280px.
- **Left alone:** the order of the steps, the 14 ads, the first pass, and the two earlier versions.

Not done: a real phone, a real screen reader, or somebody seeing it for the first time.

## The last steps of the ads demo (2026-12-25)
Type check clean. 207 unit tests pass, and 1 is skipped because its private word list isn't in the repo. 109 browser tests pass in Chrome against the production build. Criteria AD-07 to AD-14 are met by those tests.

- **Height of the proposal at 345x740, folds closed:** "you" 1,612px (was 2,794), a deadline 1,665px (was 2,550), a rating 1,655px (was 2,611). A test holds all three under 1,700, with a fact and with a hunch.
- **Nothing lost:** the browser tests compare every line on the proposal, folded ones too, with the saved file. Printing opens the folds.
- **Widths:** axe and sideways scroll at 320, 375, 390, 768 and 1280px, with the proposal's folds open too. The changed screens were looked at, at 345x740 and 1440x900.
- **The earlier versions:** their own browser tests pass unchanged. The second version shares the header code, which gained an optional line that it doesn't use.

Not done: Firefox and WebKit on this machine, a real phone, a real screen reader, or somebody seeing it for the first time.

## A real model on the same job (2026-12-25)
Type check clean. 220 unit tests pass, and 1 is skipped because its private word list isn't in the repo. 115 browser tests pass in Chrome against the production build. Criteria AD-15 to AD-17 are met by those tests.

- **The count:** a second script, written separately, compared all 700 answers with the true text and found no difference.
- **The counting can fail:** 350 wrong answers were planted, one for every part of every ad, and the scoring found all 350.
- **No leaks:** each model had no tools and an empty folder, and the picture files hold no hidden text.
- **Caught by a test:** the first link at the end made the proposal too tall on a phone. It was shortened, and the limit stayed.
- **Looked at:** the new page, the first pass and the last step, at 345x740 and 1440x900.

Not done: real screenshots, a model from another company, a proper test of cost and time, Firefox and WebKit on this machine, a real phone or a real screen reader.

## Four steps (2026-12-26)
Type check clean. 220 unit tests pass, and 1 is skipped because its private word list isn't in the repo. 118 browser tests pass in Chromium against the production build. Criteria AD-18 to AD-20 are met by those tests.

- **Height at 345x740:** the check of all ads went from 925px to 749, Ask it from 1,494 to 970, Pick one from 1,355 to 1,159 with one picked, and the proposal from 1,633 to 1,393.
- **The second version** shares the header code. Its tests pass unchanged.
- **Looked at:** every screen, at 345x740 and 1440x900.

Not done: Firefox and WebKit, a real phone, a real screen reader, or somebody seeing it for the first time.

## One version (2026-12-26)
Type check clean. 44 unit tests pass, and 1 is skipped because its private word list isn't in the repo. 36 browser tests pass in Chrome against the production build. The counts are lower because the two older apps and their tests are gone.

- **Nothing on the page changed:** 40 pictures of the demo and the AI test page, at 345x740 and 1440x900, match pixel for pixel before and after the unused styles were taken out.
- **Old addresses:** both older addresses, and links shared when the second version was the front page, open the demo.

Not done: Firefox and WebKit on this machine, a real phone or a real screen reader.

## One-line buttons to the other apps (2026-12-26)
Type check clean. 44 unit tests pass, and 1 is skipped as before. 40 browser tests pass in Chrome against the production build. The last screen was looked at in 345x740 and 1440x900 windows.

Not done: Firefox and WebKit on this machine, a real phone or a real screen reader.

## Verification: five sessions' work, brought together (2026-12-26)

- Type check: clean. Unit tests: 44 pass, 1 skipped. Browser tests, Chrome: 49 pass.
- The two height limits went up because phone text is bigger (ADR-039).
- Looked at by eye at 345x740 and 1440x900.

**Not checked:** Firefox, Safari, real phones and a screen reader.
