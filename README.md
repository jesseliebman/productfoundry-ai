# ProductFoundry

**Everybody has a theory about why people quit. Follow one vague request to a proposal somebody could approve, and make every decision yourself.**

> Portfolio project. **Fictional companies, synthetic data, independently built.** No employer code, data, or branding. **All AI output is simulated**: it was written in advance and labeled. No model is called, and no account, API key, or paid service is needed.

- **Try it:** https://jesseliebman.github.io/productfoundry-ai/
- **The first version,** with all six steps and the full decision record: https://jesseliebman.github.io/productfoundry-ai/first-version/

Both run on the same rules in `src/core`. The new design asks for three decisions and a reason, and its saved record says which lines are yours, which the demo filled in, which the simulated AI suggested, and what nobody checked. The first version also lets you classify every statement, reword requirements and respond to each risk.

## Why this is not a PRD generator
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
npm run dev        # the new design (npm run dev:first-version for the first one)
npm test           # 128 tests of the rules and both apps
npm run e2e        # 57 real-browser tests of the production build, both apps (uses your installed Chrome; E2E_CHANNEL=msedge for Edge)
npm run typecheck
npm run build      # both apps in dist/, checked
```

## Layout
```
prototypes/experience/ the new design, at the front of the site
src/data/scenario.ts   the first version's scenario (statements, framings, options, requirements)
src/core/flow.ts       immutable state, updates, step gating, traced requirements, contributions
src/core/validate.ts   coded checks (PF001..PF013), readiness, vague-word lint
src/core/export.ts     Markdown decision record with traceability matrix
src/core/record.ts     the record when some values were filled in: every line says where it came from
src/core/drafter.ts    Drafter interface (simulated now; a model could implement it later)
src/ui/                vanilla TS + CSS; prototype.ts holds the scripted simulations
tests/core.test.ts     tests named by acceptance criterion
tests/prototype.test.ts  the new design's rules, record, reasons and share tags
docs/                  ACCEPTANCE_CRITERIA, ARCHITECTURE, DECISIONS, VERIFICATION
```

## Two designs, one build

The front page is the new design. The first version is kept whole at `first-version/`. Why, and what each one does: [docs/PROTOTYPE_EXPERIENCE.md](docs/PROTOTYPE_EXPERIENCE.md).

## Documentation
[Acceptance criteria and journey](docs/ACCEPTANCE_CRITERIA.md) · [Architecture](docs/ARCHITECTURE.md) · [Decisions](docs/DECISIONS.md) · [Verification log](docs/VERIFICATION.md)

## Security and IP notes
Dynamic text is rendered through `textContent`; export text is escaped. No network calls, analytics, or secrets.

## License
The source code is under the [MIT License](LICENSE). Original written content, case studies, demonstration narratives, screenshots and visual assets are © 2026 Jesse Liebman, all rights reserved. [LICENSE-CONTENT.md](LICENSE-CONTENT.md) says which is which, including in files that hold both.

The Archivo font has [its own license](prototypes/experience/ARCHIVO-LICENSE.txt).

## Deliberately excluded
Live LLM calls, accounts or saved projects, multiple scenarios, importing real data, collaboration, a general prototype builder, integrations. The prototype is a scripted simulation of three options, not a design tool.
