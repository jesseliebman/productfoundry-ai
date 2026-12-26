# ProductFoundry

**What does our best ad say? The numbers are in a dashboard and the words are in screenshots. Turn them into text, connect the two, and test what you learn.**

> Portfolio project. **Fictional companies, synthetic data, built from scratch.** No employer code, data, or branding. **All AI output is simulated**: it was written in advance and labeled. The demo never calls a model, and no account, API key, or paid service is needed. Separately, a real model was tested on the same job, and [the AI test](https://jesseliebman.github.io/productfoundry-ai/ai-test/) shows how it did.

- **Try it:** https://jesseliebman.github.io/productfoundry-ai/
- **The second version,** "Why do people quit setup?": https://jesseliebman.github.io/productfoundry-ai/second-version/
- **The first version,** with all six steps and the full decision record: https://jesseliebman.github.io/productfoundry-ai/first-version/

## The front page
Five screens, on a made-up recipe app called Larder:

1. **The sheet.** It has a column for everything except what an ad says. That's in a screenshot. Decide what to do first.
2. **First pass.** The simulated AI turns a screenshot into text, and rules check every ad. Some are cut off, one isn't showing and one never ran.
3. **Ask it.** The numbers are connected. Ask what the good ads share, then take out the biggest one and see whether the trend still holds, and how often luck alone would do that. You can't go on until you've taken it out once.
4. **Pick one.** The AI goes by the biggest average, which is the one that falls apart. Agree or not, say why.
5. **The test.** An old headline against a new one with one thing added, how many people it needs, the gap that counts, and who decided what. Save it as a file, which has everything.

Every number shown is worked out from the 14 ads in `prototypes/ads/data.ts`. The rules are in `prototypes/ads/model.ts`.

## The two earlier versions
Both run on the same rules in `src/core`. The second version asks for three decisions and a reason, and its saved record says which lines are yours, which the demo filled in, which the simulated AI suggested, and what nobody checked. The first version also lets you classify every statement, reword requirements and respond to each risk.

## Why the earlier versions are not PRD generators
Three principles are enforced in code, not just copy:
1. **Decisions before deliverables.** Requirements do not exist until a problem is defined (with cited evidence) and an option is chosen (with a rationale).
2. **Human judgment stays visible.** Every AI draft can be accepted, modified, or rejected, with a recorded reason. AI and human actions carry different labels everywhere. A value nobody chose is never credited to a person.
3. **Traceability throughout.** Each kept requirement links to a problem, a decision, evidence, and at least one acceptance criterion, and the export includes the matrix. A check warns when what was kept no longer answers the evidence for the problem.

## The first version's journey
Ambiguous brief → **1 Frame** (classify evidence, assumptions, hypotheses) → **2 Define** (choose and edit a problem, cite evidence) → **3 Decide** (compare options, follow or override the AI recommendation, set assumption dispositions) → **4 Specify** (accept, modify, or reject drafted requirements) → **5 Prototype** (use an interactive simulation of only what you kept, verify acceptance criteria) → **6 Validate** (checks, open assumptions, risks, who-did-what, Markdown export).

Things worth trying: classify "Planning takes too long" as evidence (the AI suggests that too) and see the warning; pick the option the AI did not recommend; reject a requirement and watch it disappear from the prototype.

## Run locally (Node 22+)
```powershell
npm install
npm run dev        # the front page (dev:second-version and dev:first-version for the earlier ones)
npm test           # 220 tests of the rules and all three apps
npm run e2e        # 115 real-browser tests of the production build, all three apps (uses your installed Chrome; E2E_CHANNEL=msedge for Edge)
npm run typecheck
npm run build      # all three apps in dist/, checked
```

## Layout
```
prototypes/ads/        the front page: data.ts, model.ts (rules), main.ts (screens)
prototypes/experience/ the second version, and the look and step bar the front page shares
src/data/scenario.ts   the first version's scenario (statements, framings, options, requirements)
src/core/flow.ts       immutable state, updates, step gating, traced requirements, contributions
src/core/validate.ts   coded checks (PF001..PF014), readiness, vague-word lint
src/core/export.ts     Markdown decision record with traceability matrix
src/core/record.ts     the record when some values were filled in: every line says where it came from
ai-test/               The test of a real model: 50 made-up ads, their true text, every answer, and the scripts
src/core/drafter.ts    Drafter interface (simulated now; a model could implement it later)
src/ui/                vanilla TS + CSS; prototype.ts holds the scripted simulations
tests/core.test.ts     tests named by acceptance criterion
tests/ads.test.ts      the front page's numbers, rules and plan
tests/prototype.test.ts  the second version's rules, record, reasons and share tags
docs/                  ACCEPTANCE_CRITERIA, ARCHITECTURE, DECISIONS, VERIFICATION
```

## Three versions, one build

The earlier versions are kept whole at `second-version/` and `first-version/`. Why, and what each one does: [docs/PROTOTYPE_EXPERIENCE.md](docs/PROTOTYPE_EXPERIENCE.md).

## Documentation
[Acceptance criteria and journey](docs/ACCEPTANCE_CRITERIA.md) · [Architecture](docs/ARCHITECTURE.md) · [Decisions](docs/DECISIONS.md) · [Verification log](docs/VERIFICATION.md)

## Security and IP notes
Dynamic text is rendered through `textContent`; export text is escaped. No network calls, analytics, or secrets.

## Copyright
© 2026 Jesse Liebman. All rights reserved. This is a portfolio project, not open source: you're welcome to try the demo and read the code, but not to reuse it. See [LICENSE](LICENSE).

The [Overpass](prototypes/experience/OVERPASS-LICENSE.txt), [Source Serif](prototypes/experience/SOURCE-SERIF-LICENSE.txt) and [Barlow Condensed](prototypes/ads/BARLOW-CONDENSED-LICENSE.txt) fonts keep their own licenses.

## Deliberately excluded
Live LLM calls, accounts or saved projects, multiple scenarios, importing real data, collaboration, a general prototype builder, integrations. The prototype is a scripted simulation of three options, not a design tool.
