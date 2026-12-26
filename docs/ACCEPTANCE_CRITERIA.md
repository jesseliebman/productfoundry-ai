# ProductFoundry: acceptance criteria

Sections A to I were about the two older apps and went when they did (ADR-038). They are in git at `8c57a0e`.

## J. The ads demo: numbers that hold up
| ID | Criterion | Test |
|---|---|---|
| AD-01 | Once Holiday pies is out, each trend says how often luck alone makes a gap that big: "you" about 1 time in 330, a deadline 40 times in 100, a rating 1 time in 165. The pick and the proposal say it too, all under "How sure is this?" No trend is called worth testing or unproven when luck would do it 5 times in 100 or more | U/B |
| AD-02 | Both ads that ran twice show their gap with a likely range, and "too much to be luck" shows only when both ranges stay above no difference | U/B |
| AD-03 | The test says, before it starts, how many people see each version, the smallest gap that counts, and what to do either way. Luck alone passes about 2 times in 100, and a gain of the size it's built for passes more than 8 times in 10 | U/B |
| AD-04 | The estimate is a range counted from signups, with what it assumes in the proposal. A trend that no ad ran both ways gets no number, and one that falls apart gets no gain | U/B |
| AD-05 | Every line of the proposal on the screen is in the saved plan, for every trend, with a fact or a hunch behind it | U/B |
| AD-06 | With every ad in, a deadline has the biggest gap and the simulated AI picks it. Without Holiday pies it falls apart | U/B |
| AD-07 | Each new headline keeps every word of the old one, adds one thing and fits in 32 characters. The two ads that ran both ways differ only in saying "you" or "your" | U |
| AD-08 | No rating is made up. The rating headline has a blank, and the screen and the file say it can't run until somebody has a real rating and legal has checked it | U/B |
| AD-09 | Each verdict shows one number. The rest is under "How sure is this?", and nothing is lost | U/B |
| AD-10 | Under "How sure is this?" once Holiday pies is taken out, and in the proposal, one line says it brought 96 of 276 signups and asks why | U/B |
| AD-11 | "Pick a trend" is hidden until Holiday pies has been taken out once, and taking it out is the only filled button until then. A reload keeps this | U/B |
| AD-12 | A reason is asked for whether the visitor agrees with the AI or not. It takes one press, and every reason is in view at 345x740 as soon as the AI's pick is chosen | B |
| AD-13 | The proposal and the file say what the visitor decided and what the app decided | U/B |
| AD-14 | With its folds closed, every proposal is under 1,700px tall at 345px wide | B |
| AD-15 | `ai-test/` leads with the result, names the model and the date, and says the ads are made up and that 50 is a small test | U/B |
| AD-16 | Its numbers come from the saved answers, and counting them again gives the same result | U |
| AD-17 | The first step and the last one link to it, and Back returns to the same place. The page calls no model | U/B |
| AD-18 | The demo is four steps, and each name shows on a phone. The sheet, the screenshot and the check are one step, and Back goes through its parts | U/B |
| AD-19 | Choosing what to do first comes before being told how good the choice was | B |
| AD-20 | At 345px wide, every screen before the proposal has 170 words or fewer, the frame included, and is under 1,280px tall | B |

## Sign-off rule
A criterion is "met" only with a passing test or a recorded check in `docs/VERIFICATION.md`.
