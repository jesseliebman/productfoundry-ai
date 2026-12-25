# The new design

**It is what `npm run build` puts at the front of the site.** The first version is in the same build, at `first-version/`.

## Run it

```bash
npm ci
npm run dev
```

Then open the address it prints. `npm run e2e` runs the browser tests for both apps against the production build.

## The question it answers

*Too many people quit before they finish setup. Everybody has a theory. What should we build?*

Shelfmate is a fictional tool that helps small shops sell online. The page follows one sentence from leadership until it is something you could pay for. You make the decisions: is it a fact or a guess, which problem, which fix, and why. Change one and everything after it moves.

## The most important product decision

**The AI can draft anything, and it can't decide.** The AI's pick is marked as its pick, and nothing is chosen until a person chooses it. Agree with it or not, the work stops until you say why. One press on the fact behind your choice is enough, and you can add your own words. A hunch counts too, but then the proposal and the record say no fact is behind it. The page can see whether you pointed to a fact. It can't judge what you wrote, and doesn't say it did.

The saved record holds to the same rule. Every line ends with one of five labels: decided by you, filled in by the demo, suggested by the simulated AI, not reviewed, not verified. A check that rests on filled-in values doesn't read as a pass.

## How somebody gets through it without help

Five screens: the ask, the problem, the fix, the proposal, then trying it. One choice on each of the first three. A fix is rated only after you pick it, so the page doesn't answer for you. The button that moves you on is solid green and always in the same corner. When there is something to do first, that spot says what it is. Going back is one button, and the browser's own Back works too. On a phone the step's name stays at the top. What you picked is in the address, so a reload comes back to it. Your own words are not, so the page asks for them again.

There is no tour. An earlier one was optional, and with so few screens it was a second thing to get through.

Browser tests hold two rules at phone and laptop size:

1. Whatever a press changes is on the screen when you press it.
2. Every screen shows what to do next without scrolling.

## What is folded under the proposal

The proposal fits one page. Two folds sit under it, closed until somebody wants one:

- **What if you'd picked a different problem?** The whole proposal changes in place, with your first pick beside the new one. Going back brings back what you wrote.
- **The evidence, the cost and the risks.** Also where the full record is saved.

## How it ends

The proposal's button is "Now try it". Trying it is the last step, and has a screen to itself. Each part of the phone sits beside what to press and the question "Does it work?", which comes up only after that part was used. Leave something out and it's gone from the phone, and the top of the proposal says what that costs. The proposal also shows the seven counted facts, and which of them the fix still goes after. "Why is this here?" shows what somebody saw that put it on the list.

When every part works, "How I made it" becomes the one button. Under it are the other two apps, by the question each one answers, and the way back to the site. "Pick another problem" goes back to the first real choice without clearing anything.

## Taken out because it got in the way

It was six screens, and the last one was 5.5 phone screens long. The reason used to have a screen of its own, even for somebody who agreed with the AI. Now the question appears where you pressed. The line above each headline, the "So what?" at the end and the Print button are gone too. The browser's own print still prints just the proposal.

## What to check, and where

| Question | What happens |
|---|---|
| Does changing the problem change the solution? | Yes. Each of the three problems has a different best option, and a test holds that. A fourth option, a two-week test, is never the AI's pick |
| Is it coherent to turn the AI down? | Yes. Everything after it waits for a reason, as it does when you agree. Then the requirements, prototype and proposal follow the person's choice |
| Can I see what the decision changed? | Yes. Swap the problem on the proposal and the old and new versions sit side by side |
| Do the requirements update? | Yes. Each option brings its own three, each traced to something that was seen |
| Does the prototype reflect the decision? | Yes. It shows only the requirements you kept. Drop one and that part of the phone goes away, and the proposal says what's lost |
| Can you tell evidence from assumptions? | "Everybody says it" is separated from what somebody watched or counted. What is still unproven is listed in the proposal |
| Does the proposal stand alone? | It prints by itself with the problem, the reason, the cost, the risks and the number to move |

## Functional and simulated

| Works | Simulated |
|---|---|
| The gates, checks, traceability and saved record: the first version's own code | The AI. Its drafts were written in advance and its pick is a fixed rule |
| Every button on the phone changes the phone | Sending, reminding and selling. Nothing leaves the page |
| Printing the proposal, saving the full record | Shelfmate, its customers and every number |

- The proposal, the boss's questions and the record judge the fix by the parts still in it, not by all it could have been.
- Only a reason the visitor pressed or wrote is shown as a reason. Swap the problem on the proposal and it says nobody picked the fix.
- Nothing can be marked as working until the visitor used it, and the proposal says what's left to try.
- The number to move is the share of trials that finish setup, which goes up when more people finish. No target is shown for a build, because nobody in the scenario set one. The two-week test has one, with a rule for each result, shown before it's picked.
- The three problems were counted in different ways, and the page says so. Each also shows the strongest fact against it, and the proposal repeats that one.

## Choices and their cost

- **Its own scenario, the first version's rules.** `prototypes/experience/scenario.ts` replaces the scenario in this build and its tests only. The first version still uses Fernwood. Cost: two scenarios.
- **Seller setup instead of trail planning.** The lane is one the author has worked in. The company, figures and findings are invented.
- **One family look.** Overpass, Source Serif italic for quiet lines, ink, off-white and yellow are shared with the portfolio and the other apps. Green is ProductFoundry's own.
- **Left out on purpose:** classifying all 14 statements, editing requirement wording and choosing risk responses stay in the first version.
- **Browser tests for both apps run in CI**, on the build that gets deployed.

## Still open

1. The first version keeps its own company, Fernwood. Moving it to Shelfmate would correct one oddity: its group-plan option "relies on" a claim that, if true, weakens it.
2. Nothing in the new design links to the first version. The README does.
