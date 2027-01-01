// Scores how much each landmark looks like the real one, for /dev/metrics. It asks Claude only about landmarks whose pictures changed since they were last scored.
//   ANTHROPIC_API_KEY=... COMMIT=... node site/scripts/realism/score.mjs PICTURES STATE     PICTURES is from shoot.mjs. DRY=1 only counts
// STATE holds `realism.json`, which the page reads, and `realism-seen.json`, a tiny version of each picture as it was when it was scored. Both are kept on the branch `measurements`.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const MODEL = "claude-sonnet-5-6", READINGS = 3, JUDGE = "Claude Sonnet 5.6, daily";
const METHOD = "the same camera every day, one openly licensed Wikimedia Commons photo per landmark, median of three blind readings; only landmarks whose picture changed are read again";
/** Dollars for a million tokens in the Batch API, half of the usual price. Checked 2026-12-31. */
const PRICE = { input: 1, output: 5 }, MOST_TOKENS = 3000;
const WIDE = 64, TALL = 40;
const keyOf = (l) => `${l.place}/${l.id}`;

/** A picture in 64 by 40 grays, as text. */
export async function tiny(file) {
  const { default: sharp } = await import("sharp");
  return (await sharp(file).resize(WIDE, TALL, { fit: "fill" }).grayscale().raw().toBuffer()).toString("base64");
}
/** How much of a picture changed, from 0 to 1: the share of its spots that are clearly lighter or darker. */
export function changed(before, after) {
  const a = Buffer.from(before, "base64"), b = Buffer.from(after, "base64");
  if (a.length !== b.length) return 1;
  let n = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 8) n++;
  return n / a.length;
}
/** Less than this is weather and traffic, not work on the landmark. */
export const ENOUGH = 0.01;

/** The landmarks to read: those without a score, and those with a picture that changed. `now` and `seen` map a landmark to its tiny pictures. One without pictures today is left alone. */
export const toRead = (landmarks, now, seen, scored) => landmarks.filter((l) => {
  const mine = now[keyOf(l)], old = seen[keyOf(l)];
  return mine && (!scored.has(keyOf(l)) || !old || old.length !== mine.length || mine.some((p, i) => changed(old[i], p) >= ENOUGH));
});

export const RULES = `You compare a 3D model of a landmark with a photo of the real one, and say how much alike they look.
The first picture is a photo of the real landmark. The others show the model from several sides, on a stylized city map. It stands in the middle of each of them.
Judge only the landmark itself: its overall shape and proportions first, then its main parts, then colors and materials, then details. The photo may show only one side.
Don't count against the model: the simple style of the map, the light, the weather, the season, people, cars, plants, scaffolding, or what stands around the landmark. Something that stands in front of it hides only what it hides.
Give a whole number from 0 to 100:
0 to 20: a plain block, or something else entirely.
21 to 40: the rough size or outline is right, but nobody would recognize it.
41 to 60: recognizable from its outline, with important parts wrong or missing.
61 to 80: clearly this landmark, with its main parts in place and some wrong or missing.
81 to 95: a faithful model, with only details missing.
96 to 100: hard to improve at this scale.
First name in one short sentence the most important difference.`;
const SCHEMA = { type: "object", properties: { difference: { type: "string" }, score: { type: "integer" } }, required: ["difference", "score"], additionalProperties: false };

/** The questions for one landmark. Each reading is a question of its own, so none knows of another. */
export const questions = (l, n, photo, views) => Array.from({ length: READINGS }, (_, i) => ({
  custom_id: `${n}-${i}`,
  params: {
    model: MODEL, max_tokens: MOST_TOKENS, thinking: { type: "adaptive" }, output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } }, system: RULES,
    messages: [{ role: "user", content: [{ type: "text", text: `The landmark is ${l.name} in ${l.city}. The photo:` }, picture(photo), { type: "text", text: "The model:" }, ...views.map(picture)] }],
  },
}));
const picture = (bytes) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: bytes.toString("base64") } });

/** The middle of a landmark's readings, or null when one is missing. */
export function middleOf(said) {
  const all = said.map((t) => { try { return JSON.parse(t).score; } catch { return null; } });
  return all.length === READINGS && all.every((n) => Number.isInteger(n) && n >= 0 && n <= 100) ? all.sort((a, b) => a - b)[1] : null;
}

/** Today's snapshot: new scores where there are any, and the last ones otherwise. */
export const snapshotOf = (landmarks, last, scores, { date, commit }) => ({
  date, judge: JUDGE, method: METHOD, note: `${scores.size} read again`,
  landmarks: landmarks.flatMap((l) => {
    const k = keyOf(l), old = last?.landmarks.find((m) => keyOf(m) === k);
    return scores.has(k) ? [{ place: l.place, id: l.id, name: l.name, score: scores.get(k), commit }] : old ? [old] : [];
  }),
});
/** Every day of the last five weeks and one of each week before, so the file stays small. */
export function thin(snapshots) {
  const day = (s) => Date.parse(s.date) / 86400e3, sorted = [...snapshots].sort((a, b) => a.date.localeCompare(b.date)), end = day(sorted.at(-1));
  return sorted.filter((s, i) => end - day(s) <= 35 || i === 0 || Math.floor(day(s) / 7) !== Math.floor(day(sorted[i - 1]) / 7));
}

/** Commons limits how often one address may ask: one photo at a time, 3 seconds apart, and as long a wait as it says. */
export async function politely(url, { ask = fetch, wait = (s) => new Promise((r) => setTimeout(r, s * 1000)) } = {}) {
  for (let i = 0; ; i++) {
    await wait(3);
    const r = await ask(url, { headers: { "User-Agent": "landmark-photo-reader/1.0" } });
    if (r.status !== 429 || i === 5) return r;
    await wait(Math.min(Number(r.headers.get("retry-after")) || 60, 600));
  }
}

async function main() {
  const [pictures, state] = process.argv.slice(2), { COMMIT: commit, DRY: dry } = process.env;
  if (!pictures || !state || !/^[0-9a-f]{40}$/.test(commit ?? "")) throw new Error("COMMIT=... node score.mjs PICTURES STATE");
  const landmarks = JSON.parse(readFileSync(new URL("landmarks.json", import.meta.url), "utf8")), date = new Date().toISOString().slice(0, 10);
  const read = (name, none) => (existsSync(join(state, name)) ? JSON.parse(readFileSync(join(state, name), "utf8")) : none);
  const { snapshots } = read("realism.json", { snapshots: [] }), seen = read("realism-seen.json", {}), last = [...snapshots].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const files = (l) => l.views.map((_, i) => join(pictures, `${l.place.replace("/", "_")}_${l.id}_${i}.jpg`)), now = {};
  for (const l of landmarks) if (files(l).every((f) => existsSync(f))) now[keyOf(l)] = await Promise.all(files(l).map(tiny));
  const list = toRead(landmarks, now, seen, new Set(last?.landmarks.map(keyOf))), scores = new Map();
  console.log(`${Object.keys(now).length} of ${landmarks.length} landmarks have pictures. To read: ${list.map(keyOf).join(" ") || "none"}`);
  if (dry) return;
  if (list.length) {
    const { default: Anthropic } = await import(process.env.ANTHROPIC_SDK ? pathToFileURL(process.env.ANTHROPIC_SDK).href : "@anthropic-ai/sdk"), claude = new Anthropic();
    const { default: sharp } = await import("sharp"), requests = [];
    for (const [n, l] of list.entries()) {
      const r = await politely(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(l.photo.file)}?width=1280`);
      if (!r.ok) { console.warn(`${keyOf(l)}: its photo answered ${r.status}`); continue; }
      const photo = await sharp(Buffer.from(await r.arrayBuffer())).resize(1024, 1024, { fit: "inside" }).jpeg({ quality: 85 }).toBuffer();
      requests.push(...questions(l, n, photo, files(l).map((f) => readFileSync(f))));
    }
    // One batch may hold at most 256 MB, and these pictures come close to that together.
    const batches = [];
    for (let i = 0; i < requests.length; i += 90) batches.push(await claude.messages.batches.create({ requests: requests.slice(i, i + 90) }));
    const until = Date.now() + 5 * 3600e3;
    const said = new Map(), used = { input: 0, output: 0 };
    for (let batch of batches) {
      while (batch.processing_status !== "ended") {
        if (Date.now() > until) { for (const b of batches) await claude.messages.batches.cancel(b.id).catch(() => {}); throw new Error("Claude took more than five hours"); }
        await new Promise((r) => setTimeout(r, 30_000));
        batch = await claude.messages.batches.retrieve(batch.id);
      }
      for await (const { custom_id, result } of await claude.messages.batches.results(batch.id)) {
        if (result.type !== "succeeded") { console.warn(`${custom_id}: ${result.type}`); continue; }
        const { content, usage, stop_reason } = result.message, n = Number(custom_id.split("-")[0]);
        used.input += usage.input_tokens; used.output += usage.output_tokens;
        if (stop_reason === "end_turn") said.set(n, [...(said.get(n) ?? []), content.filter((b) => b.type === "text").map((b) => b.text).join("")]);
        else console.warn(`${custom_id}: ${stop_reason}`);
      }
    }
    for (const [n, l] of list.entries()) {
      const score = middleOf(said.get(n) ?? []);
      // Without a whole answer it keeps its old score, and is asked about again tomorrow.
      if (score === null) { console.warn(`${keyOf(l)}: no score`); continue; }
      console.log(`${keyOf(l)} ${l.name}: ${score}`, said.get(n).join(" "));
      scores.set(keyOf(l), score); seen[keyOf(l)] = now[keyOf(l)];
    }
    console.log(`${used.input} tokens in, ${used.output} out: $${((used.input * PRICE.input + used.output * PRICE.output) / 1e6).toFixed(2)}`);
  }
  const snapshot = snapshotOf(landmarks, last, scores, { date, commit });
  // Half a first round would make the next day's look like a change of the map.
  if (snapshot.landmarks.length < landmarks.length * 0.9) throw new Error(`Only ${snapshot.landmarks.length} of ${landmarks.length} landmarks have a score`);
  writeFileSync(join(state, "realism.json"), `{"snapshots":[\n${thin([...snapshots.filter((s) => s.date !== date), snapshot]).map((s) => JSON.stringify(s)).join(",\n")}\n]}\n`);
  writeFileSync(join(state, "realism-seen.json"), `{\n${Object.entries(seen).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
