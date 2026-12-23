// Last step of `npm run build`, so a deploy stops if the wrong app is at the front.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Each page must have its own title and load a script that holds words only that app has. */
const PAGES = [
  { dir: "dist", title: "ProductFoundry", words: "Read how I built this" },
  { dir: "dist/first-version", title: "ProductFoundry AI · Decision lab demo", words: "Simulated AI draft" },
];
const problems = [];
for (const { dir, title, words } of PAGES) {
  const file = join(dir, "index.html");
  if (!existsSync(file)) { problems.push(`${file} is missing`); continue; }
  const html = readFileSync(file, "utf8"), src = /<script type="module"[^>]* src="([^"]+)"/.exec(html)?.[1];
  if (!html.includes(`<title>${title}</title>`)) problems.push(`${file} is not "${title}"`);
  if (!src || !readFileSync(join(dir, src), "utf8").includes(words)) problems.push(`${file} does not load the app that says "${words}"`);
}
if (problems.length) { console.error(`Wrong build:\n- ${problems.join("\n- ")}`); process.exit(1); }
console.log("Build checked: the new design is the front page, and the first version is at first-version/.");
