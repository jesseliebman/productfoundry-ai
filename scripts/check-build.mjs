// Last step of `npm run build`, so a deploy stops if the wrong app is at the front.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Each page must have its own title and load a script that holds words only that app has. */
const PAGES = [
  { dir: "dist", title: "ProductFoundry: Find out which ad words work", words: "What does our best ad say?" },
  { dir: "dist/ai-test", title: "ProductFoundry: Can a real AI read the ads?", words: "There are no mistakes to show" },
  { dir: "dist/second-version", title: "ProductFoundry · The second version", words: "Why do people quit setup?" },
  { dir: "dist/first-version", title: "ProductFoundry · The first version", words: "Simulated AI draft" },
];
const problems = [];
for (const { dir, title, words } of PAGES) {
  const file = join(dir, "index.html");
  if (!existsSync(file)) { problems.push(`${file} is missing`); continue; }
  const html = readFileSync(file, "utf8"), src = /<script type="module"[^>]* src="([^"]+)"/.exec(html)?.[1];
  if (!html.includes(`<title>${title}</title>`)) problems.push(`${file} is not "${title}"`);
  const icon = /<link rel="icon" href="([^"]+)"/.exec(html)?.[1];
  if (!icon || !existsSync(join(dir, icon))) problems.push(`${file} has no tab icon`);
  if (!src || !readFileSync(join(dir, src), "utf8").includes(words)) problems.push(`${file} does not load the app that says "${words}"`);
}
for (const p of ["dist/share.png", "dist/second-version/share.png"]) if (!existsSync(p)) problems.push(`${p} is missing`);
if (problems.length) { console.error(`Wrong build:\n- ${problems.join("\n- ")}`); process.exit(1); }
console.log("Build checked: the ads demo is the front page, and the two earlier versions are in their own folders.");
