/**
 * Draws prototypes/experience/public/share.png, the picture shown when the link is shared. Type and colour only, so it can't go stale.
 * Run it by hand after changing the words: node scripts/share-picture.mjs
 */
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";

const font = readFileSync(new URL("../prototypes/experience/overpass.woff2", import.meta.url)).toString("base64");
const html = `<!doctype html><style>
@font-face { font-family: Overpass; src: url(data:font/woff2;base64,${font}) format("woff2"); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; padding: 64px 72px; background: #12382b; color: #fff; font-family: Overpass; display: flex; flex-direction: column; justify-content: space-between; }
.brand { display: flex; align-items: center; gap: 20px; font-size: 40px; font-weight: 700; }
.brand i { width: 30px; height: 30px; background: #ffcf1a; }
h1 { font-size: 92px; line-height: 1.04; text-wrap: balance; font-weight: 700; letter-spacing: -0.02em; }
h1 b { display: block; font-weight: inherit; color: #ffcf1a; }
p { font-size: 34px; font-weight: 600; } small { display: block; margin-top: 10px; font-size: 26px; font-weight: 500; }
</style><div class="brand"><i></i>ProductFoundry</div><h1>Everybody knows why people quit.<b>Nobody measured it.</b></h1><p>Pick the problem, pick the fix, and say why.<small>Made-up company, simulated AI.</small></p>`;
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "prototypes/experience/public/share.png" });
await browser.close();
