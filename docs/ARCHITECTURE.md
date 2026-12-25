# ProductFoundry Architecture

## What the site serves

`npm run build` makes all three apps in one folder, and that folder is what gets deployed.

| Address | App | Code | Browser tests |
|---|---|---|---|
| `/` | The ads demo | `prototypes/ads/` | `e2e-ads/` |
| `/second-version/` | The new design | `prototypes/experience/` | `e2e-prototype/` |
| `/first-version/` | The first version | `src/ui/`, `index.html` | `e2e/` |

The ads demo has its own data and rules (`data.ts`, `model.ts`) and shares the second version's step bar and look. The other two use the rules in `src/core`. The new design's build swaps in its own scenario and phone; nothing else differs. The build's last step, `scripts/check-build.mjs`, fails if the wrong app is at the front, so a deploy stops too.

## The rules, shared by the two earlier versions

```
scenario.ts (synthetic, deterministic)
      │ read-only
      ▼
flow.ts  ── State (immutable) ◄── UI actions (classify, adopt, choose, review, verify ...)
  │ derives: stepStatus (gates), requirements() with trace, contributions()
  ▼
validate.ts ── checks PF001..PF013, readiness
  ▼
export.ts ── Markdown (null while any check fails)
  └─ record.ts, when some values were filled in
```

## Principles
1. **Pure core, thin UI.** `src/core` has no DOM and is tested by scripting the entire journey.
2. **Immutable state.** Every action returns a new `State`; derived views are functions of state, so the UI cannot drift from the rules.
3. **Gates are derived, not stored.** `stepStatus` computes completeness and reasons from state; the UI only renders it.
4. **AI is a seam.** `Drafter` isolates drafted content. The MVP's `SimulatedDrafter` returns scenario data and reports `live: false`. Validation, review, and export are independent of where drafts came from.
5. **Downstream reset.** Changing the problem framing or the chosen option clears dependent work (citations, dispositions, reviews, verification), so no stale trace can survive.

## State model
`classifications` (human), `problem` (framing id, edited statement, cited ids, rationale), `dispositions` per relied-on assumption, `decision` (option, rationale), `reviews` per requirement (accepted/modified/rejected, text, reason), `verified` per acceptance criterion, `riskActions`.

## Where a value came from
The first version asks for every value, so everything in it is the visitor's. The new design fills most of them in. `State.filled` holds the keys of values nobody here chose: `demo` was filled in, `unreviewed` came with a link. `fill` sets a mark, and every update in `flow.ts` takes the mark off the value it sets. When `filled` exists, checks carry a `source`, `contributions` counts only what a person did, and `exportMarkdown` hands over to `record.ts`, where each line ends with exactly one of five labels. The first version never sets it, and its record is the same as before.

`State.tried` holds which parts of the new design's phone were used. Nothing can be said to work before that.

## Traceability
`requirements(state)` returns, per requirement: effective text (and the AI original), review, prototype feature, evidence ids each flagged `counted` (true only if the *visitor* classified it as evidence), acceptance criteria, and a trace to problem and decision ids. No requirements are returned until a framing and an option exist.

## Check catalogue
| Code | Step | Severity | Meaning |
|---|---|---|---|
| PF001 | 1 | fail | All statements classified |
| PF002 | 1 | warn | Something classed as evidence has no observation source |
| PF003 | 2 | fail | Problem needs 2+ counted evidence citations and a rationale |
| PF004 | 2 | warn | Cited statements that are not counted as evidence |
| PF005 | 3 | fail | Decision rationale (20+ chars if overriding the AI) |
| PF006 | 3 | warn | Chosen option has a weak fit for the defined problem, or part of it was left out (new design) |
| PF007 | 3 | fail/warn | Assumption without disposition (fail) or still open (warn) |
| PF008 | 4 | fail | All requirements reviewed, at least one kept |
| PF009 | 4 | fail | Reasons for modified or rejected requirements |
| PF010 | 4 | fail/warn | Broken trace (fail); no human-classified evidence behind a requirement, or what was kept no longer answers the evidence cited for the problem (warn) |
| PF011 | 5 | warn | Acceptance criteria not yet verified in the prototype |
| PF012 | 6 | warn | Risks without an adopted mitigation |
| PF013 | 4 | warn | Vague wording in edited text |

Export is blocked by any `fail`; warnings are reported but do not block.

## The first version's phone
`src/ui/prototype.ts` holds nine small scripted simulations (share link, confirm, gear claims, download, offline map, freshness, best day, alerts, effort display). A requirement's `feature` key selects which render. The prototype is built once per set of accepted features and cached, so its local state survives re-renders. Rejecting a requirement removes its feature, which also shows consequences (for example, an offline map with no download feature cannot show a map).

## Extending
Replace `SimulatedDrafter` with a model-backed implementation that returns the same shapes; keep validation unchanged. Add scenarios by adding another `Scenario` object.
