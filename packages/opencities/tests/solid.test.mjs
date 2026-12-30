import assert from "node:assert/strict";
import { test } from "node:test";
import { solid } from "../src/engine/solid.ts";

test("the finished picture gets a solid alpha, its colors stay, and the mask and clear color are put back", () => {
  const pixel = [10, 20, 30, 140], mask = [true, true, true, true];
  let clear = [0.25, 0.5, 0.75, 0], known = false;
  const gl = {
    COLOR_BUFFER_BIT: 16384,
    colorMask(...m) { mask.splice(0, 4, ...m); },
    clear(bits) { assert.equal(bits, 16384); for (let i = 0; i < 4; i++) if (mask[i]) pixel[i] = clear[i] * 255; },
  };
  const color = { setMask(on) { known = on; gl.colorMask(on, on, on, on); }, setClear(r, g, b, a) { clear = [r, g, b, a]; } };
  solid({
    getContext: () => gl, state: { buffers: { color } },
    getClearColor: (c) => c.setRGB(0.25, 0.5, 0.75), getClearAlpha: () => 0,
    setClearColor(c, a) { color.setClear(c.r, c.g, c.b, a); },
  });
  assert.deepEqual(pixel, [10, 20, 30, 255]);
  assert.deepEqual(mask, [true, true, true, true]);
  assert.deepEqual(clear, [0.25, 0.5, 0.75, 0]);
  assert.equal(known, true);
});
