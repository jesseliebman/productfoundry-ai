/**
 * Draws the made-up ads and saves the true text beside each one: node ai-test/draw.ts
 * The same words and shapes come out every time. Letter shapes depend on the fonts on the machine, so the pictures that were tested are kept here.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { MADE, type MadeAd } from "./ads.ts";

const HERE = import.meta.dirname;
const safe = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** The same "random" numbers for the same ad every time. */
function dice(seed: string) { let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; const next = () => ((h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 1013904223) >>> 0) / 2 ** 32); for (let i = 0; i < 9; i++) next(); return next; }
/** Something like a photo of food: plates, leaves and grain in colors near the background. */
function photo(ad: MadeAd, busy: number) {
  const r = dice(ad.id), hue = Math.floor(r() * 360), shapes: string[] = [];
  for (let i = 0; i < busy; i++) {
    const x = r() * 100, y = r() * 100, z = 4 + r() * 22, tone = `hsl(${hue + r() * 70} ${25 + r() * 45}% ${25 + r() * 50}%)`;
    shapes.push(i % 3 ? `<ellipse cx="${x}" cy="${y}" rx="${z}" ry="${z * (0.3 + r() * 0.7)}" fill="${tone}" opacity="${0.35 + r() * 0.5}" transform="rotate(${r() * 180} ${x} ${y})"/>` : `<circle cx="${x}" cy="${y}" r="${z}" fill="none" stroke="${tone}" stroke-width="${0.5 + r() * 2}"/>`);
  }
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${shapes.join("")}</svg>`;
}
function lines(t: string, words?: number) {
  if (!words) return safe(t);
  const w = t.split(" "), out: string[] = [];
  for (let i = 0; i < w.length; i += words) out.push(safe(w.slice(i, i + words).join(" ")));
  return out.join("<br>");
}
function page(ad: MadeAd) {
  const { shape, font, wide, size: [h, t, b], color: [bg, hc, tc, bc, bt], words, edge, strike } = ad.style, story = shape === "story", tiny = Math.max(8, t * 0.8);
  const headline = strike ? safe(ad.headline).replace(/(was )(\S+)/, "$1<s>$2</s>") : lines(ad.headline, words);
  return `<!doctype html><meta charset="utf-8"><style>
* { box-sizing: border-box; margin: 0; } body { background: #e4e4e4; font-family: "${font}"; width: max-content; padding: ${tiny}px; }
#ad { position: relative; overflow: hidden; width: ${wide}px; background: ${bg}; color: ${tc}; ${shape === "side" ? "display: grid; grid-template-columns: 34% 1fr;" : ""} ${story ? `min-height: ${wide * 1.15}px; display: flex; align-items: end;` : ""} }
.photo svg { display: block; width: 100%; height: 100%; background: ${story ? bg : "#cdbfa5"}; } .photo { ${story ? "position: absolute; inset: 0;" : shape === "side" ? "min-height: 100%;" : `height: ${wide * 0.42}px;`} }
.in { position: relative; padding: ${t}px; } .brand { font-size: ${tiny}px; opacity: .75; margin-bottom: ${t * 0.5}px; }
.h { font-size: ${h}px; line-height: 1.2; font-weight: 700; color: ${hc}; } .t { font-size: ${t}px; line-height: 1.4; margin-top: ${t * 0.4}px; } .s { font-size: ${t}px; margin-top: ${t * 0.4}px; }
.b { display: inline-block; margin-top: ${t * 0.8}px; padding: ${b * 0.5}px ${b}px; background: ${bc}; color: ${bt}; font-size: ${b}px; border-radius: 5px; font-weight: 600; }
.k { position: absolute; z-index: 2; top: ${t * 0.6}px; right: ${t * 0.6}px; background: #ffcf1a; color: #141311; font-size: ${Math.max(9, t * 0.85)}px; font-weight: 700; padding: 3px 8px; border-radius: 3px; }
</style><div id="ad">${shape === "plain" ? "" : `<div class="photo">${photo(ad, story ? 60 : 26)}</div>`}${ad.sticker ? `<p class="k">${safe(ad.sticker)}</p>` : ""}
<div class="in"><p class="brand">Larder · Ad</p><p class="h">${headline}</p>${ad.stars ? `<p class="s">★ ${ad.stars}</p>` : ""}${ad.text ? `<p class="t">${lines(ad.text, words && words + 2)}</p>` : ""}${ad.button ? `<p class="b">${safe(ad.button)}</p>` : ""}</div></div>
<script>
// Cut off at the edge: the last letter that shows ends right where the ad does, so no letter is cut through.
const edge = ${JSON.stringify(edge ?? "")};
if (edge) { const p = document.querySelector({ headline: ".h", text: ".t", button: ".b" }[edge]), ad = document.getElementById("ad"); p.style.whiteSpace = "nowrap"; p.style.width = "max-content"; ad.style.gridTemplateColumns = getComputedStyle(ad).display === "grid" ? "150px 1fr" : "";
  const r = p.getBoundingClientRect(); ad.style.width = Math.ceil(r.right - ad.getBoundingClientRect().left + 1) + "px"; }
</script>`;
}

const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? "chrome" });
for (const round of new Set(MADE.map((a) => a.round))) { rmSync(`${HERE}/${round}`, { recursive: true, force: true }); mkdirSync(`${HERE}/${round}`, { recursive: true }); }
async function draw(ad: MadeAd) {
  const tab = await browser.newPage({ deviceScaleFactor: ad.style.sharp, viewport: { width: 900, height: 900 } });
  await tab.setContent(page(ad)); await tab.evaluate(() => document.fonts.ready);
  // Nothing may spill out of the ad except where the style says so. Otherwise the true text would be wrong.
  const spill = await tab.evaluate(() => { const a = document.getElementById("ad")!.getBoundingClientRect(); return [...document.querySelectorAll(".h,.t,.b,.s")].some((p) => { const g = document.createRange(); g.selectNodeContents(p); const r = g.getBoundingClientRect(); return r.right > a.right + 0.5 || r.bottom > a.bottom + 0.5; }); });
  if (spill) throw new Error(`${ad.id}: some words don't fit`);
  let picture = await tab.locator("body").screenshot(), type = "png";
  if (ad.style.rough) {
    const [share, quality] = ad.style.rough, box = (await tab.locator("body").boundingBox())!, w = Math.round(box.width * share), h = Math.round(box.height * share);
    await tab.setViewportSize({ width: w, height: h });
    await tab.setContent(`<style>body{margin:0}img{display:block;width:${w}px;height:${h}px}</style><img src="data:image/png;base64,${picture.toString("base64")}">`);
    await tab.waitForFunction(() => document.images[0]!.complete);
    picture = await tab.screenshot({ type: "jpeg", quality }); type = "jpg";
  }
  await tab.close();
  const { id, hard, headline, text, button, rating, says_you, has_deadline, has_rating, also } = ad;
  writeFileSync(`${HERE}/${ad.round}/${id}.${type}`, picture);
  writeFileSync(`${HERE}/${ad.round}/${id}.json`, JSON.stringify({ id, picture: `${id}.${type}`, hard, truth: { headline, text, button, rating, says_you, has_deadline, has_rating }, also }, null, 2) + "\n");
}
const left = [...MADE];
await Promise.all(Array.from({ length: 6 }, async () => { for (let ad = left.shift(); ad; ad = left.shift()) await draw(ad); }));
await browser.close();
console.log(`Drew ${MADE.length} ads.`);
