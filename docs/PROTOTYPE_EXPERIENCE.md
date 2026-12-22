# Experience prototype

**Status: a design prototype for review. It is not the live app and is not deployed.** The live build (`npm run build`) does not include it.

## Run it

```bash
npm ci
npm run prototype
```

Then open the address it prints. `npm run e2e:prototype` runs its browser tests.

## The question it answers

*Could someone who has two minutes, not twenty, see how a vague request becomes a proposal, and trust it?*

The live app asks a visitor to do all the work before there is anything to see. The prototype starts finished: one worked example, from a one-line ask to a printable proposal. Then any decision can be changed, and everything after it moves.

## What it demonstrates

| Asked for | Where to look |
|---|---|
| Ambiguous problem to validation, end to end | Seven stops on one trail line. The line turns dotted where the work is blocked. |
| Requirements trace to decisions and user problems | "Pull any thread": each requirement shows what was seen, the problem, the decision, and the check that proves it. |
| Simulated AI kept apart from human decisions | Dashed tag for a simulated draft, solid orange for a person's decision, on every item and again on the proposal. |
| A person overrules the AI | It suggests a much-repeated opinion is evidence. The example product manager disagrees. Agree with it instead and the final check says so. |
| Decisions need reasons | Choose against the suggestion and everything below waits until a reason is written. |
| A standalone, persuasive proposal | The last stop. It prints on its own, and the full record saves as Markdown. |

## What is real and what is not

- Fernwood, its users and its data are invented.
- The AI is simulated: drafts were written in advance and the recommendation is a fixed rule.
- The gates, checks, traceability and saved record are the live app's own code, not copies.
- "A person" in the untouched example is a fictional product manager. Once a visitor changes something, the page says "you".
- Nothing is marked as seen working until the visitor ticks it, so the example opens as "Ready to try. Not ready to pitch."
- No target is shown for the number to move, because nobody in the scenario set one.

## Left out on purpose

Classifying all 14 statements, editing requirement wording, and choosing risk mitigations stay in the live app. The prototype uses the scenario's answers and adopts each mitigation.

## Decisions needed before any of this goes live

1. Does this replace the live app's opening, sit in front of it, or stay a prototype?
2. Keep Fernwood, or move to a different fictional company?
3. In the live scenario the shared group plan "relies on" the claim that most users hike alone. If that claim is true it weakens the option rather than supporting it. The prototype calls these "what nobody has proven yet", which is accurate either way. Should the scenario be corrected?
