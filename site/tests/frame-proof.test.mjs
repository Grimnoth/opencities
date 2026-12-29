import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { calibrate, differ, mount, passes, proof, verdict } from "../scripts/frame-proof.mjs";

const frame = (...px) => Uint8Array.from(px.flatMap((v) => [v, v, v]));

test("the first proof pose sees settled fades and repaints keep the same time", async (t) => {
  let last = performance.now(), fade = 0, firstDelta;
  function draw(now) {
    const delta = Math.max(0, Math.min(now - last, 50));
    firstDelta ??= delta;
    fade += (1 - fade) * delta * 0.0026;
    last = now;
    window.measured.draws++;
    window.requestAnimationFrame(draw);
  }
  const viewer = "export function mountCity(_, options) { window.start(); options.onReady({ place: {}, setCamera() {} }); }";
  const hooks = registerHooks({ resolve: (name, from, next) => name === "/opencities.js"
    ? { url: `data:text/javascript,${encodeURIComponent(viewer)}`, shortCircuit: true } : next(name, from) });
  const native = [];
  globalThis.window = { measured: { draws: 0 }, start: () => window.requestAnimationFrame(draw) };
  globalThis.document = { body: {} };
  globalThis.requestAnimationFrame = (fn) => native.push(fn);
  globalThis.cancelAnimationFrame = () => {};
  t.mock.method(globalThis, "setTimeout", (fn) => queueMicrotask(() => {
    fn();
    queueMicrotask(() => native.splice(0).forEach((frame) => frame()));
  }));
  try {
    await mount("gb/fareham");
    assert.equal(firstDelta, 0, "a sky ready on the first frame must not get a head start");
    assert.equal(Math.fround(fade), 1);
    window.__proof.pose(null, 6);
    const at = last;
    window.__proof.repaint();
    assert.equal(last, at);
  } finally {
    hooks.deregister();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  }
});

test("differ counts pixels and honors the mask", () => {
  const a = frame(1, 2, 3, 4), b = frame(1, 9, 3, 9);
  assert.equal(differ(a, b), 2);
  assert.equal(differ(a, b, Uint8Array.of(0, 1, 0, 0)), 1);
});

test("calibrate masks base flicker and records the largest pairwise range", () => {
  const { mask, max, size } = calibrate([frame(1, 1, 1), frame(1, 2, 1), frame(1, 2, 3)]);
  assert.deepEqual([...mask], [0, 1, 1]);
  assert.equal(max, 2);
  assert.equal(size, 2);
});

test("passes needs little unmasked change and no more raw drift than the base", () => {
  const v = { pixels: 1e6, raw: 2700, masked: 40, max: 2850 };
  assert.ok(passes(v));
  assert.ok(!passes({ ...v, masked: 600 }));
  assert.ok(!passes({ ...v, raw: 2900 }));
  assert.ok(passes({ ...v, raw: 300, max: 0 }));
});

test("verdict requires the control to match too", () => {
  const run = { bytes: 10, digest: "d", counts: [[1, 2]], stable: true };
  const view = { name: "above", pixels: 1e6, raw: 100, masked: 0, controlRaw: 100, controlMasked: 0, max: 200 };
  assert.deepEqual([verdict(run, run, run, [view])].map(({ sameGeometry, sameCounts, samePictures }) => [sameGeometry, sameCounts, samePictures]), [[true, true, true]]);
  assert.ok(!verdict(run, run, run, [{ ...view, controlMasked: 900 }]).samePictures);
  assert.ok(!verdict(run, { ...run, digest: "x" }, run, [view]).sameGeometry);
  assert.ok(!verdict(run, { ...run, counts: [[1, 3]] }, run, [view]).sameCounts);
  assert.ok(!verdict(run, run, { ...run, stable: false }, [view]).sameCounts);
  const empty = { ...run, bytes: 0 };
  assert.ok(!verdict(empty, empty, empty, [view]).sameGeometry);
});

test("proof refuses to run without a caller context helper", async () => {
  await assert.rejects(proof({}, ["a", "b"], "x/y"), /options\.open/);
});
