# AI test plan: can a real model read the ads?

Written on 2026-12-25, before any ad was drawn and before the model was called. The commit that added this file is the proof. The bars below don't change after that. If something else in here turns out to be wrong, the change goes under "Changes to this plan" at the end, with the reason.

## The question
The demo turns screenshots of ads into text with a simulated AI. If a real model did that job, could somebody trust what it read?

## What gets tested
- **Model:** Claude Opus 5.6 (`claude-opus-5-6`), through the Claude API, at its default effort, "medium". Effort is how much work the model puts into an answer.
- **One picture for each request.** The model gets the picture and one set of instructions. It never gets the file name, the true text or another ad.
- **What it returns:** headline, text, button and rating score, each of which can be "none", and three yes or no answers: says "you", has a deadline, has a rating.

## The pictures
- **50 made-up ads for round 1,** all for Larder, the made-up company in the demo, so there are no real brands. A script draws them. The true text is what the script drew, saved in a file beside each picture.
- They vary the way real ones do: cut-off text, small type, low contrast, text over a picture, prices and dates, odd line breaks, letters that look alike, and rough copies that were shrunk or saved badly.
- Some have no button, no text under the headline or no rating, to see if the model makes one up.
- **50 more for round 2,** in the same styles with different words. They're written and saved before round 1 runs, so they can't be written to suit the mistakes in it.
- **3 more for the trial.** They check that the script works and what an ad costs. They aren't in the 50 and aren't counted.
- When text is cut off, the true text is only what shows. The cut always falls between letters, never through one.

## What gets measured, and what's good enough

| | How it's counted | Good enough to use |
|---|---|---|
| **Headline** | Read exactly right, out of all the ads | At least 95% |
| **Text** | The same. "None" is right when there is none | At least 90% |
| **Button** | The same | At least 95% |
| **Made-up text** | Ads where the model returned something that isn't in the picture | No ad with invented text |
| **Sorting** | Each of the three yes or no answers, counted separately | At least 95% on each |
| **Mistakes that got past the rules** | Ads with a mistake that the app's length rules didn't flag | No more than 10% of ads |
| **Same answers twice** | Ads where a second run gave all the same answers | At least 95% |
| **Cost** | Average for each ad, from the tokens billed and the list price | 2 cents or less |
| **Time** | The middle ad's time, from sending it to having the whole answer | 10 seconds or less |

**The model is good enough only if it passes all nine.** If it misses one, the page says so at the top. The bar for text is lower because it's longer and nothing in the demo is sorted by it alone. The bar for invented text is zero because nobody would know to look for it.

The first run of round 1 is the result. The second run is only for "same answers twice".

## How each one is counted
- **Exactly right** means every letter, capital, number and mark. Four things don't count as a difference: where a line breaks, curly or straight quotes, "…" or "...", and the length of a dash.
- **Made-up text** is any word the model returned that isn't in the picture. It's split in two:
  - *Misread:* a wrong word standing where a real one is, in an answer with the right number of words.
  - *Invented:* everything else. That's a button, text or rating where there is none, extra words, or the rest of a word that was cut off.
- **Says "you"** goes by the headline, like the demo: "you", "your" or "you'll", but not "young".
- **Has a deadline** means the ad says when the offer or the chance ends. A start date or a cooking time isn't one.
- **Has a rating** means the ad shows a score from customers. "4.8-quart pot" isn't one.
- **The app's length rules** are the ones in the demo: 32 characters for a headline, 60 for text and 14 for a button. They run on what the model returned. A wrong headline, text or button is *caught* if the rules flag that same part, because then somebody would look at it. Everything else *got past*. The rules never look at a rating score or the sorting, so those always get past. I'll also count the times a mistake changed what the rules said.
- **No answer,** such as an error or a refusal, counts as wrong on everything. If the connection fails, the request is sent again, and that's reported.
- **Rounding:** 95% of 50 is 47.5, so it takes 48.

## Which mistakes get shown
The page shows three. The order is set here so they can't be picked to look good: invented text first, then wrong sorting, then other mistakes that got past the rules, then mistakes that were caught. Inside a group, one from each kind of picture, lowest number first. If there are fewer than three, the page shows what there is and says so.

## If the instructions change
If round 1 shows mistakes that clearer instructions could fix, I'll change them once and test on round 2's pictures, with the same bars. Both rounds get reported. Round 1 isn't replaced.

## What this can't show
- 50 is a small test. Even 50 out of 50 would fit a model that gets about 1 in 14 wrong.
- The ads are drawn by a script. Real screenshots are messier.
- An AI, Claude, wrote the ads, the instructions and the scoring, and the model being tested is also Claude. The true text comes from the drawing script, not from a model reading the picture, and the scoring is plain code with no AI in it.

## Changes to this plan
Made on 2026-12-25, after the ads were drawn and before the model was called. No bar changed.
- "Words in the picture" includes the brand name, the "Ad" label, stickers and the line of stars. If one of those turns up in the wrong place, it's a wrong answer but not made-up text.
- Requests go four at a time. The time for an ad is still only that ad's own.

Made on 2026-12-25, still before the model had read any ad. There was no API key to use, so the way the model is reached had to change.
- **The model is the same, but it's called through Claude Code** instead of straight through the API. Every ad gets a new Claude Opus 5.6 at "medium" effort. It has no tools and can't open files, so it sees the picture and the instructions and nothing else about the test. Claude Code adds some text of its own, about 1,200 tokens (a token is a piece of a word), and may answer in more than one step.
- **Cost and time are reported but no longer count toward the result.** Both now include what Claude Code adds. Cost is an estimate: the tokens used, at the API's list price. Nothing is billed that way, because the run uses a Claude plan. So "good enough" now means passing the other seven, and the page has to say cost and time weren't properly tested.
- The other bars, the ads, the instructions and the counting are the same.
