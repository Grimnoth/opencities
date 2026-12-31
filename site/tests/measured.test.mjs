import assert from "node:assert/strict";
import test from "node:test";
import { add, checked, linesOf, PLACES, RUNS } from "../scripts/round.mjs";
import { timedOf } from "../src/lib/dashboard.ts";
import { join } from "../src/lib/measured.ts";

const about = { machine: "mini", date: "2026-12-31", commit: "c".repeat(40) }, machines = { mini: { name: "Mac mini", system: null, browser: null, graphics: null, limits: true } };
const rows = PLACES.flatMap((place, k) => Array.from({ length: RUNS }, (_, i) => ({ place, "opens ms": 600 + k * 100 + i, "longest freeze ms": 80 + i })));
const results = PLACES.map((place) => ({ place, visits: Array.from({ length: RUNS }, (_, i) => ({ parts: { turn: { p95: 10 }, low: { p95: 20.04 + i }, across: { p95: 5 } } })) }));

test("a round has a line for each place and metric, with the middle of its visits", () => {
  const lines = linesOf(rows, results, about);
  assert.equal(lines.length, PLACES.length * 3);
  assert.deepEqual(lines[0], { place: PLACES[0], metric: "open", value: 604, ...about, runs: 9, each: [600, 601, 602, 603, 604, 605, 606, 607, 608] });
  assert.equal(lines.find((l) => l.metric === "frame").value, 24, "the worst movement counts");
  assert.throws(() => linesOf(rows.slice(1), results, about), /8 good visits/);
  assert.throws(() => linesOf(rows, results.slice(1), about), /0 good visits/);
});

test("newer rounds join those of the build, and what isn't whole is left out", () => {
  const lines = linesOf(rows, results, about), old = lines.map((l) => ({ ...l, date: "2026-12-30" })), snapshot = (date, score) => ({ date, judge: "j", method: "", note: "", landmarks: [{ place: "a/b", id: "w1", name: "X", score, commit: "c" }] });
  const all = join({ timings: old, machines }, [snapshot("2026-12-29", 70)], { timings: [...lines, { ...lines[0], value: "fast" }, null, { ...lines[0], date: "today" }] }, { snapshots: [snapshot("2026-12-31", 72), snapshot("2026-12-30", 700), snapshot("2026-12-29", 71)] });
  assert.equal(all.timings.length, 18);
  assert.deepEqual(timedOf(all.timings, "open", all.machines)[0].slowest.map((p) => p.day), ["2026-12-30", "2026-12-31"]);
  assert.deepEqual(all.snapshots.map((s) => [s.date, s.landmarks[0].score]), [["2026-12-29", 71], ["2026-12-31", 72]]);
  for (const nothing of [null, undefined, "<html>", { timings: 1, snapshots: {} }]) assert.deepEqual(join({ timings: old, machines }, [], nothing, nothing), { timings: old, machines, snapshots: [] });
});

test("only a whole round is added, with nothing but the known fields, and it takes the place of the same day's", () => {
  const lines = linesOf(rows, results, about), one = (change) => lines.map((l, i) => (i ? l : { ...l, ...change }));
  assert.deepEqual(checked(one({ note: "hello", value: 1 })), lines, "the middle is worked out again");
  for (const wrong of [null, [], lines.slice(1), one({ place: "us/boston" }), one({ metric: "frame" }), one({ date: "2026-12-30" }), lines.map((l) => ({ ...l, date: "2026-02-30" })), lines.map((l) => ({ ...l, commit: "main" })), lines.map((l) => ({ ...l, machine: "A b" })), one({ each: Array(9).fill("1") }), one({ each: Array(9).fill(-1) }), one({ each: Array(9).fill(1e9) }), one({ each: [1] })]) assert.throws(() => checked(wrong), JSON.stringify(wrong)?.slice(0, 80));
  const first = add(null, lines), next = add(first, lines.map((l) => ({ ...l, date: "2027-01-01" })));
  assert.deepEqual(JSON.parse(first), { timings: lines });
  assert.equal(JSON.parse(next).timings.length, 18);
  assert.equal(add(next, lines).length, next.length);
  assert.throws(() => add("{}", lines), /no timings/);
});
