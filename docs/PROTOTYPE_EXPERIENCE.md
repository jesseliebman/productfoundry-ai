# Experience prototype

**Status: a design prototype for review. It is not the live app and is not deployed.** The live build (`npm run build`) does not include it.

## Run it

```bash
npm ci
npm run prototype
```

Then open the address it prints. `npm run e2e:prototype` runs its browser tests.

## The question it answers

*Too many people quit before they finish setup. Everybody has a theory. What should we build?*

Shelfmate is a fictional tool that helps small shops sell online. The page follows one sentence from leadership until it is something you could pay for. You make the decisions: is it a fact or a guess, which problem, which fix, and why. Change one and everything after it moves.

## The most important product decision

**The AI can draft anything, and it can't decide.** The AI's pick is marked as its pick, and nothing is chosen until a person chooses it. Go against the AI and the work stops until you write down why. The reason then travels with the proposal.

## How somebody gets through it without help

It opens with a short card that says what the app answers, then offers a walkthrough of the real controls. Skip is there at every step, and "Show me around" brings it back. A first-time reader asked for it: they couldn't tell where the controls were or what to look at.

One screen at a time, with one thing to do on it. The button that moves you on is yellow and always in the same corner. When there is something to do first, that spot says what it is. Going back is one button, and the browser's own Back works too.

The first version was one long page with controls at the top. Its buttons worked, but what they changed was further down, so pressing them looked like nothing happened. Two rules came out of that, and browser tests hold both at phone and laptop size:

1. Whatever a press changes is on the screen when you press it.
2. Every screen shows what to do next without scrolling.

## What to check, and where

| Question | What happens |
|---|---|
| Does changing the problem change the solution? | Yes. Each of the three problems has a different best option, and a test holds that |
| Is it coherent to turn the AI down? | Yes. Everything after it waits for a written reason, then the requirements, prototype and proposal follow the person's choice |
| Do the requirements update? | Yes. Each option brings its own three, each traced to something that was seen |
| Does the prototype reflect the decision? | Yes. It shows only the requirements you kept. Drop one and that part of the phone goes away |
| Can you tell evidence from assumptions? | "Everybody says it" is separated from what somebody watched or counted. What is still unproven is listed in the proposal |
| Does the proposal stand alone? | It prints by itself with the problem, the reason, the cost, the risks and the number to move |

## Functional and simulated

| Works | Simulated |
|---|---|
| The gates, checks, traceability and saved record: the live app's own code | The AI. Its drafts were written in advance and its pick is a fixed rule |
| Every button on the phone changes the phone | Sending, reminding and selling. Nothing leaves the page |
| Printing the proposal, saving the full record | Shelfmate, its customers and every number |

- The reason is filled in for you when you go with the AI, and you can change it. When you don't, the box is empty and you write it.
- Nothing is marked as working until the visitor ticks it, and the proposal says how many are left.
- No target is shown for the number to move, because nobody in the scenario set one.

## Choices and their cost

- **Its own scenario, the live app's rules.** `prototypes/experience/scenario.ts` replaces the live scenario in the prototype's build and tests only. The live app still uses Fernwood. Cost: two scenarios until one is chosen.
- **Seller setup instead of trail planning.** The lane is one the author has worked in. The company, figures and findings are invented.
- **One family look.** Archivo, ink, off-white and yellow are shared with the portfolio and the other apps. Green is ProductFoundry's own.
- **Left out on purpose:** classifying all 14 statements, editing requirement wording and choosing risk responses stay in the live app.
- **Prototype browser tests are not in CI.** Its unit tests are.

## Decisions needed before any of this goes live

1. Does this replace the live app's opening, sit in front of it, or stay a prototype?
2. Does the live app move from Fernwood to Shelfmate? That would also correct one oddity: the live group-plan option "relies on" a claim that, if true, weakens it.
