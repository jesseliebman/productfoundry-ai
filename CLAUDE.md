# ProductFoundry

It turns screenshots of ads into text, connects them to the numbers, and proposes a test. The company, data and AI output are made up. The front page is in `prototypes/ads/`, the second version in `prototypes/experience/`, and the first version in `src/`.

## The job
- This is a round of small, specific changes. Don't rebuild a screen, rename a product or add a concept unless the task says to.
- Start a new branch from the latest `main`. One pull request per session. Don't merge it: a push to `main` deploys the site.

## Facts
- Never invent a fact about Jesse, a job or a result. If one is missing, leave the line out and list it at the end.
- Never name an employer.
- If Jesse pastes a block of facts, never commit the block. Nothing marked DON'T PUBLISH goes in a file, a commit or a pull request.

## Words
- Plain, short, first person. Sentence case. Explain any technical term.
- Tests hold approved wording and career facts. If the task changes one, update the test and say why in the commit. Never delete or skip a test to get a pass.
- Write each real decision in `docs/DECISIONS.md`: what was chosen, what was rejected and what it cost.

## Commands
Node 22 or later.

```bash
npm ci              # install
npm run typecheck
npm test            # unit tests
npm run build       # all three versions into dist/, then checks them
npm run e2e         # builds again, then tests in installed Chrome, all three versions
npm run preview     # serves dist/ at http://localhost:4173
npm run dev                  # the front page, at http://localhost:5173
npm run dev:second-version
npm run dev:first-version
```

To test the `dist/` you already built: `E2E_BUILT=1 npm run e2e`. For one version: `npm run e2e -- --project="front page"` (or `"second version"`, `"first version"`). Run all three before you finish.

## Before you finish
1. Run the type check, unit tests, build and browser tests, in that order. All four have to pass.
2. Open every changed screen at 345x740 and 1440x900, and look at it.
3. End with three lists: done, not done and why, and what Jesse has to decide.

## Keep these
A change that weakens one of these needs Jesse's say.
- "It falls apart."
- "5 had a problem, and nobody knew."
- Choosing before being graded.
- A reason, whether you agree with the AI or not.
- A test rule set before the test starts.
- Back and reload work, links can be shared, focus outlines are clear, and nothing scrolls sideways at 320px.
