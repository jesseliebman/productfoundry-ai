/**
 * Shows the pictures to the model, one new Claude for each picture, and saves every answer as it came back.
 *   node ai-test/run.ts trial              the 3 trial ads, once
 *   node ai-test/run.ts round-1 --yes      the 50 ads, twice
 *   node ai-test/run.ts round-2 --yes 2    round 2, twice, with instructions-2.txt
 * It needs Claude Code, signed in. Each Claude has no tools and starts in an empty folder, so it can't see the true text.
 * Without --yes, a round only says what it would use. Ads that already have an answer are skipped, so a run that stopped can go on.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cents, read, type Saved } from "./score.ts";

const MODEL = "claude-opus-5-6", EFFORT = "medium", SYSTEM = "You read screenshots of ads.";
const HERE = import.meta.dirname, said = process.argv.slice(2), go = said.includes("--yes"), [round = "trial", version = "1"] = said.filter((a) => a !== "--yes");
const orNone = { type: ["string", "null"] }, yes = { type: "boolean" };
const SCHEMA = {
  type: "object", additionalProperties: false,
  properties: { headline: orNone, text: orNone, button: orNone, rating: orNone, says_you: yes, has_deadline: yes, has_rating: yes },
  required: ["headline", "text", "button", "rating", "says_you", "has_deadline", "has_rating"],
};
function stop(why: string): never { console.log(why); process.exit(1); }
const folder = (run: number, of = round) => `${HERE}/answers/${of}-run-${run}`;
const answers = (dir: string) => (existsSync(dir) ? readdirSync(dir).map((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) as Saved) : []);
const average = (all: Saved[]) => all.reduce((n, a) => n + cents(a), 0) / all.length;
const EMPTY = mkdtempSync(join(tmpdir(), "ad-reader-"));

/** One new Claude, one picture. Gives back everything it answered with. */
function ask(instructions: string, picture: string): Promise<Pick<Saved, "steps" | "result">> {
  const data = readFileSync(`${HERE}/${round}/${picture}`).toString("base64"), media_type = picture.endsWith("png") ? "image/png" : "image/jpeg";
  const claude = spawn("claude", ["-p", "--model", MODEL, "--effort", EFFORT, "--tools", "", "--system-prompt", SYSTEM, "--setting-sources", "", "--strict-mcp-config", "--no-session-persistence",
    "--json-schema", JSON.stringify(SCHEMA), "--input-format", "stream-json", "--output-format", "stream-json", "--verbose"], { cwd: EMPTY });
  let out = "", err = "";
  claude.stdout.on("data", (d) => { out += d; });
  claude.stderr.on("data", (d) => { err += d; });
  claude.stdin.on("error", () => { /* it closed early, and "close" below says why */ });
  claude.stdin.end(JSON.stringify({ type: "user", message: { role: "user", content: [{ type: "image", source: { type: "base64", media_type, data } }, { type: "text", text: instructions }] } }) + "\n");
  return new Promise((done, fail) => {
    claude.once("error", fail);
    claude.once("close", () => {
      const all = out.split("\n").filter(Boolean).map((l) => JSON.parse(l)), result = all.find((m) => m.type === "result");
      if (!result) return fail(new Error(err.trim() || "Claude Code gave no answer"));
      // Only what the model said and what it used. The rest is about this machine.
      const { subtype, is_error, stop_reason, num_turns, duration_ms, duration_api_ms, usage, modelUsage, structured_output } = result;
      done({ steps: all.filter((m) => m.type === "assistant").map((m) => ({ model: m.message.model, content: m.message.content })),
        result: { subtype, is_error, stop_reason, num_turns, duration_ms, duration_api_ms, usage, modelUsage, structured_output, said: result.result } });
    });
  });
}
async function save(instructions: string, picture: string, to: string) {
  const failed: string[] = [];
  for (;;) {
    const sent = new Date().toISOString();
    try {
      const answer = await ask(instructions, picture);
      // An unusable answer is a result, so it's saved. A broken connection or a used-up plan isn't, so it's sent again.
      if (answer.result.is_error && answer.result.subtype === "success") throw new Error(String(answer.result.said));
      writeFileSync(to, JSON.stringify({ picture, instructions: Number(version), effort: EFFORT, sent, failed_tries: failed, ...answer }, null, 1) + "\n");
      return;
    } catch (e) {
      failed.push(e instanceof Error ? e.message.slice(0, 200) : String(e));
      if (failed.length > 3) throw e;
      await new Promise((r) => setTimeout(r, 5000 * failed.length));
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
  console.log(`${left} readings at about ${each.toFixed(2)} cents each at the API's list price: about $${((left * each) / 100).toFixed(2)}.`);
  if (!go) stop("Nothing was sent. Add --yes to run it.");
}
for (let run = 1; run <= RUNS; run++) {
  mkdirSync(folder(run), { recursive: true });
  const left = pictures.map((p) => ({ picture: p, to: `${folder(run)}/${p.slice(0, p.lastIndexOf("."))}.json` })).filter((x) => !existsSync(x.to));
  console.log(`${round}, run ${run}: ${left.length} to send`);
  let wrong: unknown;
  // Four at a time. Something that sending again can't fix stops the run.
  await Promise.all([1, 2, 3, 4].map(async () => {
    for (let next = left.shift(); next && !wrong; next = left.shift()) await save(instructions, next.picture, next.to).catch((e) => { wrong = e; });
  }));
  if (wrong) stop(`Stopped: ${wrong instanceof Error ? wrong.message : String(wrong)}\nThe answers so far are saved. Run the same command to go on.`);
}
if (round === "trial") {
  const done = answers(folder(1));
  for (const a of done) console.log(`${a.picture}: ${(a.result.duration_ms / 1000).toFixed(1)} seconds, ${a.result.num_turns} step(s), ${cents(a).toFixed(2)} cents\n  ${JSON.stringify(read(a))}`);
  console.log(`About ${average(done).toFixed(2)} cents an ad. Round 1 is 100 readings, so about $${average(done).toFixed(2)}.`);
} else console.log("Done. Now: node ai-test/score.ts");
