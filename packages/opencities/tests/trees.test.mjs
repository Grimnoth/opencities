import assert from "node:assert/strict";
import { statSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";
import * as THREE from "three";
import { shapeOf, speciesShape } from "../src/builder/plants.mjs";
import { BANYAN, CHERRY, IPE, JACARANDA, KANZAN, LAYERED, SLENDER, COLUMN, CONE, LIVEOAK, OPEN, shapeIn, OVAL, PALM, PARASOL, SPREADING, RED, ROUND, tallOf, SHAPES, UMBRELLA, USUAL, withShape } from "../src/engine/tree-shapes.mjs";
import { shapeTrees } from "../src/builder/tree-shapes.mjs";
import { leavesOf as leafCorners, manyOf, treeGeometry, treeShapes } from "../src/engine/detail.ts";
import { middle } from "../src/engine/explore/grow.ts";
import { closest, DESKTOP, leafy, leavesOf, MOST, PHONE, stand, vertexShader } from "../src/engine/explore/leaves.ts";
import { levelsOf } from "../src/engine/explore/twigs.ts";
import { treeVertex } from "../src/engine/shaders.ts";
import { compare, coniferForm, sheet } from "./crowns.mjs";

test("a tree's height and shape share one number, and a file without shapes reads as before", () => {
  for (const [tall, shape] of [[30, USUAL], [360, SPREADING], [999, RED]]) assert.deepEqual([tallOf(withShape(tall, shape)), shapeIn(withShape(tall, shape))], [tall, shape]);
  assert.equal(withShape(85), 85);
  assert.equal(withShape(85, undefined), 85);
  // Three numbers a tree are kept as whole numbers up to 32767.
  assert.ok(withShape(999, SHAPES.length - 1) < 32768);
});

test("wide crowns and stone pines keep their shape through a tree file", () => {
  for (const [shape, ...names] of [
    [UMBRELLA, "Samanea saman", "Albizia saman", "Enterolobium cyclocarpum", "Monkeypod"],
    [PARASOL, "Pinus pinea L.", "Italian stone pine"],
    [BANYAN, "Ficus benghalensis", "Ficus microcarpa :: Indian Laurel", "Ficus macrophylla"],
    [LIVEOAK, "Quercus virginiana", "Quercus agrifolia", "Coast live oak"],
  ]) for (const name of names) {
    const [stored] = Int16Array.of(withShape(172, shapeOf(name)));
    assert.deepEqual([shapeIn(stored), tallOf(stored)], [shape, 172], name);
  }
  assert.equal(shapeOf("Ficus carica"), ROUND);
  assert.equal(shapeOf("Albizia julibrissin"), LAYERED);
  for (const missing of ["NA", "Planting site (cut)", "Notaplant", "Notaplant spp", "Pinus?"]) assert.equal(speciesShape(missing), USUAL);
  for (const [genus, shape] of [["Arecaceae", PALM], ["Tilia spec.", OVAL], ["Pinus spp", CONE]]) assert.equal(speciesShape(genus), shape);
  assert.equal(speciesShape("Populus nigra", "Italica"), COLUMN);
});

test("only the shape of a tree changes, and only where a known one is close", () => {
  const rows = Int16Array.from([0, 0, 120, 100, 100, 90, -7, 4, 2085]), named = shapeTrees(rows, [[2, 1, SPREADING], [5, 1, PALM], [-7, 4, USUAL], [110, 100, PALM]]);
  assert.deepEqual([...named], [0, 0, 120 + 1000 * SPREADING, 100, 100, 90, -7, 4, 85]);
});

test("a surveyed trunk and a treetop must each be nearest to the other, then agree on height past 3 m", () => {
  const rows = Int16Array.from([0, 0, 50, 10, 0, 100, 60, 0, 135, 120, 0, 136, 180, 0, 90, 240, 0, 90]);
  const named = shapeTrees(rows, [[6, 0, PALM, 40], [44, 0, UMBRELLA, 10], [127, 0, BANYAN, 10], [128, 0, PALM, 13], [196.1, 0, PALM, 9], [234, 0, LIVEOAK, NaN]], true);
  assert.deepEqual([...named], [0, 0, 50, 10, 0, withShape(100, PALM), 60, 0, withShape(135, UMBRELLA), 120, 0, 136, 180, 0, 90, 240, 0, withShape(90, LIVEOAK)]);
  // Neither tie is a reason to guess. Keep the shape from the map.
  const tied = Int16Array.from([0, 0, 90, 6, 0, 100, 50, 0, withShape(110, ROUND)]);
  assert.deepEqual(shapeTrees(tied, [[3, 0, PALM, 9], [48, 0, OPEN, 11], [52, 0, RED, 11]], true), tied);
});

test("a walker sees only the nearest planted trees, with their exact ground and turn", () => {
  const group = (x, y, turn) => ({ geometry: { attributes: { aTree: new THREE.Float32BufferAttribute([x, 0, 11, turn], 4), aGround: new THREE.Float32BufferAttribute([y, 0.1, 0], 3) } } });
  const cells = new Set([{ middle: new THREE.Vector3(-400, 0, 400), near: [group(-1, 55, 0.25), group(-4, 20, 0.5)] }, { middle: new THREE.Vector3(400, 0, 400), near: [group(2, 21, 0.75), group(50, 20, 0)] }]);
  const list = stand(2);
  for (const _ of closest({ cells, usual: ROUND }, new THREE.Vector3(0, 20, 0), list, 45)) {}
  assert.deepEqual(list.rows.slice(0, 2).map(({ x, y, seed }) => [x, y, seed]), [[2, 21, 0.75], [-4, 20, 0.5]]);
  assert.equal(list.rows[2].distance, Math.hypot(1, 35));
});

async function walk(t, spots, small, usual = ROUND) {
  const motion = { matches: false }, urls = [];
  globalThis.matchMedia = () => motion;
  globalThis.document = { createElement: () => ({ getContext: () => ({
    drawImage() {}, getImageData: (_x, _y, w, h) => ({ data: new Uint8Array(w * h * 4).fill(255) }),
  }) }) };
  t.after(() => { delete globalThis.matchMedia; delete globalThis.document; });
  const clock = t.mock.method(performance, "now", () => 0);
  t.mock.method(THREE.ImageLoader.prototype, "loadAsync", async (url) => {
    urls.push(url);
    const size = small ? 512 : 1024;
    return url.includes("bark") ? { width: size / 4, height: size * 2 } : { width: size, height: size };
  });
  const [near] = treeShapes(usual === CONE).sort(Float32Array.from(spots.flat()), new Float32Array(spots.length * 3));
  const cell = { middle: new THREE.Vector3(), near: near.map(({ spots, feet }) => ({ geometry: { attributes: { aTree: spots, aGround: feet } } })) };
  const uWalker = { value: new THREE.Vector4(0, 0, 0, 0) }, scene = new THREE.Scene(), grove = { cells: new Set([cell]), usual, change: 0, uWalker };
  const leaves = leavesOf({ scene, grove, skin: {}, closeUp: { small } }, { getContext: () => ({ getContextAttributes: () => ({ antialias: true }) }) });
  const at = new THREE.Vector3(), follow = () => leaves.follow(at, 0.05);
  follow();
  assert.equal(uWalker.value.w, 0);
  await new Promise((go) => setImmediate(go));
  assert.ok(urls.length === 3 && urls.every((url) => url.endsWith("-small.webp") === small));
  return { motion, clock, cell, grove, scene, uWalker, leaves, follow, at };
}

test("a phone grows only nearby kinds, keeping unfinished trees plain and both round variants stable", async (t) => {
  const spots = Array.from({ length: 17 }, (_, i) => [i + 1, 0, i === 16 ? 312 : i > 1 ? 212 : 12, i === 1 ? 0.135 : 0.137]);
  const { motion, cell, grove, scene, uWalker, leaves, follow, clock } = await walk(t, spots, true);
  follow();
  assert.equal(scene.children.length, 1);
  // Both round trees can use the same reduced model. The third tree is still plain.
  assert.ok(uWalker.value.w > 0 && uWalker.value.w < 3);
  for (let i = 0; i < 30; i++) follow();
  const full = scene.children.filter((m) => !m.material.defines.MIDDLE);
  const [first, second] = full;
  assert.notDeepEqual(first.geometry.attributes.position.array, second.geometry.attributes.position.array);
  assert.deepEqual(full.map((m) => m.geometry.instanceCount), [1, 1, 14]);
  assert.equal(scene.children.length, 6); // one more batch for each of round, cone and palm
  assert.ok(first.material.alphaToCoverage && first.material.uniforms.uWind.value > 0);
  const buffers = scene.children.map((m) => m.geometry.attributes.aTree);
  const versions = buffers.map((a) => a.version);
  clock.mock.resetCalls();
  const allocations = t.mock.method(globalThis, "Float32Array");
  const cells = grove.cells;
  grove.cells = { [Symbol.iterator]() { assert.fail("rescan without moving"); } };
  for (let i = 0; i < 100; i++) follow();
  assert.equal(allocations.mock.callCount(), 0);
  assert.equal(clock.mock.callCount(), 0);
  assert.deepEqual(buffers.map((a) => a.version), versions);
  allocations.mock.restore(); grove.cells = cells;
  motion.matches = true;
  grove.cells.clear(); grove.change++;
  follow();
  assert.equal(first.material.uniforms.uWind.value, 0);
  assert.ok(scene.children.every((m) => !m.visible));
  grove.cells.add(cell); grove.change++;
  for (let i = 0; i < 30; i++) follow();
  assert.equal(scene.children.length, 6);
  assert.equal(first.geometry.attributes.aTree.getX(0), 1);
  let freed = 0;
  for (const key of ["uTwigs", "uSlopes", "uBark"]) first.material.uniforms[key].value.addEventListener("dispose", () => freed++);
  leaves.dispose();
  assert.equal(freed, 3);
  assert.equal(scene.children.length, 0);
  assert.equal(uWalker.value.w, 0);
});

// Check the ranges actually sent to the shader. A pair of pages makes one half-detail tree.
function checkRings(scene, walker, spots, limits) {
  const ranges = new Map(), counts = [0, 0, 0];
  let triangles = 0;
  for (const { geometry: g, material } of scene.children) {
    const { aTree, aBand } = g.attributes;
    assert.ok(g.instanceCount <= aTree.count);
    triangles += g.instanceCount * (g.index?.count ?? g.attributes.position.count) / 3;
    for (let j = 0; j < g.instanceCount; j++) {
      const x = aTree.getX(j), page = aBand.getX(j), low = aBand.getY(j), high = aBand.getZ(j);
      if (material.defines.MIDDLE && page === 0) {
        assert.equal(aBand.getX(j + 1), 1);
        assert.deepEqual([aTree.getX(j + 1), aBand.getY(j + 1), aBand.getZ(j + 1)], [x, low, high]);
        j++;
      } else assert.notEqual(page, 1);
      const level = material.defines.MIDDLE ? (page === 2 ? 2 : 1) : 0;
      counts[level]++;
      if (!ranges.has(x)) ranges.set(x, []);
      ranges.get(x).push({ low, high, level });
    }
  }
  assert.ok(counts[0] <= limits.full && counts[1] <= limits.half && counts[2] <= limits.few);
  assert.ok(ranges.size <= limits.few);
  assert.ok(triangles <= (limits === PHONE ? 60000 : 200000));
  for (const [x, z] of spots) {
    const d = Math.hypot(walker.x - x, walker.y, walker.z - z);
    const outer = walker.w ? THREE.MathUtils.smoothstep(walker.w - d, 0, Math.min(14, walker.w * 0.22)) : 0;
    const bands = (ranges.get(x) ?? []).sort((a, b) => a.level - b.level);
    assert.ok(bands.length + (outer < 1 ? 1 : 0) <= 2, `triple overlap at ${x}`);
    let end = 0;
    for (const { low, high } of bands) {
      assert.equal(low, end, `overlap or gap at ${x}`);
      end = Math.min(high, outer);
    }
    assert.equal(end, outer, `no replacement at ${x}`);
  }
  return counts;
}

for (const limits of [DESKTOP, PHONE]) test(`the meadow's far edge gets leaves when the ring has room (${limits.few} trees)`, async (t) => {
  const spots = [[25, 0, 17, 0.137], [180, 0, 21, 0.411], [196, 0, 18, 0.822], [202, 0, 16, 0.233]];
  const { scene, uWalker, follow, leaves } = await walk(t, spots, limits === PHONE, CONE);
  for (let i = 0; i < 50; i++) follow();
  assert.ok(uWalker.value.w > 196 && uWalker.value.w <= 200);
  assert.deepEqual(checkRings(scene, uWalker.value, spots, limits), [1, 0, 2]);
  leaves.dispose();
});

for (const limits of [DESKTOP, PHONE]) test(`Yosemite Village keeps all four forms in two draws (${limits.few} trees)`, async (t) => {
  // 200 trees inside 80 m, 740 inside 150 m. Use the same turns as a planted map.
  const spots = Array.from({ length: 740 }, (_, i) => {
    const d = Math.sqrt(i < 200 ? 6400 * (i + 0.5) / 200 : 6400 + 16100 * (i - 199.5) / 540);
    return [Math.fround(d * Math.cos(i * 2.4)), Math.fround(d * Math.sin(i * 2.4)), 13 + i % 11, i * 0.411 % 1];
  });
  const { scene, uWalker, follow, leaves } = await walk(t, spots, limits === PHONE, CONE);
  for (let i = 0; i < 40; i++) follow();
  assert.equal(scene.children.length, 2);
  const [full, half, few] = checkRings(scene, uWalker.value, spots, limits);
  assert.equal(full, limits.full);
  assert.ok(half > 0 && few > 0);
  for (const { geometry: { instanceCount, attributes: { aTree } } } of scene.children) {
    const forms = new Set(Array.from({ length: instanceCount }, (_, i) => coniferForm(aTree.getW(i))));
    assert.equal(forms.size, 4);
  }
  leaves.dispose();
});

for (const limits of [DESKTOP, PHONE]) test(`crowded rings shrink and stay complementary in flight and after jumps (${limits.few} trees)`, async (t) => {
  const spots = Array.from({ length: 1200 }, (_, i) => [(1200 - i) / 8, 0, 412, 0.25]);
  const { scene, uWalker, at, follow, leaves, clock } = await walk(t, spots, limits === PHONE);
  for (let i = 0; i < 32; i++) follow();
  assert.equal(scene.children.length, 2);
  const counts = checkRings(scene, uWalker.value, spots, limits);
  assert.equal(counts[0], limits.full);
  assert.ok(counts[1] && counts[2]);
  assert.ok(uWalker.value.w > limits.few / 8 && uWalker.value.w < (limits.few + 1) / 8);
  const versions = scene.children.map((m) => m.geometry.attributes.aBand.version);
  at.x = 0.7; follow();
  assert.deepEqual(scene.children.map((m) => m.geometry.attributes.aBand.version), versions);
  let now = 0;
  clock.mock.mockImplementation(() => now += 0.6);
  for (const [x, y] of [[5, 0], [21, 9], [130, 0], [0, 220], [32, 0]]) {
    at.set(x, y, 0);
    for (let i = 0; i < 14; i++) {
      follow();
      checkRings(scene, uWalker.value, spots, limits);
    }
    if (y === 220) assert.ok(scene.children.every((m) => !m.visible));
    else assert.ok(uWalker.value.w > 0);
  }
  leaves.dispose();
});

test("both reduced levels fit one extra draw and the combined triangle budget including padding", () => {
  let full = 0, page = 0;
  for (let shape = 1; shape < SHAPES.length; shape++) {
    const g = leafy(shape), steps = middle(shape);
    let result;
    do { result = steps.next(); } while (!result.done);
    const packed = result.value, count = packed.attributes.position.count;
    full = Math.max(full, g.index.count / 3);
    page = Math.max(page, count / 3);
    for (const level of [1, 2]) {
      const model = leafy(shape, 0, level), { position, aOffset, aLeaf } = model.attributes;
      assert.ok(model.index.count <= count * (level === 1 ? 2 : 1));
      for (let j = 0; j < model.index.count; j++) {
        const i = model.index.getX(j), part = level === 2 ? 2 : Math.floor(j / count), k = j % count;
        const p = packed.attributes[`position${part || ""}`], b = packed.attributes[`aBough${part || ""}`];
        assert.equal(p.getY(k), Math.fround(position.getY(i) + aOffset.getY(i)));
        assert.equal(b.getW(k) < 0, !!aLeaf.getX(i));
      }
      model.dispose();
    }
    packed.dispose(); g.dispose();
  }
  for (const limits of [DESKTOP, PHONE]) {
    const triangles = full * limits.full + page * (2 * limits.half + limits.few);
    assert.ok(triangles <= (limits === PHONE ? 60000 : 200000), `${triangles} triangles`);
  }
});

test("leafy trees stay under the triangle budget even in a grove of the heaviest kind", () => {
  for (const [shape, name] of SHAPES.entries()) {
    const g = leafy(shape, shape === ROUND ? 1 : 0), triangles = g.index.count / 3, { aLeaf, aOffset, uv } = g.attributes;
    assert.ok(triangles >= 700 && triangles <= 1800 && triangles * MOST < 70000, `${name}: ${triangles}`);
    assert.ok(aLeaf.array.some((a) => !a) && aLeaf.array.some((a) => a > 0.5), name);
    for (let i = aLeaf.array.findIndex((v) => v > 0); i < aLeaf.count; i++) assert.ok(Math.hypot(aOffset.getX(i), aOffset.getY(i), aOffset.getZ(i)) < 0.5, name);
    // A strip crossing into the next picture would give both the wrong leaves and the wrong slope.
    const tile = (i) => Math.floor(uv.getX(i) * 4) + Math.floor(uv.getY(i) * 4) * 4;
    for (let i = 0; i < g.index.count; i += 3) {
      const [a, b, c] = g.index.array.subarray(i, i + 3);
      if (aLeaf.getX(a)) assert.ok(tile(a) === tile(b) && tile(b) === tile(c), name);
      const area = (uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) - (uv.getY(b) - uv.getY(a)) * (uv.getX(c) - uv.getX(a));
      assert.ok(Math.abs(area) > 0, `${name}: no slope directions`);
    }
    g.dispose();
  }
});

const drive = (name) => new URL(`../../../site/public/drive/${name}.webp`, import.meta.url).pathname;

test("the two sizes of the tree pictures fit the download and graphics budgets, including mipmaps", async () => {
  let bytes = 0;
  for (const small of [false, true]) {
    const size = small ? 512 : 1024;
    let memory = 0;
    for (const name of ["leaves", "leaves-n", "bark"]) {
      const file = drive(name + (small ? "-small" : "")), { width, height } = await sharp(file).metadata();
      bytes += statSync(file).size;
      assert.deepEqual([width, height], name === "bark" ? [size / 4, size * 2] : [size, size]);
      memory += width * height * 4 * 4 / 3;
    }
    assert.ok(memory <= (small ? 7 : 25) * 1e6);
  }
  assert.ok(bytes <= 700000, `${bytes} bytes`);
});

for (const suffix of ["", "-small"]) test(`the ${suffix ? "phone " : ""}twig picture keeps its gaps at each smaller size, with leaf color in clear pixels`, async () => {
  const { data, info } = await sharp(drive(`leaves${suffix}`)).raw().toBuffer({ resolveWithObject: true });
  const levels = await levelsOf(data, info.width);
  const cover = ({ data, width }) => {
    let n = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] >= 128) n++;
      else if (!data[i] && !data[i - 2]) assert.fail(`Black edge at ${width}`);
    }
    return n / (width * width);
  };
  const full = cover(levels[0]);
  assert.ok(full > 0.1 && full < 0.4);
  for (const level of levels.slice(1)) assert.ok(Math.abs(cover(level) - full) <= 0.01 + 0.5 / level.width ** 2, `${level.width} pixels`);
  const counts = ({ width, data }) => {
    const n = new Uint32Array(16);
    for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] >= 128) {
      n[Math.floor(y * 4 / width) * 4 + Math.floor(x * 4 / width)]++;
    }
    return n;
  };
  const original = counts(levels[0]);
  for (const level of levels.filter((l) => l.width >= 32)) {
    assert.deepEqual(counts(level), original.map((n) => Math.round(n * (level.width / info.width) ** 2)));
  }
});

test("from 15 m at eye height the crown is full but lets sky through, without changing its color", async () => {
  const levels = await sheet();
  for (const [shape, name] of SHAPES.entries()) {
    const [low, high] = shape === OPEN ? [60, 70] : [UMBRELLA, PARASOL, LAYERED, IPE, JACARANDA, SLENDER, CHERRY, KANZAN].includes(shape) ? [72, 82]
      : shape === PALM ? [60, 80] : shape === COLUMN ? [85, 98] : shape === CONE ? [80, 92] : [80, 88];
    const { share, gain, lit } = compare(shape, levels, 0.137, 12, 420);
    assert.ok(share * 100 >= low && share * 100 <= high, `${name}: ${(100 * share).toFixed(1)}% leaves`);
    assert.ok(Math.abs(gain - 1) < 0.04, `${name}: ${gain} times the base color`);
    assert.ok(lit.every((n) => Math.abs(n - 1) < 0.07), `${name}: lit RGB ratios ${lit}`);
  }
  const other = compare(ROUND, levels, 0.135, 12, 420);
  assert.ok(other.share >= 0.8 && other.share <= 0.88 && Math.abs(other.gain - 1) < 0.04 && other.lit.every((n) => Math.abs(n - 1) < 0.07));
});

test("the four conifer forms keep their spread and afternoon light through both handovers", async () => {
  const pictures = await sheet();
  for (const seed of [0.162, 0.23, 0.137, 0.096]) for (const level of [0, 1, 2]) {
    const { width, lit, share } = compare(CONE, pictures, seed, 18, 660, 75, level);
    const name = `form ${coniferForm(seed)}, level ${level}`;
    assert.ok(Math.abs(width - 1) <= 0.15, `${name}: width ratio ${width}`);
    assert.ok(lit.every((n) => Math.abs(n - 1) < 0.07), `${name}: lit RGB ratios ${lit}`);
    assert.ok(share > 0.55 && share < 0.94, `${name}: ${100 * share}% leaves`);
  }
});

test("the stone pine's sprays stay in a shallow cap at every level", () => {
  function cap(g) {
    const { position, aLeaf, aOffset } = g.attributes;
    let low = Infinity, top = -Infinity;
    for (let i = 0; i < position.count; i++) if (aLeaf.getX(i)) {
      const y = position.getY(i) + (aOffset?.getY(i) ?? 0);
      low = Math.min(low, y); top = Math.max(top, y);
    }
    g.dispose();
    return { low, top };
  }
  const plain = cap(treeGeometry(true, PARASOL));
  for (const level of [0, 1, 2]) {
    const { low, top } = cap(leafy(PARASOL, 0, level));
    assert.ok(Math.abs(low - plain.low) < 0.03 && Math.abs(top - plain.top) < 0.03, `level ${level}: ${low} to ${top}`);
  }
});

test("up close on a phone, foliage has gaps but no bare crowns", async () => {
  const levels = await sheet(true);
  for (const [shape, name] of SHAPES.entries()) {
    const { share } = compare(shape, levels, 0.137, 12, 320, 6);
    assert.ok(share > 0.5 && share < 0.98, `${name}: ${(100 * share).toFixed(1)}% leaves`);
  }
});

test("the lighter crowns keep their gaps, base color and afternoon light down the block", async () => {
  const pictures = await sheet();
  for (let shape = 1; shape < SHAPES.length; shape++) for (const level of [1, 2]) {
    const distance = level * 60, name = `${SHAPES[shape]} at ${distance} m`;
    const full = compare(shape, pictures, 0.137, 12, 240, distance);
    const { share, gain, lit } = compare(shape, pictures, 0.137, 12, 240, distance, level);
    assert.ok(share > 0.55 && share < 0.94 && Math.abs(full.share - share) < 0.1, `${name}: ${full.share} to ${share}`);
    assert.ok(Math.abs(gain - 1) < 0.04, `${name}: ${gain} times the base color`);
    assert.ok(lit.every((n) => Math.abs(n - 1) < 0.07), `${name}: lit RGB ratios ${lit}`);
  }
});

test("every shape has a shape one meter tall, no heavier than the usual tree", () => {
  const most = treeGeometry(true).attributes.position.count;
  for (let shape = 1; shape < SHAPES.length; shape++) {
    const g = treeGeometry(true, shape);
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y > -0.02 && g.boundingBox.max.y > 0.9 && g.boundingBox.max.y < 1.1, `${SHAPES[shape]} reaches from ${g.boundingBox.min.y} to ${g.boundingBox.max.y}`);
    assert.ok(g.attributes.position.count <= most, `${SHAPES[shape]} has ${g.attributes.position.count} corners, over ${most}`);
    assert.ok([...g.attributes.normal.array].every(Number.isFinite));
  }
});

test("trees are sorted by shape, and a place without shapes is still drawn in one go", () => {
  const spots = (...tall) => Float32Array.from(tall.flatMap((t, i) => [i, i, t, 0.5])), feet = (n) => new Float32Array(n * 3);
  for (const conifers of [false, true]) {
    const [near, far] = treeShapes(conifers).sort(spots(10, 12, 9), feet(3));
    assert.deepEqual([near.length, far.length, near[0].count], [1, 1, 3]);
    assert.deepEqual([...near[0].spots.array], [...spots(10, 12, 9)]);
  }
  const [near, far] = treeShapes().sort(spots(10, 612, 109, 310), feet(4));
  // The round tree the file names joins the usual ones. From far away all four share a shape.
  assert.deepEqual([near.map((g) => g.count).sort(), far.length], [[1, 1, 2], 1]);
  assert.equal(near.find((g) => g.count === 2).spots.array[6], 9);
  assert.equal(treeShapes(true).sort(spots(10, 110), feet(2))[1].length, 2);
});

test("no tree shader declares more inputs than WebGL has room for", () => {
  // Every one that is declared counts, used or not. One too many and those trees vanish, with only a line in the console.
  const inputs = (shader, defines = []) => {
    const on = [], names = new Set(["position", "normal", "uv"]);
    for (const line of shader.split("\n").map((l) => l.trim())) {
      const [, word, name] = line.match(/^#(ifdef|ifndef)\s+(\w+)/) ?? [];
      if (word) on.push(defines.includes(name) === (word === "ifdef"));
      else if (/^#if\b/.test(line)) on.push(true);
      else if (/^#else\b/.test(line)) on.push(!on.pop());
      else if (/^#endif\b/.test(line)) on.pop();
      else if (on.every(Boolean)) for (const [, list] of line.matchAll(/\battribute\s+\w+\s+([^;]+);/g)) for (const n of list.split(",")) names.add(n.trim());
    }
    return names.size;
  };
  assert.equal(inputs(treeVertex), 6);
  for (const kind of [["TWIGS"], ["TWIGS", "MIDDLE"]]) assert.ok(inputs(vertexShader, kind) <= 16, `${kind.join(" and ")}: ${inputs(vertexShader, kind)}`);
});

test("every shape keeps its triangles, with each repeated corner only once", () => {
  const names = ["position", "normal", "aLeaf"], corner = (g, i) => names.flatMap((n) => { const { array, itemSize } = g.attributes[n]; return [...array.subarray(i * itemSize, (i + 1) * itemSize)]; }).join();
  for (const conifers of [false, true]) for (let shape = 1; shape < SHAPES.length; shape++) {
    const usual = conifers ? CONE : ROUND, groups = treeShapes(conifers).sort(Float32Array.of(1, 2, shape * 100 + 9, 0.5), new Float32Array(3));
    for (const [far, [{ model }]] of groups.entries()) {
      const loose = treeGeometry(!far, far ? (shape === usual ? usual : ROUND) : shape), count = loose.attributes.position.count, own = model.attributes.position.count;
      assert.equal(model.index.count, count);
      for (let i = 0; i < count; i++) assert.equal(corner(model, model.index.getX(i)), corner(loose, i), `shape ${shape}, corner ${i}`);
      assert.equal(new Set(Array.from({ length: own }, (_, i) => corner(model, i))).size, own, `shape ${shape} repeats a corner`);
      // From far away only the leaves are drawn, as the first so many corners.
      assert.equal(model.userData.leaves, leafCorners(loose));
    }
  }
});
test("trees share their corners, and those that can be taken away have all of their own", () => {
  const [[{ model }]] = treeShapes().sort(Float32Array.of(1, 2, 9, 0.5), new Float32Array(3)), all = (g) => [g.index, ...Object.values(g.attributes)];
  assert.deepEqual(new Set(all(manyOf(model, false))), new Set(all(model)));
  const own = manyOf(model, true);
  assert.ok(all(own).every((a) => !all(model).includes(a)));
  assert.deepEqual(all(own).map((a) => [...a.array]), all(model).map((a) => [...a.array]));
});

test("low bushes on a dry hill are simpler up close and from far away, and trees there aren't", () => {
  const corners = (tall, cushions) => treeShapes(false, cushions).sort(new Float32Array([0, 0, 100 + tall, 0.5]), new Float32Array(3)).map(([g]) => g.model.index.count);
  const [near, far] = corners(1.5, true), [treeNear, treeFar] = corners(1.5, false);
  assert.ok(near * 2.5 < treeNear);
  assert.ok(far * 3 < treeFar);
  assert.deepEqual(corners(8, true), corners(8, false));
});

test("bushes keep out of the sea", async () => {
  const { dryOf } = await import("../src/builder/woods.mjs"), square = [0, 0, 100, 0, 100, 100, 0, 100], isle = [200, 0, 220, 0, 220, 20, 200, 20];
  const dry = dryOf({ land: [square], islands: [isle] });
  assert.deepEqual([[50, 50], [210, 10], [150, 50]].map(([x, y]) => dry(x, y)), [true, true, false]);
  assert.ok(dryOf({ land: [square], inland: true })(150, 50));
});
