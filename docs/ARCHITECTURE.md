# ProductFoundry Architecture

One static site, in `prototypes/ads/`. `npm run build` writes it to `dist/`, and that folder is what gets deployed.

| Address | What it is | Code |
|---|---|---|
| `/` | The ads demo, in five steps | `prototypes/ads/` |
| `/ai-test/` | How a real AI did on the same job, from saved answers | `prototypes/ads/ai-test/`, `ai-test/` |

- `data.ts` holds the 14 made-up ads. Every number on the page is worked out from it.
- `model.ts` holds the rules: what each trend's numbers can hold, what the test needs, and the saved proposal. It has no page code, so unit tests run it directly.
- `main.ts` draws the screens. `flow.ts` is the step bar, Back, the one button and the address.
- `frame.css` is the frame and look. `style.css` has what the screens add.
- `dom.ts` builds page elements from text, never from HTML. Tests check that, and that nothing is stored or sent.

What somebody picked is in the address, so a reload comes back to the same place. A shared link starts at the beginning, so nobody else's choices are called yours.

## Old addresses
There used to be two older apps, at `second-version/` and `first-version/`. Each is now a small page that sends people to the demo. `scripts/check-build.mjs` stops a build where one of them is missing or holds an app. The old code is in git, up to commit `8c57a0e`.
