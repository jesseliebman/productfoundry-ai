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

## Later
LLM-backed `Drafter`; more scenarios; saved projects; shareable decision-record links; automated browser E2E; richer prototype generation.
