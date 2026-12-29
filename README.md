# ProductFoundry

**Turn screenshots of ads into text, connect the words to the numbers, and test what you learn.**

**[Try it](https://jesseliebman.github.io/productfoundry-ai/)** · [Read the case study](https://jesseliebman.github.io/jesse-liebman-portfolio/case-studies/productfoundry-ai/) · [See how a real AI did](https://jesseliebman.github.io/productfoundry-ai/ai-test/)

What does our best ad say? The numbers are in a dashboard, and the words are in screenshots. This demo puts them together for a made-up recipe app called Larder.

1. **The sheet.** Turn each screenshot into text, and let rules check every ad.
2. **Ask it.** See what the good ads share. Then take out the biggest one and see what still holds.
3. **Pick one.** Choose what to test, and say why.
4. **The test.** Get a plan with one change, the number of people and weeks it needs, and what each result will mean.

The company and data are made up, and the AI in the demo is simulated. Separately, a real model was tested on 50 made-up ads. The pictures, answers and scoring are in [`ai-test/`](ai-test), and [this page](docs/AI_TEST_PLAN.md) says how it was scored.

Ran a test of your own? [See if your new ad won, or if it was luck](https://jesseliebman.github.io/productfoundry-ai/your-test/).

## Run it
Built with TypeScript and Vite. Needs Node 22 or later.

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # unit tests
npm run e2e     # browser tests, in your installed Chrome
```

## Copyright
© 2026 Jesse Liebman. All rights reserved. You're welcome to try the demo and read the code, but not to reuse it. See [LICENSE](LICENSE). The [Overpass](prototypes/ads/OVERPASS-LICENSE.txt), [Source Serif](prototypes/ads/SOURCE-SERIF-LICENSE.txt) and [Barlow Condensed](prototypes/ads/BARLOW-CONDENSED-LICENSE.txt) fonts keep their own licenses.

More of my work: [jesseliebman.github.io/jesse-liebman-portfolio](https://jesseliebman.github.io/jesse-liebman-portfolio/)
