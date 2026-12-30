import assert from "node:assert/strict";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { packNear, soup } from "../src/builder/detail.mjs";
import { readNear } from "../src/engine/near.ts";
import { OPENED, PAVED, UNOPENED, UNPAVED } from "../src/engine/paved.ts";

const read = (b) => { const all = gunzipSync(b); return readNear(all.buffer.slice(all.byteOffset, all.byteOffset + all.length)); };

test("asphalt leaves out the spots that paving marked, and nothing else", () => {
  // What a graphics chip does with one pixel.
  const passes = (m, there) => m.stencilFunc !== THREE.NotEqualStencilFunc || (m.stencilRef & m.stencilFuncMask) !== (there & m.stencilFuncMask);
  for (const other of [0, 1, 2]) {
    const marked = (other & ~PAVED.stencilWriteMask) | (PAVED.stencilRef & PAVED.stencilWriteMask);
    assert.equal(passes(UNPAVED, other), true);
    assert.equal(passes(UNPAVED, marked), false);
    // The numbers of shadows and water stay as they were.
    assert.equal(marked & 127, other);
  }
  assert.equal(UNPAVED.stencilWriteMask, 0);
  // Nothing covers the opening over a railway's cutting, and sidewalks do lie on paving.
  for (const m of [UNPAVED, UNOPENED]) assert.equal(passes(m, OPENED), false);
  assert.equal(passes(UNOPENED, PAVED.stencilRef), true);
});

test("a detailed file says that it is paving, on a computer and on a phone", async () => {
  const flat = () => Object.assign(soup(), { position: [0, 0, 0, 0, 0, 4, 4, 0, 4], normal: [0, 1, 0, 0, 1, 0, 0, 1, 0], uv: Array(6).fill(0), color: [0x888888], kind: [1] });
  const paving = await packNear(flat(), { sheet: null, spots: [], paving: true }), other = await packNear(flat(), { sheet: null, spots: [] });
  for (const b of [paving.full, paving.small]) assert.equal(read(b).head.paving, true);
  for (const b of [other.full, other.small]) assert.equal(read(b).head.paving, undefined);
  assert.equal(read(readFileSync(new URL("../../../places/jp/kyoto/near/ninenzaka.bin", import.meta.url))).head.paving, true);
});
