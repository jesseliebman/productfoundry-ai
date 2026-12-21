# Verification Log

Date: 2026-12-21 · Build: v0.1.0

## Automated
| Gate | Result |
|---|---|
| `npm test` | 66 tests passing: 49 core (`tests/core.test.ts`) and 17 UI and accessibility (`tests/a11y.test.ts`) |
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
| AC-32 | Mostly met | Keyboard: real Tab and Space keystrokes reach and operate controls, focus ring visible (2.4 px), focus survives re-render. 375px: no horizontal overflow on any of the six steps (scripted drive). Contrast: all measured pairs 5.76:1 or better (AA needs 4.5:1). Automated audit added later (see above). **Not done:** screen-reader pass; keyboard-only run of the full journey and the prototype |
| AC-33 | Met | `textContent`-only rendering; vague-word lint tests |
| AC-34 | Met | scripted journey test |
| AC-35 | Met locally; CI unverified | commands pass; workflows not yet run on GitHub |

## Known gaps
- No automated browser E2E (Phase 7).
- Accessibility is partly verified: an automated axe audit passes in every step, but there is no real screen-reader pass and no complete keyboard-only run of the journey and prototype. Contrast and reflow are measured by hand because jsdom has no layout.
- Content is one scripted scenario; the AI is simulated and cannot respond to novel input.
