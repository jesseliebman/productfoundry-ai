# ProductFoundry AI

**An interactive lab that moves from an ambiguous problem to an evidence-based decision, traceable requirements, and a validated prototype, with AI and human contributions kept visibly separate.**

> Portfolio project. **Fictional product ("Fernwood"), synthetic data, independently built.** No employer code, data, or branding. **All AI output is simulated**: deterministic scenario content labeled "Simulated AI draft". No model is called, and no account, API key, or paid service is needed.

## Why this is not a PRD generator
Three principles are enforced in code, not just copy:
1. **Decisions before deliverables.** Requirements do not exist until a problem is defined (with cited evidence) and an option is chosen (with a rationale).
2. **Human judgment stays visible.** Every AI draft can be accepted, modified, or rejected, with a recorded reason. AI and human actions carry different labels everywhere.
3. **Traceability throughout.** Each kept requirement links to a problem, a decision, evidence, and at least one acceptance criterion, and the export includes the matrix.

## The journey
Ambiguous brief → **1 Frame** (classify evidence, assumptions, hypotheses) → **2 Define** (choose and edit a problem, cite evidence) → **3 Decide** (compare options, follow or override the AI recommendation, set assumption dispositions) → **4 Specify** (accept, modify, or reject drafted requirements) → **5 Prototype** (use an interactive simulation of only what you kept, verify acceptance criteria) → **6 Validate** (checks, open assumptions, risks, who-did-what, Markdown export).

Try it, about 3 minutes: **https://jesseliebman.github.io/productfoundry-ai/**. Things worth trying: classify "Planning takes too long" as evidence (the AI suggests that too) and see the warning; pick the option the AI did not recommend; reject a requirement and watch it disappear from the prototype.

## Run locally (Node 22+)
```powershell
npm install
npm run dev        # http://localhost:5173
npm test           # 66 tests, including an axe accessibility audit of all six steps
npm run e2e        # 9 real-browser tests of the production build (uses your installed Chrome; E2E_CHANNEL=msedge for Edge)
npm run typecheck
npm run build      # static site in dist/
```

## Layout
```
src/data/scenario.ts   the synthetic scenario (statements, framings, options, requirements)
src/core/flow.ts       immutable state, updates, step gating, traced requirements, contributions
src/core/validate.ts   coded checks (PF001..PF013), readiness, vague-word lint
src/core/export.ts     Markdown decision record with traceability matrix
src/core/drafter.ts    Drafter interface (simulated now; a model could implement it later)
src/ui/                vanilla TS + CSS; prototype.ts holds the scripted simulations
tests/core.test.ts     tests named by acceptance criterion
docs/                  ACCEPTANCE_CRITERIA, ARCHITECTURE, DECISIONS, VERIFICATION
```

## Experience prototype

A proposed one-page telling of the whole journey, kept out of the live build: `npm run prototype`. See [docs/PROTOTYPE_EXPERIENCE.md](docs/PROTOTYPE_EXPERIENCE.md).

## Documentation
[Acceptance criteria and journey](docs/ACCEPTANCE_CRITERIA.md) · [Architecture](docs/ARCHITECTURE.md) · [Decisions](docs/DECISIONS.md) · [Verification log](docs/VERIFICATION.md)

## Security and IP notes
Dynamic text is rendered through `textContent`; export text is escaped. No network calls, analytics, or secrets.

## Deliberately excluded
Live LLM calls, accounts or saved projects, multiple scenarios, importing real data, collaboration, a general prototype builder, integrations. The prototype is a scripted simulation of three options, not a design tool.
