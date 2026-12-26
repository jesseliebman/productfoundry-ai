# ProductFoundry

**What does our best ad say? The numbers are in a dashboard and the words are in screenshots. Turn them into text, connect the two, and test what you learn.**

> Portfolio project. **Fictional company, synthetic data, built from scratch.** No employer code, data, or branding. **All AI output is simulated**: it was written in advance and labeled. The demo never calls a model, and no account, API key, or paid service is needed. Separately, a real model was tested on the same job, and [the AI test](https://jesseliebman.github.io/productfoundry-ai/ai-test/) shows how it did.

**Try it:** https://jesseliebman.github.io/productfoundry-ai/

## The four steps
Four screens, on a made-up recipe app called Larder:

1. **The sheet.** It has a column for everything except what an ad says. That's in a screenshot. Decide what to do first. Then, on the same page, the simulated AI turns a screenshot into text, and rules check every ad. Some are cut off, one isn't showing and one never ran.
2. **Ask it.** The numbers are connected. Ask what the good ads share, then take out the biggest one and see whether the trend still holds, and how often luck alone would do that. You can't go on until you've taken it out once.
3. **Pick one.** The AI goes by the biggest average, which is the one that falls apart. Agree or not, say why.
4. **The test.** An old headline against a new one with one thing added, how many people it needs, the gap that counts, and who decided what. Save it as a file, which has everything.

Every number shown is worked out from the 14 ads in `prototypes/ads/data.ts`. The rules are in `prototypes/ads/model.ts`.

## Run locally (Node 22+)
```powershell
npm install
npm run dev        # http://localhost:5173
npm test           # the rules, the numbers and the AI test
npm run e2e        # real-browser tests of the production build (uses your installed Chrome; E2E_CHANNEL=msedge for Edge)
npm run typecheck
npm run build      # the site in dist/, checked
```

## Layout
```
prototypes/ads/        data.ts, model.ts (rules), main.ts (screens), flow.ts and frame.css (the step bar and the look), ai-test/ (the AI test page)
ai-test/               The test of a real model: 50 made-up ads, their true text, every answer, and the scripts
tests/ads.test.ts      the numbers, rules, plan and share tags
docs/                  ACCEPTANCE_CRITERIA, ARCHITECTURE, DECISIONS, VERIFICATION
```

## Documentation
[Acceptance criteria and journey](docs/ACCEPTANCE_CRITERIA.md) · [Architecture](docs/ARCHITECTURE.md) · [Decisions](docs/DECISIONS.md) · [Verification log](docs/VERIFICATION.md)

## Security and IP notes
Page text is added as text, never as HTML. No network calls, analytics, or secrets.

## Copyright
© 2026 Jesse Liebman. All rights reserved. This is a portfolio project, not open source: you're welcome to try the demo and read the code, but not to reuse it. See [LICENSE](LICENSE).

The [Overpass](prototypes/ads/OVERPASS-LICENSE.txt), [Source Serif](prototypes/ads/SOURCE-SERIF-LICENSE.txt) and [Barlow Condensed](prototypes/ads/BARLOW-CONDENSED-LICENSE.txt) fonts keep their own licenses.

## Deliberately excluded
A live AI model, accounts or saved work, and importing real ads.
