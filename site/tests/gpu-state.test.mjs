import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { places } from "../scripts/butter-result.mjs";
import { pacedVisit, parseStats, watchGpu } from "../scripts/gpu-state.mjs";

const total = { busy: 5e9, jobs: 7 };
const text = (util, pstate) => `busy_ns ${total.busy}\njobs ${total.jobs}\npstate ${pstate}\nutil1 ${util}\nutil2 12\n`;
/** Each reading comes after 10 ms of work, or after something else. */
const stats = (util, pstate, { busy = 10, jobs = 1 } = {}) => () => { total.busy += busy * 1e6; total.jobs += jobs; return text(util, pstate); };
/** Values that stay as they are, as at rest. */
const frozen = (util, pstate) => () => text(util, pstate);

const low = stats(97, 3), fine = stats(97, 4), rest = frozen(100, 1);

/**
 * A visit in steps. Each may start a timed part, or end it with "", and then lasts `ms` while the chip reads `gpu`. After `skip` the timer comes late.
 * `ago` is how long the start or end took to arrive, `slow` how long the next reading takes, and `fails` an error that ends the visit.
 */
async function watched(t, steps, { visit = { opens: 5 }, ...options } = {}) {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const log = t.mock.method(console, "error", () => {}), seen = [];
  let time = 0, chip = fine, reads = 0, wait = 0, over = false, going;
  const go = async (mark) => {
    for (const { part, ms = 0, gpu = fine, skip = 0, slow = 0, ago = 0, fails } of steps) {
      const last = over;
      if (part !== undefined && !last) seen.push(part);
      chip = gpu;
      time += skip;
      wait = slow;
      if (part !== undefined) mark?.(part, time - ago);
      for (let n = 0; n < ms; n += 10) { time += 10; t.mock.timers.tick(10); }
      await new Promise(setImmediate);
      // A page goes on until its browser is gone. One step is enough to see that nobody listens.
      if (last) break;
      if (fails) throw fails;
    }
  };
  try {
    const result = await watchGpu((mark) => (going = go(mark)).then(() => visit), { now: () => time, read: () => { reads++; time += wait; wait = 0; if (chip instanceof Error) throw chip; return chip(); }, ...options })
      .finally(async () => { over = true; const before = reads; await going; assert.equal(reads, before, "still reading after the end"); });
    return { ...result, seen, log: log.mock.calls.map((c) => c.arguments.join(" ")).join("\n") };
  } finally { log.mock.restore(); t.mock.timers.reset(); }
}
/** The timed parts of a visit, with something else in place of a few. */
const route = (other = {}) => ["opens", "turn", "low", "across"].flatMap((part) => [
  ...[other[part] ?? [{ ms: part === "opens" ? 400 : 3000 }]].flat().map((step, i) => i ? step : { part, ...step }), { part: "", ms: part === "opens" ? 5000 : 500 }]);

test("a low chip outside the timed parts never costs a visit, and the log says where it was", async (t) => {
  const { log, seen, ...result } = await watched(t, [{ ms: 40000, gpu: low }, { ms: 20 }, ...route()]);
  assert.deepEqual(result, { opens: 5, lowState: false });
  assert.match(log, /kept\n  loading: 4000 of 4002 readings low, util1 97, pstate 3; the others util1 97, pstate 4; new work in 4001, 40010 ms and 4001 jobs; low at 0\.01 to 40 s$/);
  const between = await watched(t, route().flatMap((step) => step.part === "" ? [{ part: "", ms: 10 }, { ms: step.ms - 20, gpu: low }, { ms: 10 }] : [step]), { name: "fr/paris a 7" });
  assert.equal(between.lowState, false);
  assert.match(between.log, /^GPU in fr\/paris a 7: kept\n  after opens: /);
  const often = await watched(t, [...Array(10).fill([{ ms: 10, gpu: low }, { ms: 10 }]).flat(), ...route()]);
  assert.match(often.log, /low at 0\.01, 0\.03, .*, 0\.15 s and 2 more times$/);
  assert.equal((await watched(t, route())).log, "", "nothing to say about a visit without low readings");
});

test("a low chip in a flight stops the visit as that flight ends, also when it is short", { timeout: 10_000 }, async (t) => {
  const parts = ["opens", "turn", "low", "across"];
  for (const part of parts.slice(1)) {
    const { log, seen, ...result } = await watched(t, route({ [part]: { ms: 1000, gpu: low } }));
    assert.deepEqual(result, { lowState: true }, part);
    assert.deepEqual(seen, parts.slice(0, parts.indexOf(part) + 1).flatMap((p) => [p, ""]), "nothing after the spoiled flight");
    assert.match(log, new RegExp(`discarded, low or unseen for about 1000 of the 1000 ms of ${part}\\n  ${part}: 101 of 10\\d readings low, util1 97, pstate 3; .*; low at [\\d.]+ to [\\d.]+ s$`));
  }
  // One slower frame can move a p50 or a p95, so one reading is enough in a flight.
  const blip = [{ ms: 990 }, { ms: 10, gpu: low }, { ms: 500 }];
  for (const part of parts.slice(1)) assert.equal((await watched(t, route({ [part]: blip }))).lowState, true, part);
  assert.match((await watched(t, route({ turn: [...blip, ...blip] }))).log, /low or unseen for about 40 of the 3000 ms of turn\n  turn: 2 of 303 readings low, .*; low at 6\.4, 7\.9 s$/);
  // Every short time is in the log, because each could be the one that counts.
  const often = await watched(t, route({ turn: Array(10).fill([{ ms: 90 }, { ms: 10, gpu: low }]).flat() }));
  assert.equal(often.log.match(/low at (.*) s$/)[1].split(", ").length, 10);
  // Busy is 95% and low is 3, as before.
  assert.equal((await watched(t, route({ turn: { ms: 3000, gpu: stats(95, 3) } }))).lowState, true);
  assert.equal((await watched(t, route({ turn: { ms: 3000, gpu: stats(94, 0) } }))).lowState, false);
});

test("a low chip in the opening is kept and logged, because it always wakes from its rest there", async (t) => {
  const parts = ["opens", "turn", "low", "across"], amount = "low or unseen for about 300 of the 400 ms of";
  const mostly = (part) => watched(t, route({ [part]: [{ ms: 290, gpu: low }, { ms: 110 }] }));
  const { log, seen, ...result } = await mostly("opens");
  assert.deepEqual(result, { opens: 5, lowState: false });
  assert.deepEqual(seen, parts.flatMap((part) => [part, ""]), "the visit goes on to its end");
  assert.match(log, new RegExp(`: kept, ${amount} opens\\n  opens: 30 of 43 readings low, util1 97, pstate 3; the others util1 97, pstate 4; .*; low at 0 to 0\\.29 s$`));
  for (const part of parts.slice(1)) {
    const flight = await mostly(part);
    assert.equal(flight.lowState, true, part);
    assert.ok(flight.log.includes(`: discarded, ${amount} ${part}\n`), part);
  }
  // An opening that was low can't hide a low flight after it.
  const both = await watched(t, route({ opens: { ms: 400, gpu: low }, across: [{ ms: 1000 }, { ms: 10, gpu: low }, { ms: 1000 }] }));
  assert.equal(both.lowState, true);
  assert.match(both.log, /: discarded, low or unseen for about 400 of the 400 ms of opens, low or unseen for about 20 of the 2010 ms of across\n/);
  // The time that a reading takes counts once, not with the time before it and again with the time after it.
  const slowly = await watched(t, route({ opens: [{ ms: 200 }, { slow: 30, ms: 10, gpu: low }, { slow: 30, ms: 10, gpu: low }, { ms: 200 }] }));
  assert.match(slowly.log, /: kept, low or unseen for about 90 of the 480 ms of opens with up to 70 ms between readings, at 0\.21 s\n/);
  // 100 ms without a reading still stops the measurement, and the log of a kept opening never says 100 ms between readings.
  const gap = (skip, gpu) => watched(t, route({ opens: [{ ms: 200, gpu }, { skip, ms: 200, gpu }] }));
  for (const gpu of [fine, low]) {
    await assert.rejects(gap(90, gpu), (e) => e.message === "Incomplete GPU sampling" && /for 100 ms \(opens\)/.test(e.cause.message));
    assert.match((await gap(89.97, gpu)).log, /: kept, low or unseen for .* of opens with up to 99\.9 ms between readings, at 0\.2 s\n/);
  }
});

test("a start or an end that is heard late still counts from when it was", async (t) => {
  const [opens, rest] = [route().slice(0, 1), route().slice(2)];
  const start = (ago, skip = 0) => watched(t, [...opens, { part: "", ms: 990 }, { ms: 10, gpu: low }, { skip, part: "turn", ago, ms: 3000 }, ...rest.slice(1)]);
  assert.equal((await start(5)).lowState, true, "low 5 ms after its start");
  // The start is 5 ms after the low reading, or 1,410 ms after it, however long it took to arrive.
  for (const [ago, skip] of [[0, 5], [10, 15], [0, 1410], [20, 1430]]) assert.equal((await start(ago, skip)).lowState, false, `low before the flight, ${ago}`);
  const end = (late, after) => watched(t, [...route().slice(0, 3), { ms: 10, gpu: low }, { ms: late }, { part: "", ago: late + after, ms: 500 }, ...rest.slice(2)]);
  for (const late of [0, 10, 200]) {
    assert.equal((await end(late, 5)).lowState, false, `low 5 ms after the flight, heard after ${late}`);
    if (late) assert.equal((await end(late, -5)).lowState, true, `low 5 ms before its end, heard after ${late}`);
  }
  const opening = await watched(t, [{ ms: 100 }, { ms: 60, gpu: low }, { part: "opens", ago: 60, ms: 60, gpu: low }, { ms: 280 }, ...route().slice(1)]);
  assert.match(opening.log, /: kept, low or unseen for about 130 of the 400 ms of opens\n/);
  // However late, as long as the chip was read all along.
  assert.equal((await watched(t, [{ ms: 1000 }, { part: "opens", ago: 500, ms: 400 }, ...route().slice(1)])).lowState, false);
});

test("a warm-up is never judged, because nobody keeps its numbers", async (t) => {
  const { log, lowState } = await watched(t, route({ turn: { ms: 3000, gpu: low } }), { timed: false });
  assert.equal(lowState, false);
  assert.match(log, /warm-up, so not judged, low or unseen for about 3000 of the 3000 ms of turn\n  turn: /);
});

test("a moment without readings counts as low, because it could hide one", async (t) => {
  const gap = (skip, part = "turn") => watched(t, route({ [part]: [{ ms: 200 }, { skip, ms: 200 }] }));
  assert.equal((await gap(14)).lowState, false);
  const blind = await gap(15);
  assert.equal(blind.lowState, true);
  assert.match(blind.log, /: discarded, low or unseen for about 25 of the 415 ms of turn with up to 25 ms between readings, at 5\.6 s\n  turn: 0 of 43 readings low; the others util1 97, pstate 4; new work in 43, 430 ms and 43 jobs$/);
  // At the very start or end of a flight too, where the readings around it are outside.
  assert.equal((await watched(t, route({ turn: { skip: 90, ago: 90, ms: 3000 } }))).lowState, true);
  assert.equal((await watched(t, [...route().slice(0, 3), { skip: 90, part: "", ms: 500 }, ...route().slice(4)])).lowState, true);
  // In the opening both are only added up for the log.
  const both = (skip) => watched(t, route({ opens: [{ ms: 100 }, { ms: 40, gpu: low }, { ms: 100 }, { skip, ms: 100 }] }));
  assert.match((await both(30)).log, /: kept, low or unseen for about 90 of the 370 ms of opens with up to 40 ms between readings, at 0\.24 s\n  opens: 4 of/);
  assert.match((await both(80)).log, /: kept, low or unseen for about 140 of the 420 ms of opens with up to 90 ms between readings, at 0\.24 s\n  opens: 4 of/);
  assert.match((await gap(20, "opens")).log, /: kept, low or unseen for about 30 of the 420 ms of opens with up to 30 ms between readings, at 0\.2 s\n  opens: 0 of/);
});

test("frozen readings from a resting chip never count, however busy and slow they look", async (t) => {
  const { log, lowState } = await watched(t, [{ ms: 40000, gpu: rest }, ...route({ opens: [{ ms: 300, gpu: rest }, { ms: 100 }] })]);
  assert.equal(lowState, false);
  assert.match(log, /: kept\n  opens: 0 of 43 readings low; 32 looked low without new work, util1 100, pstate 1; the others util1 97, pstate 4; new work in 11, 110 ms and 11 jobs$/);
  // The chip wakes in the opening. Only the time that it worked counts, also when it rests in between.
  const wakes = (...steps) => watched(t, route({ opens: [{ ms: 200, gpu: rest }, ...steps, { ms: 100, gpu: rest }] }));
  for (const some of [low, stats(97, 3, { busy: 0 }), stats(97, 3, { jobs: 0 })])
    assert.match((await wakes({ ms: 90, gpu: some })).log, /: kept, low or unseen for about 100 of the 390 ms of opens\n  opens: 9 of 42 readings low, /);
  assert.match((await wakes(...Array(4).fill([{ ms: 10, gpu: low }, { ms: 90, gpu: rest }]).flat())).log, /: kept, low or unseen for about 80 of the 700 ms of opens\n/);
  // After a rest the driver adds all of it to busy_ns. That is no work.
  assert.match((await wakes({ ms: 10, gpu: stats(100, 3, { busy: 10_000 }) }, { ms: 90 })).log, /: kept, low or unseen for about 20 of the 400 ms of opens\n.* new work in 11, 10100 ms and 11 jobs; low at 0\.21 s$/);
});

test("in a flight the next util1 says whether readings without new work were low", async (t) => {
  const flight = (...steps) => watched(t, route({ turn: [{ ms: 500 }, ...steps, { ms: 500 }] }));
  // 40 ms of work at 97 percent, and only its last reading, when the chip was fast again, shows it.
  const late = await flight({ ms: 30, gpu: frozen(97, 3) }, { ms: 10, gpu: stats(97, 4, { busy: 40 }) });
  assert.equal(late.lowState, true);
  assert.match(late.log, /: discarded, low or unseen for about 40 of the 1040 ms of turn\n  turn: 3 of 107 readings low \(3 without new work yet\), util1 97, pstate 3; .*; low at 5\.91 to 5\.93 s$/);
  // More jobs say nothing about util1, and the first util1 after a light moment is about the readings before it.
  assert.equal((await flight({ ms: 30, gpu: frozen(97, 3) }, { ms: 10, gpu: stats(97, 4, { busy: 0 }) }, { ms: 10, gpu: stats(97, 4, { busy: 50 }) })).lowState, true);
  assert.equal((await flight({ ms: 10, gpu: stats(60, 3) }, { ms: 30, gpu: frozen(60, 3) }, { ms: 10, gpu: stats(97, 4, { busy: 40 }) })).lowState, true);
  // The chip was only partly busy, or fast, so none of these was low.
  const light = await flight({ ms: 30, gpu: frozen(97, 1) }, { ms: 10, gpu: stats(60, 4, { busy: 8 }) });
  assert.equal(light.lowState, false);
  assert.match(light.log, /: kept\n  turn: 0 of 107 readings low; 3 looked low without new work, util1 97, pstate 1; /);
  assert.equal((await flight({ ms: 30, gpu: frozen(97, 4) }, { ms: 10, gpu: stats(97, 4, { busy: 40 }) })).log, "");
  assert.equal((await flight({ ms: 10, gpu: stats(97, 3, { busy: 0 }) }, { ms: 10, gpu: stats(60, 4) })).lowState, true, "new jobs are work too");
  // New jobs come without a new util1, so the readings before them wait for the next one.
  assert.equal((await flight({ ms: 30, gpu: frozen(97, 3) }, { ms: 10, gpu: stats(97, 4, { busy: 0 }) }, { ms: 10, gpu: stats(60, 4) })).lowState, false);
  // The util1 that explains the last readings of a flight can also come after its end, up to the end of the visit.
  const ends = (steps, ...end) => watched(t, [...route().slice(0, 2), ...steps, ...end, { ms: 500 }, ...route().slice(4)]);
  const slow = [{ part: "turn", ms: 500, gpu: stats(60, 5) }, { ms: 30, gpu: frozen(60, 1) }], next = (util) => stats(util, 5, { busy: 40 });
  const unheard = { part: "", gpu: frozen(60, 1) };
  assert.equal((await ends(slow, { part: "", gpu: next(60) })).log, "");
  assert.equal((await ends(slow, unheard, { ms: 10, gpu: next(60) })).log, "");
  const begins = { ms: 300, gpu: frozen(60, 1) }, turns = [...route().slice(0, 2), ...slow];
  for (const steps of [[{ part: "", gpu: next(100) }], [unheard, { ms: 10, gpu: next(100) }, { part: "low" }], [unheard, { part: "low", gpu: next(100) }], [unheard, begins, { part: "low", gpu: frozen(60, 1) }, { ms: 10, gpu: next(100) }]]) {
    const { lowState, seen, log } = await watched(t, [...turns, ...steps, { ms: 500 }, ...route().slice(5)]);
    assert.equal(lowState, true);
    assert.ok(!seen.includes("across"), "it stops there");
    assert.match(log, /: discarded, low or unseen for about 30 of the 530 ms of turn(, .* of low)?\n  turn: \d of \d+ readings low \(\d without new work yet\), util1 60, pstate 1; /);
  }
  // After an error on the page nothing is judged, so that error stops the measurement.
  await assert.rejects(watched(t, [...turns, unheard, { ms: 10, gpu: next(100) }, { ms: 500, fails: Error("page") }]), /^Error: page$/);
  // The opening is then judged again too, from the start.
  assert.match((await watched(t, route({ opens: [{ ms: 100 }, { ms: 60, gpu: low }, { ms: 20, gpu: frozen(97, 4) }] }).toSpliced(3, 1, { part: "", gpu: frozen(97, 4) }, { ms: 500 }))).log, /: kept, low or unseen for about 70 of the 180 ms of opens\n/);
  // Without one, readings count as they look, and the log says which nobody can tell.
  const last = (gpu, end = gpu, ms = 30, ...then) => watched(t, [...route().slice(0, 6), { part: "across", ms: 500, gpu: stats(60, 5) }, { ms, gpu }, { part: "", gpu: end }, ...then]);
  assert.equal((await last(frozen(60, 1), next(100))).lowState, true);
  assert.equal((await last(frozen(60, 1), undefined, 30, { ms: 10, gpu: next(100) })).lowState, true, "after the last mark");
  assert.equal((await last(frozen(60, 5))).log, "");
  assert.match((await last(rest)).log, /: discarded, .* across\n  across: 4 of 56 readings low \(4 without new work yet\), util1 100, pstate 1; the others util1 60 to 97, pstate 4 to 5; new work /);
  await assert.rejects(last(frozen(60, 5), undefined, 1000), (e) => /stood still for 1000 ms \(across\)/.test(e.cause.message));
  const unknown = await last(frozen(60, 1));
  assert.equal(unknown.lowState, false);
  assert.match(unknown.log, /: kept\n  across: 0 of 57 readings low; the others util1 60 to 97, pstate 1 to 5; 5 of them slow, and no util1 came to say how busy; /);
  // A util1 of 0 adds nothing to busy_ns, but it is news too.
  const none = [{ ms: 10, gpu: stats(60, 5) }, { ms: 20, gpu: frozen(60, 1) }];
  assert.equal((await flight(...none, { ms: 10, gpu: frozen(0, 5) }, { ms: 10, gpu: next(100) })).lowState, false);
  assert.equal((await flight(...none, { ms: 10, gpu: next(100) })).lowState, true);
  // One that only began after the end is about something else.
  assert.equal((await ends([{ part: "turn", ms: 500 }], { part: "", skip: 10, ago: 5, gpu: frozen(97, 1) })).log, "");
  // Only a flight always draws.
  assert.match((await watched(t, route({ opens: [{ ms: 100 }, { ms: 200, gpu: rest }, { ms: 100 }] }))).log, /: kept\n  opens: 0 of 43 readings low; 20 looked low without new work, /);
});

test("totals that stand still in a flight can't tell work from rest, so they stop the measurement", async (t) => {
  const flight = (steps, options) => watched(t, route({ turn: steps }), options);
  const still = (gpu, ms, before = 500) => [{ ms: before }, { ms, gpu }, { ms: 500 }];
  for (const gpu of [rest, frozen(97, 4)]) {
    for (const steps of [still(gpu, 990), still(gpu, 5000, 0), { ms: 300, gpu }, [{ ms: 500 }, { ms: 1000, gpu }], still(gpu, 990, 0), [{ ms: 100, gpu: low }, ...still(gpu, 990)]])
      await assert.rejects(flight(steps), (e) => e.message === "Incomplete GPU sampling" && /stood still for \d+ ms \(turn\)/.test(e.cause.message));
    assert.equal((await flight(still(gpu, 990), { timed: false })).lowState, false);
    assert.equal((await watched(t, route({ opens: { ms: 1500, gpu } }))).lowState, false);
  }
  // One slow frame is no reason to stop or to try again. The log says what could hide in it.
  const slow = await flight(still(frozen(97, 4), 900));
  assert.equal(slow.lowState, false);
  assert.match(slow.log, /: kept, no new work for up to 910 ms of turn\n  turn: 0 of 193 readings low; the others /);
  assert.equal((await flight(still(frozen(97, 4), 80))).log, "");
  // A slow reading that began before the flight says nothing about the time before it.
  const early = await watched(t, route({ turn: [{ slow: 13, ago: -9 }, { ms: 980, gpu: frozen(97, 4) }, { ms: 500 }] }));
  assert.equal(early.lowState, false);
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
  await assert.rejects(pacedVisit(async () => { tries++; return { lowState: true }; }, rest), /stayed low or unseen/);
  assert.equal(tries, 3);
  await assert.rejects(pacedVisit(async () => ({}), rest), /no GPU samples/);
  await assert.rejects(pacedVisit(async () => { throw Error("Incomplete GPU sampling"); }, rest), /Incomplete GPU sampling/);
});

test("missing or incomplete samples stop the measurement", { timeout: 10_000 }, async (t) => {
  const good = text(50, 8);
  for (const [from, to] of [[/^.*$/s, ""], [/busy_ns .*\n/, ""], [/jobs .*\n/, ""], [/pstate .*\n/, ""], [/util1 .*\n/, ""], ["util1 50", "util1 x"], ["util1 50", "util1 101"], ["util1 50", "util1 9\nutil1 50"], ["pstate 8", "pstate 8\npstate 0003"]]) {
    const bad = good.replace(from, to);
    assert.notEqual(bad, good);
    assert.throws(() => parseStats(bad), /agx_stats/, bad);
  }
  const fails = (steps, why, options) => assert.rejects(watched(t, steps, options), (e) => e.message === "Incomplete GPU sampling" && why.test(e.cause.message));
  const gone = Error("ENOENT");
  for (const timed of [true, false]) {
    await fails([{ ms: 1000, gpu: gone }, ...route()], /ENOENT/, { timed });
    await fails([...route(), { skip: 2000 }], /2000 ms/, { timed });
    assert.equal((await watched(t, [...route(), { skip: 1990 }], { timed })).lowState, false);
    await fails([{ ms: 100 }, { slow: 995, ms: 10 }, { slow: 995, ms: 10 }, ...route()], /2000 ms/, { timed });
    await fails([{ ms: 5000 }], /No timed part/, { timed });
    await fails([...route(), { part: "walk" }], /end of walk/, { timed });
    await fails([...route(), { part: "" }], /out of order/, { timed });
  }
  // It stops at once, also when the page never ends.
  await fails(route({ turn: { ms: 10, gpu: gone } }), /ENOENT/, { visit: new Promise(() => {}) });
  const late = [{ ms: 500 }, { skip: 90, ms: 500 }];
  await fails(route({ turn: late }), /100 ms \(turn\)/);
  assert.equal((await watched(t, route({ turn: late }), { timed: false })).lowState, false);
  assert.equal((await watched(t, route({ turn: [{ ms: 500 }, { skip: 80, ms: 500 }] }))).lowState, true);
  // A slow reading may have seen the chip before or after a low moment.
  await fails(route({ turn: [{ ms: 500 }, { skip: 70, slow: 80, ms: 500 }] }), /160 ms \(turn\)/);
  // A missing reading is never mended by trying again, also when the part was low too.
  await fails(route({ turn: [...late, { ms: 500, gpu: low }] }), /100 ms \(turn\)/);
  // Nothing ends before it starts, or is heard before it happens.
  for (const ago of [5000, -15, -Infinity, NaN]) await fails([...route().slice(0, 3), { part: "", ago }], /out of order/);
  await fails([{ part: "opens", ago: -15 }], /out of order/);
});

/** Runs the real page code with a pretend city. It notes what the page did and when it looked at its clock, which started later than ours. */
function play(fn, args, bindings, did) {
  const gl = { getExtension: () => null, getParameter: () => "Test", readPixels: () => did.push("frame"), isContextLost: () => false, drawingBufferWidth: 1, drawingBufferHeight: 1 };
  const window = { ...bindings, measured: {}, cancelAnimationFrame() {} };
  const city = { place: { center: [0, 0], reach: 1 }, setCamera() { window.measured.draws = 1; }, complete: async () => did.push("complete") };
  const world = {
    window, document: { body: {}, querySelector: () => ({ getContext: () => gl }) }, requestAnimationFrame: (next) => setTimeout(next, 5), cancelAnimationFrame() {},
    setTimeout: (next, ms) => { did.push(`wait ${ms}`); setImmediate(next); },
    performance: { now: () => { did.push("clock"); return (looked = performance.now()) - began; }, getEntriesByType: () => [] },
    engine: { mountCity: (_, { onReady }) => { did.push("mount"); setImmediate(onReady, city); } },
  };
  return Function(...Object.keys(world), `return ${String(fn).replace('import("/opencities.js")', "engine")}`)(...Object.values(world))(args);
}
const began = performance.now();
let looked;

test("scheduled attempts close before resting, including warm-ups and retries, without changing pair order", async (t) => {
  const cache = fileURLToPath(new URL("../../.cache/", import.meta.url));
  mkdirSync(cache, { recursive: true });
  const root = mkdtempSync(join(cache, "gpu-test-"));
  const origins = [], due = ["opens", "", "turn", "", "low", "", "across", ""], same = (payload) => [payload];
  let bindings, crash, did = [], meddle = same, answers = 0, truth;
  const page = {
    on(event, fn) { if (event === "pageerror") crash = fn; }, addInitScript() {}, goto(url) { origins.push(url); },
    evaluate: async (fn, args) => {
      // An answer takes time before and after the page looks at its clock.
      const wait = async () => { if (!args && answers) await new Promise((done) => setTimeout(done, answers)); };
      await wait();
      const result = await play(fn, args, bindings, did);
      await wait();
      return args ? { ...result, opens: origins.length } : result;
    },
  };
  const context = { newPage: async () => page, newCDPSession: async () => {
    // Like Chrome, it only tells a wire that turned Runtime on. The end of a part may come late: with the next mark, or the next answer.
    let hear, on = false, held = [];
    const change = meddle;
    const deliver = (name) => { for (const payload of held.splice(0)) typeof payload === "function" ? payload() : hear({ name, payload }); };
    [bindings, truth] = [{}, []];
    return { on: (event, fn) => { if (event === "Runtime.bindingCalled") hear = fn; }, send: async (what, { name, expression } = {}) => {
      if (what === "Runtime.enable") on = true;
      if (what === "Runtime.addBinding" && on) bindings[name] = (payload) => {
        truth.push(looked);
        did.push(payload.split(" ")[0]);
        deliver(name);
        held = change(payload);
        if (!payload.startsWith(" ")) deliver(name);
      };
      if (what === "Runtime.evaluate" && expression) deliver("timedPart");
    } };
  }, close: async () => {} };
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
    const names = [];
    const schedule = (attempt) => pacedVisit(() => attempt(async (visit, { name, timed }) => {
      const marks = [], times = [], result = await visit((mark, at) => {
        marks.push(mark);
        times.push(at);
        assert.ok(at <= performance.now(), "a time still to come");
      });
      assert.deepEqual(marks, due);
      // On this program's clock, and wide enough, however long an answer takes: no start is late and no end is early.
      assert.ok(times.every((at, i) => marks[i] ? at < truth[i] + 1e-6 && at > truth[i] - 20 : at > truth[i] - 1e-6 && at < truth[i] + 20), `${times}\n${truth}`);
      answers = 5;
      assert.equal(timed, !name.endsWith(" 0"));
      names.push(name);
      return { ...result, lowState: origins.length === 4 };
    }), async () => assert.equal(active, false));
    const { results } = await measure(["fr/paris"], async () => assert.ok(active), schedule);
    answers = 0;
    assert.deepEqual(names, ["b 0", "a 0", "a 1", "b 1", "b 1", "b 2", "a 2"].map((name) => `fr/paris ${name}`));
    const [b, a] = origins;
    assert.notEqual(a, b);
    assert.deepEqual(origins, [b, a, a, b, b, b, a]);
    assert.deepEqual(results.map((r) => r.visits.map((v) => v.opens)), [[3, 7], [5, 6]]);
    assert.equal(active, false);
    const plain = await measure(["fr/paris"]);
    assert.ok(plain.results[0].visits.every((v) => !("lowState" in v)));
    // Loading, waiting and the 12 frames that warm up each flight stay outside the marks, and the marks stay outside the clocks.
    const once = () => measure(["fr/paris"], undefined, (attempt) => attempt((visit) => visit(() => {})));
    did = [];
    await once();
    const times = (n, ...what) => Array(n).fill(what).flat(), mark = (name) => ["clock", name];
    const one = [...times(5, "clock"), "clock", ...mark("opens"), "clock", "mount", "clock", ...mark(""), "complete", "wait 4000",
      ...["turn", "low", "across"].flatMap((name) => [...times(12, "clock", "frame"), ...mark(name), ...times(120, "clock", "frame", "clock"), ...mark("")])];
    assert.deepEqual(did.slice(0, one.length), one);
    // A page that skips a mark, sends one too many or garbles one can't be judged.
    const wrong = [(p) => p.startsWith("low") ? [] : [p], (p) => [p, p], (p) => [`${p} 1`], (p) => [p.replace(/ .*/, " NaN")], (p) => p.startsWith("opens") ? [p.replace("opens", "opens,,turn")] : [p],
      // Or one that says when it will be, not when it was.
      (p) => p.startsWith("turn") ? ["turn 999999"] : [p], (p) => p.startsWith("low") ? [`low ${"9".repeat(400)}`] : [p]];
    for (meddle of wrong) await assert.rejects(once(), /A timed part came as/);
    let count = 0;
    meddle = (p) => ++count % due.length ? [p] : [];
    await assert.rejects(once(), /Only 7 of 8/);
    // With the real guard: a low chip is a reason to try again, but never when the page went wrong too.
    const guarded = (change, where = "turn") => {
      let gpu = fine;
      const first = origins.length;
      meddle = (p) => {
        gpu = p.startsWith(where) ? low : fine;
        return origins.length > first + 2 ? change(p) : [p];
      };
      // On a clock at a tenth of the speed, so a busy computer isn't taken for missing readings.
      const slowly = (visit, options) => watchGpu((mark) => visit((name, at) => mark(name, at / 10)), { ...options, read: () => gpu(), now: () => performance.now() / 10 });
      return measure(["fr/paris"], undefined, (attempt) => pacedVisit(() => attempt(slowly), async () => {}));
    };
    const quiet = t.mock.method(console, "error", () => {}), before = origins.length;
    await assert.rejects(guarded(same), /stayed low/);
    const said = quiet.mock.calls.map((call) => call.arguments[0]);
    assert.match(said[0], /^GPU in fr\/paris b 0: a warm-up, so not judged, low or unseen for about [\d.]+ of the [\d.]+ ms of turn\n/);
    assert.match(said.find((line) => line.startsWith("GPU in fr/paris a 1")), /: discarded, low or unseen for about [\d.]+ of the [\d.]+ ms of turn\n/);
    assert.equal(origins.length, before + 5, "two warm-ups and three tries");
    let last;
    await assert.rejects(guarded((p) => { const lost = last === "turn"; last = p.split(" ")[0]; return lost ? [] : [p]; }), /A timed part came as "low /);
    await assert.rejects(guarded((p) => { if (p.startsWith("turn")) crash(Error("The city broke")); return [p]; }), /The city broke/);
    // Also when the page's error comes just before the end of the low part, there or as the visit ends.
    for (const where of ["turn", "across"]) {
      const breaks = (p) => {
        const ends = p.startsWith(" ") && last === where;
        last = p.split(" ")[0];
        return ends ? [() => crash(Error("The city broke")), p] : [p];
      };
      await assert.rejects(guarded(breaks, where), /The city broke/, where);
    }
    quiet.mock.restore();
    // A page that answers slowly can't say when its clocks ran.
    [meddle, answers] = [same, 12];
    await assert.rejects(once(), /clock can't be compared/);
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
