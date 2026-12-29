import assert from "node:assert/strict";
import test from "node:test";
import { describe as format, metrics, places } from "../scripts/butter-result.mjs";
import { pictureTime } from "../scripts/frame-proof.mjs";

const origin = { source: "andyszy/opencities-timings", revision: "c".repeat(40) };
const describe = (data, expected) => format(data, expected, origin);

const identity = { pr: 42, head: "a".repeat(40), base: "b".repeat(40), run: 19, attempt: 1 };
const seven = (n) => Array(7).fill(n);
function report() {
  const views = ["opening", "above"].map((name) => ({ name, raw: 501, masked: 1, controlRaw: 500, controlMasked: 0,
    max: 510, mask: 1000, pixels: 900000 }));
  const proof = { sameCounts: true, sameGeometry: true, samePictures: true, bytes: 42, views };
  const timings = Object.fromEntries(metrics.map((m) => [m, [seven(10), seven(10), seven(10), seven(10)]]));
  return { ...identity, cores: "4-7", governors: ["schedutil", "performance"],
    result: Object.fromEntries(places.map((p) => [p, structuredClone({ proof, counts: true, lowState: false, timings })])) };
}

test("picture proofs use the same fixed instant for every place or all predate the clock field", () => {
  const data = report();
  for (const row of Object.values(data.result)) row.proof.pictureTime = pictureTime;
  assert.equal(describe(data, identity).description, "No confirmed slowdown");
  data.result["gb/fareham"].proof.pictureTime = "2026-06-17T12:15:00.000Z";
  assert.throws(() => describe(data, identity), /Invalid butter/);
  delete data.result["gb/fareham"].proof.pictureTime;
  assert.throws(() => describe(data, identity), /Invalid butter/);
});

test("one confirmed slower measure outweighs speedups and any visual mismatch needs review", () => {
  const data = report(), paris = data.result["fr/paris"];
  paris.timings.opens[1] = seven(7);
  assert.equal(describe(data, identity).description, "No confirmed slowdown");
  paris.counts = false;
  assert.match(describe(data, identity).description, /Review counts/);
  paris.timings["turn.p95"] = [seven(10), seven(11), seven(10), seven(11)];
  assert.match(describe(data, identity).description, /Hold/);
  assert.equal(describe(data, identity).state, undefined);
});

test("a stall or low GPU state invalidates the entire run, including otherwise unanimous pairs", () => {
  const data = report();
  assert.match(describe(data, identity).body, /No confirmed slowdown/);
  data.result["gb/london"].timings.opens[3][2] = 9000;
  data.result["fr/paris"].lowState = true;
  const { body } = describe(data, identity);
  assert.match(body, /Unusable/);
  assert.match(body, /gb\/london: stalled visits \(opens\)/);
  assert.match(body, /fr\/paris: sustained low GPU state/);
  assert.doesNotMatch(body, /No confirmed slowdown|Measure \|/);
  delete data.result["fr/paris"].lowState;
  assert.throws(() => describe(data, identity), /Invalid butter/);
});

test("links the exact attempt, report and optional comparison sheet", () => {
  const data = report();
  assert.doesNotMatch(describe(data, identity).body, /!\[/);
  data.picture = true;
  const { body } = describe(data, identity);
  assert.ok(body.includes("/actions/runs/19/attempts/1"));
  assert.ok(body.includes(`${origin.source}/blob/${origin.revision}/19-1.json`));
  assert.ok(body.includes(`https://raw.githubusercontent.com/${origin.source}/${origin.revision}/19-1.webp`));
});

test("reject stale identity, missing data, nonnumeric samples and contradictory pictures", () => {
  for (const mutate of [
    (d) => d.attempt++, (d) => d.base = d.head, (d) => d.run++, (d) => d.pr++,
    (d) => delete d.result["gb/london"], (d) => d.result["fr/paris"].timings.opens[0].pop(),
    (d) => d.result["fr/paris"].timings.opens[0][3] = "10", (d) => d.result["gb/london"].proof.views[0].controlMasked = 451,
    (d) => d.result["gb/london"].proof.views[0].raw = 511, (d) => d.comment = "not part of this schema",
  ]) {
    const data = report();
    mutate(data);
    assert.throws(() => describe(data, identity), /Invalid butter/);
  }
});
