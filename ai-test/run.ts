/**
 * Sends the pictures to the model, one picture for each request, and saves every answer as it came back.
 *   node ai-test/run.ts trial        the 3 trial ads, once
 *   node ai-test/run.ts round-1      the 50 ads, twice
 *   node ai-test/run.ts round-2 2    round 2, twice, with instructions-2.txt
 * It asks for the key and doesn't show it, unless ANTHROPIC_API_KEY is set. The key is never written down.
 * A round says what it should cost, going by the trial, and waits for a yes.
 * Ads that already have an answer are skipped, so a run that stopped can go on.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import Anthropic from "@anthropic-ai/sdk";
import { cents, read, type Saved } from "./score.ts";

const MODEL = "claude-opus-5-6", EFFORT = "medium";
const HERE = import.meta.dirname, [round = "trial", version = "1"] = process.argv.slice(2);
const orNone = { type: ["string", "null"] }, yes = { type: "boolean" };
const SCHEMA = {
  type: "object", additionalProperties: false,
  properties: { headline: orNone, text: orNone, button: orNone, rating: orNone, says_you: yes, has_deadline: yes, has_rating: yes },
  required: ["headline", "text", "button", "rating", "says_you", "has_deadline", "has_rating"],
};

/** Asks a question in the terminal. A hidden answer isn't shown as it's typed. */
function question(text: string, hidden = false): Promise<string> {
  process.stdout.write(text);
  const silent = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const lines = createInterface({ input: process.stdin, output: hidden ? silent : process.stdout, terminal: Boolean(process.stdin.isTTY) });
  return new Promise((answer) => {
    let said = "";
    lines.once("line", (line) => { said = line.trim(); lines.close(); });
    lines.once("close", () => { if (hidden) process.stdout.write("\n"); answer(said); });
  });
}
function stop(why: string): never { console.log(why); process.exit(1); }
const folder = (run: number, of = round) => `${HERE}/answers/${of}-run-${run}`;
const answers = (dir: string) => (existsSync(dir) ? readdirSync(dir).map((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) as Saved) : []);
const average = (all: Saved[]) => all.reduce((n, a) => n + cents(a), 0) / all.length;

async function ask(client: Anthropic, instructions: string, picture: string, to: string) {
  const data = readFileSync(`${HERE}/${round}/${picture}`).toString("base64"), failed: string[] = [];
  for (;;) {
    const sent = new Date(), start = performance.now();
    try {
      const response = await client.messages.create({
        model: MODEL, max_tokens: 16000, output_config: { effort: EFFORT, format: { type: "json_schema", schema: SCHEMA } },
        messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: picture.endsWith("png") ? "image/png" : "image/jpeg", data } }, { type: "text", text: instructions }] }],
      });
      writeFileSync(to, JSON.stringify({ picture, instructions: Number(version), effort: EFFORT, sent: sent.toISOString(), ms: Math.round(performance.now() - start), failed_tries: failed, response }, null, 1) + "\n");
      return;
    } catch (e) {
      const again = e instanceof Anthropic.APIConnectionError || e instanceof Anthropic.RateLimitError || e instanceof Anthropic.InternalServerError;
      failed.push(e instanceof Anthropic.APIError ? `${e.status ?? "no connection"} ${e.name}` : String(e));
      if (!again || failed.length > 4) throw e;
      await new Promise((r) => setTimeout(r, 3000 * failed.length));
    }
  }
}

const pictures = existsSync(`${HERE}/${round}`) ? readdirSync(`${HERE}/${round}`).filter((f) => !f.endsWith(".json")).sort() : [];
if (!pictures.length) stop(`There are no pictures for "${round}".`);
if (!existsSync(`${HERE}/instructions-${version}.txt`)) stop(`There is no instructions-${version}.txt.`);
const instructions = readFileSync(`${HERE}/instructions-${version}.txt`, "utf8").trim(), RUNS = round === "trial" ? 1 : 2;

if (round !== "trial") {
  const trial = answers(folder(1, "trial"));
  if (!trial.length) stop("Run the trial first: node ai-test/run.ts trial");
  const left = pictures.length * RUNS - answers(folder(1)).length - answers(folder(2)).length, each = average(trial);
  const said = await question(`${left} requests at about ${each.toFixed(2)} cents each: about $${((left * each) / 100).toFixed(2)}. Type yes to go on: `);
  if (said.toLowerCase() !== "yes") stop("Stopped. Nothing was sent.");
}
const key = process.env.ANTHROPIC_API_KEY || (await question("Paste your Claude API key. It isn't shown or saved: ", true));
if (!key) stop("No key, so nothing was sent.");
// The SDK would try again by itself and hide it. Here each try is counted, and only the last one is timed.
const client = new Anthropic({ apiKey: key, maxRetries: 0, timeout: 120_000 });

for (let run = 1; run <= RUNS; run++) {
  mkdirSync(folder(run), { recursive: true });
  const left = pictures.map((p) => ({ picture: p, to: `${folder(run)}/${p.slice(0, p.lastIndexOf("."))}.json` })).filter((x) => !existsSync(x.to));
  console.log(`${round}, run ${run}: ${left.length} to send`);
  let wrong: unknown;
  // Four at a time. An error that sending again can't fix stops the run.
  await Promise.all([1, 2, 3, 4].map(async () => {
    for (let next = left.shift(); next && !wrong; next = left.shift()) await ask(client, instructions, next.picture, next.to).catch((e) => { wrong = e; });
  }));
  if (wrong) stop(`Stopped: ${wrong instanceof Error ? wrong.message : String(wrong)}\nThe answers so far are saved. Run the same command to go on.`);
}
if (round === "trial") {
  const done = answers(folder(1));
  for (const a of done) console.log(`${a.picture}: ${(a.ms / 1000).toFixed(1)} seconds, ${cents(a).toFixed(2)} cents\n  ${JSON.stringify(read(a))}`);
  console.log(`About ${average(done).toFixed(2)} cents an ad. Round 1 is 100 requests, so about $${average(done).toFixed(2)}.`);
} else console.log("Done. Now: node ai-test/score.ts");
