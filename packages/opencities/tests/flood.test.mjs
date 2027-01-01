import assert from "node:assert/strict";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { checkModel } from "../src/check.mjs";
import { lightShape, packNear, soup, SURFACES } from "../src/builder/detail.mjs";
import { surfaceOf } from "../src/builder/glb.mjs";
import { modelGeometry } from "../src/engine/models.ts";
import { readNear } from "../src/engine/near.ts";
import { FACADE } from "../src/engine/shaders.ts";

/** A floodlit box, 10 meters wide and 20 tall. */
function box() {
  const s = soup(), sides = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]]];
  for (const [n, a, b] of sides) for (const three of [[[-1, -1], [1, -1], [1, 1]], [[-1, -1], [1, 1], [-1, 1]]]) {
    for (const [u, v] of three) {
      const [x, y, z] = [0, 1, 2].map((j) => n[j] + a[j] * u + b[j] * v);
      s.position.push(x * 5, (y + 1) * 10, z * 5);
      s.normal.push(...n);
      s.uv.push(0, 0);
      s.color.push(0xdddddd);
    }
    s.kind.push(13); s.under.push(13); s.picture.push(0); s.flat.push(0);
  }
  return s;
}

test("a material named flood is floodlit stone, unless it has a picture", () => {
  assert.equal(SURFACES[surfaceOf({ name: "Flood stone" })], "floodlit stone");
  assert.equal(surfaceOf({ name: "flood", pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }), 11);
});

test("floodlit stone stays floodlit up close", async () => {
  const { full, small } = await packNear(box(), { sheet: null, spots: [] });
  for (const file of [full, small]) {
    const raw = gunzipSync(file), n = readNear(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
    assert.deepEqual([...new Set(Array.from({ length: n.head.corners }, (_, i) => n.place[i * 4 + 3]))], [13]);
  }
});

test("floodlit stone stays floodlit from far away, and passes the check", async () => {
  const { corners, faces } = await lightShape(box()), model = { id: "x", name: "X", building: "w1", by: "someone", at: [40, -111], source: "https://example.org/x", license: "MIT", notes: "n", foot: 0, corners, faces };
  assert.deepEqual(faces.map((f) => f[1]), ["flood"]);
  const { foot, ...file } = model;
  assert.deepEqual(checkModel(file, "x.json", { center: [40, -111], reach: 1000, outlines: new Map([["w1", []]]) }), []);
  const { aBuild } = modelGeometry([model], () => 0).attributes, { aTurn } = modelGeometry([model], () => 3, [0], true).attributes;
  assert.deepEqual([...new Set(Array.from({ length: aBuild.count }, (_, i) => aBuild.getZ(i)))], [FACADE.flood]);
  // The packed form keeps what is known, times 8, and the kind of wall in one number.
  assert.deepEqual([...new Set(Array.from({ length: aTurn.count }, (_, i) => aTurn.array[i * 4 + 3]))], [3 * 8 + FACADE.flood]);
});

test("a lit ceiling gives light, so the floor under it isn't in the shade", async () => {
  /** A floor of 20 by 20 meters and a ceiling 4 meters over it, which is a bit wider. */
  const hall = (kind) => {
    const s = soup();
    for (const [half, up, n, k] of [[10, 0, 1, 1], [60, 4, -1, kind]]) for (const three of [[[-1, -1], [1, 1], [1, -1]], [[-1, -1], [-1, 1], [1, 1]]]) {
      for (const [u, v] of n > 0 ? three : [...three].reverse()) { s.position.push(u * half, up, v * half); s.normal.push(0, n, 0); s.uv.push(0, 0); s.color.push(0xdddddd); }
      s.kind.push(k); s.under.push(k); s.picture.push(0); s.flat.push(0);
    }
    return s;
  };
  const light = async (name) => {
    const { full } = await packNear(hall(SURFACES.indexOf(name)), { sheet: null, spots: [] }), raw = gunzipSync(full), n = readNear(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
    const floor = Array.from({ length: n.head.corners }, (_, i) => i).filter((i) => n.normal[i * 4 + 1] > 0).map((i) => n.color[i * 4 + 3]);
    return floor.reduce((a, b) => a + b, 0) / floor.length / 248;
  };
  assert.ok((await light("paint")) < 0.2); assert.ok((await light("neon")) > 0.95); assert.ok((await light("lamp")) > 0.95);
});
