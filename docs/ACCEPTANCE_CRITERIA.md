# ProductFoundry MVP: Acceptance Criteria

Sections A to H are the first version's criteria. Section I holds the new design's rules about decisions. Section J holds the ads demo's rules about its numbers. The new design is described in [PROTOTYPE_EXPERIENCE.md](PROTOTYPE_EXPERIENCE.md).

## Purpose
ProductFoundry is **not a PRD generator**. It shows how a product leader moves from an ambiguous problem to an evidence-based decision, traceable requirements, and a validated prototype, using AI-assisted drafting while keeping human judgment visible and recorded.

**Non-negotiable principles**
1. **Decisions before deliverables.** Requirements cannot be generated until a problem is defined and an option is chosen with a rationale.
2. **Human judgment stays visible.** Every AI contribution can be accepted, modified, or rejected, with the reason recorded. AI and human actions are always visually distinct.
3. **Traceability throughout.** Every accepted requirement links to a problem, a decision, evidence, and at least one acceptance criterion.

**Honesty rule:** All AI output is *simulated*: deterministic scenario content, labeled "Simulated AI draft" everywhere. No model is called. No account, API key, or paid service is needed.

## Scenario
*Fernwood*, a fictional trail-trip planning app. Initial ambiguous brief: **"Fewer new users complete a first trip plan. Leadership wants a fix this quarter."** All data is synthetic.

## Visitor journey
| Step | Visitor does | AI (simulated) contributes | Gate to continue |
|---|---|---|---|
| 1. Frame | Classifies 14 statements as Evidence, Assumption, or Hypothesis | Suggests a classification for each (one is deliberately wrong) | All statements classified by the visitor |
| 2. Define | Chooses or edits a problem definition, cites supporting evidence, records rationale | Proposes 3 problem framings with their supporting statements | At least 2 cited statements the *visitor* classed as evidence; rationale present |
| 3. Decide | Chooses one of 3 options; sets a disposition for each assumption the choice relies on; records rationale | Drafts 3 options with tradeoffs, a fit rating for the chosen problem, and a recommendation | Option chosen; rationale present (20+ characters when overriding the AI recommendation); every relied-on assumption has a disposition |
| 4. Specify | Accepts, modifies, or rejects each drafted requirement, with a reason for modify/reject | Drafts requirements and acceptance criteria for the chosen option | Every requirement reviewed; at least one accepted |
| 5. Prototype | Uses an interactive prototype that contains only accepted requirements; marks each acceptance criterion verified | Supplies the prototype behaviors | None (verification is reported, not forced) |
| 6. Validate | Reviews the dashboard, sets risk dispositions, exports the decision record | None | Export blocked while any check fails |

## Deliberately excluded from the MVP
Live LLM calls; accounts or saved projects; multiple scenarios; importing real data; collaboration; a general visual prototype builder; integrations (Jira, Confluence); analytics or tracking. The prototype is a scripted simulation of three solution options, not a design tool.

## Technical approach
Static, client-side TypeScript and Vite app (same stack and standards as QueryForge). `src/core` is a pure, DOM-free state machine: immutable state plus pure reducer-style functions, derived views (step status, requirements with traceability), a validation engine, and Markdown export. `src/data` holds the deterministic scenario. `src/ui` is thin vanilla TS with a `textContent`-only DOM helper. A `Drafter` interface isolates the simulated AI so a real model could replace it later without touching validation. See `docs/ARCHITECTURE.md`.

---

Test column: `U` unit, `I` integration, `M` manual browser check.

## A. Scenario and content
| ID | Criterion | Test |
|---|---|---|
| AC-01 | One fictional scenario with an ambiguous brief; no real company, person, or employer content | M |
| AC-02 | At least 14 statements, each with kind (evidence/assumption/hypothesis), source type (observation/opinion/estimate/none), and source text | U |
| AC-03 | The statement set contains at least 5 evidence, 3 assumption, and 3 hypothesis items, and every evidence item has an observation source | U |
| AC-04 | Three problem framings, each citing at least 2 evidence statements and listing the statements it relies on | U |
| AC-05 | Three solution options, each with benefits, costs, effort, reach, 2 risks (each with a suggested mitigation), and a fit rating (strong/partial/weak) for every framing | U |
| AC-06 | Every option has at least 3 requirements; each has at least 1 acceptance criterion in Given/When/Then form and a prototype feature | U |
| AC-07 | All scenario ids referenced anywhere exist; ids are unique | U |

## B. Step 1: Frame
| ID | Criterion | Test |
|---|---|---|
| AC-08 | Visitor can classify each statement; the AI's suggestion is shown separately and labeled simulated | U/M |
| AC-09 | At least one AI suggestion differs from the statement's scenario kind, and the UI shows when the visitor's choice differs from the AI's | U/M |
| AC-10 | Step cannot be completed until all statements are classified | U |

## C. Step 2: Define the problem
| ID | Criterion | Test |
|---|---|---|
| AC-11 | Visitor can adopt an AI framing, then edit its statement; the record shows "AI draft accepted" or "AI draft modified by human" | U |
| AC-12 | Only statements the visitor classified as evidence count toward evidence strength; others are shown as "not counted" | U |
| AC-13 | Step requires at least 2 counted evidence citations and a rationale | U |

## D. Step 3: Decide
| ID | Criterion | Test |
|---|---|---|
| AC-14 | Options display tradeoffs side by side with the fit for the visitor's chosen problem | M |
| AC-15 | The AI recommendation is deterministic (highest fit, then lower effort) and explained | U |
| AC-16 | Visitor can follow or override the recommendation; overriding requires a rationale of 20+ characters; the decision record stores which | U |
| AC-17 | Statements (assumptions/hypotheses) the problem and option rely on are listed, each requiring a disposition (plan to validate / accept as risk) | U |
| AC-18 | Requirements cannot be viewed before a decision exists | U |

## E. Step 4: Specify
| ID | Criterion | Test |
|---|---|---|
| AC-19 | Requirements shown are those of the chosen option only, each labeled "Simulated AI draft" until reviewed | U/M |
| AC-20 | Visitor can accept, modify (edit text), or reject each; modify/reject need a reason | U |
| AC-21 | Each requirement shows its trace: problem → decision → evidence → acceptance criteria | U/M |
| AC-22 | A requirement's evidence trace flags statements the visitor did not classify as evidence | U |

## F. Step 5: Prototype
| ID | Criterion | Test |
|---|---|---|
| AC-23 | The prototype is interactive (state changes on user action) for each of the three options | M |
| AC-24 | The prototype contains exactly the features of accepted/modified requirements; rejected ones are absent | U/M |
| AC-25 | Visitor can mark each acceptance criterion as verified; the count is tracked | U |

## G. Step 6: Validation dashboard
| ID | Criterion | Test |
|---|---|---|
| AC-26 | Coded checks (`PF###`, pass/warn/fail) cover classification, evidence strength, decision rationale, decision-problem fit, requirement review, traceability, AC verification, wording | U |
| AC-27 | Dashboard lists passed checks, unresolved assumptions, remaining risks, and overall readiness (Not ready / Ready with open items / Ready) | U/M |
| AC-28 | A "who did what" summary separates AI drafts from human decisions with counts (suggestions overridden, requirements accepted/modified/rejected, decision followed/overridden) | U |
| AC-29 | Export (Markdown decision record with traceability matrix) is blocked while any check fails; warnings do not block | U |
| AC-30 | Export is a pure, escaped function of state | U |

## H. Experience and engineering
| ID | Criterion | Test |
|---|---|---|
| AC-31 | Whole journey runs with no account, API key, or network call; a Reset action restores the start | M |
| AC-32 | Keyboard operable end to end; visible focus; no status by color alone; works at 375px and 1280px | M |
| AC-33 | All dynamic text rendered through `textContent`; vague-word lint on edited text | U |
| AC-34 | The core can be driven to completion by a scripted test with no DOM | U |
| AC-35 | `npm test`, `npm run typecheck`, `npm run build` pass; README, architecture, ADRs, verification log exist; CI and Pages workflows exist | CI/M |

## I. The new design: decisions
Test column adds `B`, a browser test.

| ID | Criterion | Test |
|---|---|---|
| ND-01 | The fix is judged by what is left in it. For every problem, option and set of parts, the banner, the check behind the boss's question (PF006) and the saved record agree. Taking out the main part always changes the banner, and nothing is praised once its main part is gone | U/B |
| ND-02 | One press on a fact is a reason, and words can be added to it. A hunch or words alone also keep the choice, and then the proposal, the boss's questions (PF014) and the record say the reason doesn't point to a fact. A fact about another problem says that. Nothing claims to have judged the words | U/B |
| ND-03 | No fix is rated, on the screen or to a screen reader, until one is picked. Then its rating and the reason for it show without scrolling, and one press changes the pick | U/B |
| ND-04 | Each problem shows the strongest fact for it and against it before one is picked, at 345px too. The fact against the chosen one is repeated in the proposal, outside any fold, and in the record. The line under it names the part of the fix that is there for it, and says the fact still stands only when no such part is left | U/B |
| ND-05 | The two-week test states its baseline, target and what each result means before it can be picked, and again in the proposal and record. It says 20 sellers can't prove a small gain, and that helping by hand may push the count up. With the count left out, it says the rule can't be used | U/B |
| ND-06 | The first screen, and only that one, says whose demo this is, what it shows and where to read how it was made. At 345px it takes two lines at most, and the first choice stays on the screen | B |
| ND-07 | The link to QueryForge asks its question the way the homepage does | U |

## J. The ads demo: numbers that hold up
| ID | Criterion | Test |
|---|---|---|
| AD-01 | Once Holiday pies is out, each trend says how often luck alone makes a gap that big: "you" about 1 time in 330, a deadline 40 times in 100, a rating 1 time in 165. The pick and the proposal say it too, all under "How sure is this?" No trend is called worth testing or unproven when luck would do it 5 times in 100 or more | U/B |
| AD-02 | Both ads that ran twice show their gap with a likely range, and "too much to be luck" shows only when both ranges stay above no difference | U/B |
| AD-03 | The test says, before it starts, how many people see each version, the smallest gap that counts, and what to do either way. Luck alone passes about 2 times in 100, and a gain of the size it's built for passes more than 8 times in 10 | U/B |
| AD-04 | The estimate is a range counted from signups, with what it assumes in the proposal. A trend that no ad ran both ways gets no number, and one that falls apart gets no gain | U/B |
| AD-05 | Every line of the proposal on the screen is in the saved plan, for every trend, with a fact or a hunch behind it | U/B |
| AD-06 | With every ad in, a deadline has the biggest gap and the simulated AI picks it. Without Holiday pies it falls apart | U/B |
| AD-07 | Each new headline keeps every word of the old one, adds one thing and fits in 32 characters. The two ads that ran both ways differ only in saying "you" or "your" | U |
| AD-08 | No rating is made up. The rating headline has a blank, and the screen and the file say it can't run until somebody has a real rating and legal has checked it | U/B |
| AD-09 | Each verdict shows one number. The rest is under "How sure is this?", and nothing is lost | U/B |
| AD-10 | Under "How sure is this?" once Holiday pies is taken out, and in the proposal, one line says it brought 96 of 276 signups and asks why | U/B |
| AD-11 | "Pick a trend" is hidden until Holiday pies has been taken out once, and taking it out is the only filled button until then. A reload keeps this | U/B |
| AD-12 | A reason is asked for whether the visitor agrees with the AI or not. It takes one press, and every reason is in view at 345x740 as soon as the AI's pick is chosen | B |
| AD-13 | The proposal and the file say what the visitor decided and what the app decided | U/B |
| AD-14 | With its folds closed, every proposal is under 1,500px tall at 345px wide | B |
| AD-15 | `ai-test/` leads with the result, names the model and the date, and says the ads are made up and that 50 is a small test | U/B |
| AD-16 | Its numbers come from the saved answers, and counting them again gives the same result | U |
| AD-17 | The first step and the last one link to it, and Back returns to the same place. The page calls no model | U/B |
| AD-18 | The demo is four steps, and each name shows on a phone. The sheet, the screenshot and the check are one step, and Back goes through its parts | U/B |
| AD-19 | Choosing what to do first comes before being told how good the choice was | B |
| AD-20 | At 345px wide, every screen before the proposal has 170 words or fewer, the frame included, and is under 1,200px tall | B |

## Sign-off rule
A criterion is "met" only with a passing test or a recorded check in `docs/VERIFICATION.md`.
