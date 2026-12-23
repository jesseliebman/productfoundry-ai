# The new design

**Status: a release candidate. It is what `npm run build` puts at the front of the site.** The first version is in the same build, unchanged, at `first-version/`. Nothing goes live until this is merged.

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

**The AI can draft anything, and it can't decide.** The AI's pick is marked as its pick, and nothing is chosen until a person chooses it. Go against the AI and the work stops until you write down why. The reason then travels with the proposal.

## How somebody gets through it without help

It opens on the first question, not on a tour. A short tour is there for anybody who wants it: three stops on the real controls, with Back, Next and Skip, and it puts you back exactly where you were. Nothing in the app depends on it, and the browser tests run without it.

An earlier version opened with a card and a longer walkthrough. The first reviewer still couldn't tell what to press after closing it, so the help moved into the screens: each one says why it matters, and each button is named for what it leads to.

One screen at a time, with one thing to do on it. The button that moves you on is yellow and always in the same corner. When there is something to do first, that spot says what it is. Going back is one button, and the browser's own Back works too.

The first version was one long page with controls at the top. Its buttons worked, but what they changed was further down, so pressing them looked like nothing happened. Two rules came out of that, and browser tests hold both at phone and laptop size:

1. Whatever a press changes is on the screen when you press it.
2. Every screen shows what to do next without scrolling.

## Changing your mind, at the end

The proposal asks "What if you'd picked a different problem?" Press another problem and the whole proposal changes in place, with a small table of your first pick beside the new one: what to build, what it has to do, how much work it is, and which number has to move. "Try this one on the phone" opens the prototype for the new choice. Each version keeps what you did to it, so going back brings back your own reason. A version you haven't touched starts from the AI's pick and a sample reason, and the page says so.

## How it ends

The last screen's main button is "Read how I built this", which opens the case study. "Try another scenario" sits beside it and goes back to the first real choice without clearing anything. It used to be one yellow "Start over", which wiped the work and led nowhere.

## Taken out because it got in the way

The question "Is it a fact, or a guess?" was on the first screen twice, and pushed the two answers off the bottom of a phone. It's asked once now. The buttons on the problem and fix cards moved up under their headings, because on a laptop they were below the edge of the screen.

## What to check, and where

| Question | What happens |
|---|---|
| Does changing the problem change the solution? | Yes. Each of the three problems has a different best option, and a test holds that |
| Is it coherent to turn the AI down? | Yes. Everything after it waits for a written reason, then the requirements, prototype and proposal follow the person's choice |
| Can I see what the decision changed? | Yes. Swap the problem on the proposal and the old and new versions sit side by side |
| Do the requirements update? | Yes. Each option brings its own three, each traced to something that was seen |
| Does the prototype reflect the decision? | Yes. It shows only the requirements you kept. Drop one and that part of the phone goes away |
| Can you tell evidence from assumptions? | "Everybody says it" is separated from what somebody watched or counted. What is still unproven is listed in the proposal |
| Does the proposal stand alone? | It prints by itself with the problem, the reason, the cost, the risks and the number to move |

## Functional and simulated

| Works | Simulated |
|---|---|
| The gates, checks, traceability and saved record: the first version's own code | The AI. Its drafts were written in advance and its pick is a fixed rule |
| Every button on the phone changes the phone | Sending, reminding and selling. Nothing leaves the page |
| Printing the proposal, saving the full record | Shelfmate, its customers and every number |

- The reason is filled in for you when you go with the AI, and you can change it. When you don't, the box is empty and you write it.
- Nothing is marked as working until the visitor ticks it, and the proposal says how many are left.
- No target is shown for the number to move, because nobody in the scenario set one.

## Choices and their cost

- **Its own scenario, the first version's rules.** `prototypes/experience/scenario.ts` replaces the scenario in this build and its tests only. The first version still uses Fernwood. Cost: two scenarios.
- **Seller setup instead of trail planning.** The lane is one the author has worked in. The company, figures and findings are invented.
- **One family look.** Archivo, ink, off-white and yellow are shared with the portfolio and the other apps. Green is ProductFoundry's own.
- **Left out on purpose:** classifying all 14 statements, editing requirement wording and choosing risk responses stay in the first version.
- **Browser tests for both apps run in CI**, on the build that gets deployed.

## Still open

1. The first version keeps its own company, Fernwood. Moving it to Shelfmate would correct one oddity: its group-plan option "relies on" a claim that, if true, weakens it.
2. Nothing in the new design links to the first version. The README does.
