/**
 * Sends the pictures to the model, one picture for each request, and saves every answer as it came back.
 *   node ai-test/run.ts trial        the 3 trial ads, once
 *   node ai-test/run.ts round-1      the 50 ads, twice
 *   node ai-test/run.ts round-2 2    round 2, twice, with instructions-2.txt
 * The key comes from ANTHROPIC_API_KEY. It's never written down. Ads that already have an answer are skipped, so a run that stopped can go on.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = "claude-opus-5-6", EFFORT = "medium";
const HERE = import.meta.dirname, [round = "trial", version = "1"] = process.argv.slice(2);
const orNone = { type: ["string", "null"] }, yes = { type: "boolean" };
const SCHEMA = {
  type: "object", additionalProperties: false,
  properties: { headline: orNone, text: orNone, button: orNone, rating: orNone, says_you: yes, has_deadline: yes, has_rating: yes },
  required: ["headline", "text", "button", "rating", "says_you", "has_deadline", "has_rating"],
};
const instructions = readFileSync(`${HERE}/instructions-${version}.txt`, "utf8").trim();
// The SDK would try again by itself and hide it. Here each try is counted, and only the last one is timed.
const client = new Anthropic({ maxRetries: 0, timeout: 120_000 });

async function ask(picture: string, to: string) {
  const image = readFileSync(`${HERE}/${round}/${picture}`).toString("base64");
  const failed: string[] = [];
  for (;;) {
    const sent = new Date(), start = performance.now();
    try {
      const response = await client.messages.create({
        model: MODEL, max_tokens: 16000, output_config: { effort: EFFORT, format: { type: "json_schema", schema: SCHEMA } },
        messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: picture.endsWith("png") ? "image/png" : "image/jpeg", data: image } }, { type: "text", text: instructions }] }],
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

const pictures = readdirSync(`${HERE}/${round}`).filter((f) => !f.endsWith(".json")).sort();
for (let run = 1; run <= (round === "trial" ? 1 : 2); run++) {
  const dir = `${HERE}/answers/${round}-run-${run}`;
  mkdirSync(dir, { recursive: true });
  const left = pictures.map((p) => [p, `${dir}/${p.replace(/\.\w+$/, ".json")}`] as const).filter(([, to]) => !existsSync(to));
  console.log(`${round}, run ${run}: ${left.length} to send`);
  // Four at a time. An error that sending again can't fix stops the run, so a bad key costs nothing.
  await Promise.all(Array.from({ length: 4 }, async () => { for (let next = left.shift(); next; next = left.shift()) await ask(...next).catch((e) => { left.length = 0; throw e; }); }));
}
console.log("Done. Now: node ai-test/score.ts");
