import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { places } from "../scripts/butter-result.mjs";
import { pacedVisit, parseStats, watchGpu } from "../scripts/gpu-state.mjs";

const text = (util, pstate, busy, jobs) => `busy_ns ${busy}\njobs ${jobs}\npstate ${pstate}\nutil1 ${util}\nutil2 12\n`;
let work = 0;
/** A reading after some work, so both totals are higher than in the one before. */
const stats = (util, pstate) => text(util, pstate, ++work * 1e6, work);

/** A visit with one sample at its start and one each second after that. `skip` leaves the timer waiting before the end. */
async function watched(t, texts, { skip = 0, visit = { opens: 5 } } = {}) {
  t.mock.timers.enable({ apis: ["setInterval"] });
  let time = 0, i = 0;
  try {
    return await watchGpu(async () => {
      for (let n = 1; n < texts.length; n++) { time += 1000; t.mock.timers.tick(1000); }
      time += skip;
      return visit;
    }, { now: () => time, read: () => { const text = texts[i++]; if (text instanceof Error) throw text; return text; } });
  } finally { t.mock.timers.reset(); }
}

test("six busy samples stop a visit without waiting for the page, and are logged", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const row = (...pairs) => pairs.map(([util, pstate]) => stats(util, pstate)), low = [95, 3], fine = [[94, 3], [100, 4]];
  // The first sample has none before it, so it never counts.
  assert.deepEqual(await watched(t, row(low, low, low, low, ...fine, low, low)), { opens: 5, lowState: false });
  assert.equal(log.mock.callCount(), 0);
  assert.deepEqual(await watched(t, row(low, low, low, low, ...fine, low, low, low), { visit: new Promise(() => {}) }), { lowState: true });
  assert.equal(log.mock.callCount(), 1);
  assert.match(log.mock.calls[0].arguments[1], /^0 95 3 0 0, 1000 95 3 1 1, .*8000 95 3 1 1$/);
});

test("frozen readings from a resting chip never count", async (t) => {
  t.mock.method(console, "error", () => {});
  const at = (busy, jobs) => text(100, 1, busy, jobs), rest = Array(20).fill(at(5e9, 7));
  assert.equal((await watched(t, rest)).lowState, false);
  // Either total going up is work, and rests in between don't count.
  const some = [at(6e9, 7), at(6e9, 8), at(7e9, 9), at(8e9, 9), at(9e9, 10)];
  assert.equal((await watched(t, [...rest, ...some, ...Array(20).fill(some.at(-1))])).lowState, false);
  assert.equal((await watched(t, [...rest, ...some, some.at(-1), at(9e9, 11)])).lowState, true);
});

test("only GPU interruptions get a bounded retry, with a rest before every attempt", async () => {
  const events = [], rest = async (ms) => events.push(ms);
  let tries = 0;
  const result = await pacedVisit(async () => {
    events.push("visit");
    return { lowState: ++tries === 1, opens: tries * 3000 };
  }, rest);
  assert.deepEqual(events, [10000, "visit", 10000, "visit"]);
  assert.deepEqual(result, { lowState: false, opens: 6000 });
  tries = 0;
  await assert.rejects(pacedVisit(async () => { tries++; return { lowState: true }; }, rest), /stayed low/);
  assert.equal(tries, 3);
  await assert.rejects(pacedVisit(async () => ({}), rest), /no GPU samples/);
  await assert.rejects(pacedVisit(async () => { throw Error("Incomplete GPU sampling"); }, rest), /Incomplete GPU sampling/);
});

test("missing or incomplete samples stop the measurement", async (t) => {
  const good = stats(50, 8);
  for (const [from, to] of [[/^.*$/s, ""], [/busy_ns .*\n/, ""], [/jobs .*\n/, ""], [/pstate .*\n/, ""], [/util1 .*\n/, ""], ["util1 50", "util1 x"], ["util1 50", "util1 101"], ["util1 50", "util1 9\nutil1 50"]]) {
    const bad = good.replace(from, to);
    assert.notEqual(bad, good);
    assert.throws(() => parseStats(bad), /agx_stats/, bad);
  }
  await assert.rejects(watched(t, [good, Error("ENOENT"), good]), /Incomplete GPU sampling/);
  await assert.rejects(watched(t, [good, good], { skip: 2000 }), /Incomplete GPU sampling/);
  assert.equal((await watched(t, [good, good], { skip: 999 })).lowState, false);
});

test("scheduled attempts close before resting, including warm-ups and retries, without changing pair order", async () => {
  const cache = fileURLToPath(new URL("../../.cache/", import.meta.url));
  mkdirSync(cache, { recursive: true });
  const root = mkdtempSync(join(cache, "gpu-test-"));
  const part = { times: [1], draws: 1, triangles: 1, counts: [[1, 1]] };
  const origins = [];
  const page = { on() {}, addInitScript() {}, goto(url) { origins.push(url); }, evaluate: async () => ({ opens: origins.length, chip: "Test", parts: { turn: part } }) };
  const context = { newPage: async () => page, newCDPSession: async () => ({}), close: async () => {} };
  let active = false;
  globalThis.fakeBrowser = () => {
    assert.equal(active, false);
    active = true;
    return { newContext: async () => context, version: () => "1", close: async () => { active = false; } };
  };
  const hooks = registerHooks({ resolve: (name, from, next) => name === "playwright-core"
    ? { url: "data:text/javascript,export const chromium = { launch: async () => globalThis.fakeBrowser() };", shortCircuit: true } : next(name, from) });
  const kept = { ...process.env };
  try {
    mkdirSync(join(root, "site/public"), { recursive: true });
    for (const name of ["B", "PHONE", "OUT", "WALK", "RAF", "COUNTS", "STEPS"]) delete process.env[name];
    Object.assign(process.env, { A: root, B: root, RUNS: "2", ANGLE: "metal" });
    const { measure } = await import("../scripts/frames.mjs");
    const { results } = await measure(["fr/paris"], async () => assert.ok(active), (attempt) =>
      pacedVisit(() => attempt(async (visit) => ({ ...await visit(), lowState: origins.length === 4 })), async () => assert.equal(active, false)));
    const [b, a] = origins;
    assert.notEqual(a, b);
    assert.deepEqual(origins, [b, a, a, b, b, b, a]);
    assert.deepEqual(results.map((r) => r.visits.map((v) => v.opens)), [[3, 7], [5, 6]]);
    assert.equal(active, false);
    const plain = await measure(["fr/paris"]);
    assert.ok(plain.results[0].visits.every((v) => !("lowState" in v)));
  } finally {
    process.env = kept;
    hooks.deregister();
    delete globalThis.fakeBrowser;
    rmSync(root, { recursive: true, force: true });
  }
});

test("a flagged visit in either set reaches its own place in butter's report", async (t) => {
  const part = { middle: 1, p95: 2, counts: Array(120).fill([1, 1]) };
  let set = 0;
  // Paris is flagged in the first set, London in the repeat and Fareham never.
  globalThis.fakeMeasure = async (_, capture, watch) => {
    assert.equal(typeof watch, "function");
    const now = set++;
    await capture?.();
    return { results: places.flatMap((place, p) => ["a", "b"].map((side) => ({ place, side, visits: Array.from({ length: 7 }, (_, i) => ({
      opens: 5, buffer: [1440, 900], parts: { turn: part, low: part, across: part }, lowState: p === now && side === "b" && i === 6,
    })) }))) };
  };
  const fakes = {
    "./frames.mjs": "export const measure = (...a) => globalThis.fakeMeasure(...a);",
    "./frame-proof.mjs": "export const SIZE = {}; export const proof = async () => ({});",
    sharp: "export default () => ({ composite() { return this }, webp() { return this }, toBuffer: () => Buffer.from('preview') });",
  };
  const hooks = registerHooks({ resolve: (name, from, next) => fakes[name] && from.parentURL?.includes("/butter.mjs")
    ? { url: `data:text/javascript,${encodeURIComponent(fakes[name])}`, shortCircuit: true } : next(name, from) });
  const kept = { ...process.env }, log = t.mock.method(console, "log", () => {});
  try {
    await import("../scripts/butter.mjs");
    const { result: report } = JSON.parse(log.mock.calls[0].arguments[0]);
    assert.deepEqual(places.map((place) => report[place].lowState), [true, true, false]);
    assert.ok(places.every((place) => report[place].timings.opens.every((visits) => visits.length === 7)));
  } finally {
    log.mock.restore();
    process.env = kept;
    hooks.deregister();
    delete globalThis.fakeMeasure;
  }
});
