import assert from "node:assert/strict";
import test from "node:test";
import { describe, metrics, places } from "../scripts/butter-result.mjs";

const identity = { pr: 42, head: "a".repeat(40), base: "b".repeat(40), run: 19, attempt: 1 };
const seven = (n) => Array(7).fill(n);
function report() {
  const views = ["opening", "above"].map((name) => ({ name, raw: 501, masked: 1, controlRaw: 500, controlMasked: 0,
    max: 510, mask: 1000, pixels: 900000 }));
  const proof = { sameCounts: true, sameGeometry: true, samePictures: true, bytes: 42, views };
  const timings = Object.fromEntries(metrics.map((m) => [m, [seven(10), seven(10), seven(10), seven(10)]]));
  return { ...identity, cores: "4-7", governors: ["schedutil", "performance"],
    result: Object.fromEntries(places.map((p) => [p, structuredClone({ proof, counts: true, timings })])) };
}

test("one confirmed slower measure outweighs speedups and any visual mismatch needs review", () => {
  const data = report(), paris = data.result["fr/paris"];
  paris.timings.opens[1] = seven(7);
  assert.equal(describe(data, identity).state, "success");
  paris.counts = false;
  assert.equal(describe(data, identity).state, "failure");
  paris.timings["turn.p95"] = [seven(10), seven(11), seven(10), seven(11)];
  assert.match(describe(data, identity).description, /Hold/);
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
