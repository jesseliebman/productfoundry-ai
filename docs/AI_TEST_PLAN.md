# How the AI test was scored

Can a real AI model read ads from screenshots well enough to trust? [See the result.](https://jesseliebman.github.io/productfoundry-ai/ai-test/)

## The test
- **Model:** Claude Opus 5.6, at "medium" effort, run through Claude Code. The bars below were set before it ran, on 25 December 2026.
- **Ads:** 50 made-up ads for Larder, the made-up company in the demo. They include cut-off words, small type, low contrast and look-alike letters. Some have no button, text or rating, to see if the model makes one up.
- **True text:** a script drew the ads, so the right answer is the words it was given.
- **What the model saw:** one picture and one set of instructions at a time, with no tools.
- **What it returned:** the headline, text, button and rating, and whether the ad says "you", has a deadline or has a rating.

## The bars

| | What counts | Needed |
|---|---|---|
| **Headline** | Exactly right | 95% |
| **Text** | Exactly right, including "none" | 90% |
| **Button** | Exactly right, including "none" | 95% |
| **Invented text** | Words that aren't in the picture | None |
| **Sorting** | Each yes or no answer, counted separately | 95% each |
| **Mistakes that got past the rules** | Ads with a mistake the app's length rules didn't flag | 10% of ads at most |
| **Same answers twice** | A second run gives all the same answers | 95% |

The model had to pass all of them. Cost and time are reported but aren't part of the score, because Claude Code adds text of its own to each request.

## How it was counted
- **Exactly right** means every letter, capital, number and mark. Line breaks, curly or straight quotes, kinds of dots and lengths of dashes don't count as a difference.
- **Invented** means a button, text or rating where there is none, extra words, or the rest of a word that was cut off. A wrong word in place of a real one is a misread, which still counts as wrong.
- **No answer** counts as wrong on everything.
- The first run is the result. The second only checks that the answers stay the same.
- The counting is [plain code](../ai-test/score.ts), with no AI in it.

## What it can't show
- 50 ads is a small test. Even 50 out of 50 would fit a model that gets about 1 in 14 wrong.
- Real screenshots are messier than ads drawn by a script.
- Claude wrote the ads, the instructions and the scoring, and Claude is also the model that was tested.
