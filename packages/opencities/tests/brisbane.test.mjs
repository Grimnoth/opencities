import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import brisbane from "../src/builder/cities/au-brisbane.mjs";
import { mostCanopyIn } from "../src/builder/records.mjs";
import { applyEdits } from "../src/engine/data.ts";
import { groundOf } from "../src/engine/hills.ts";
import { ROOF } from "../src/engine/parts.ts";
import { solidsOf } from "../src/engine/pick.ts";
import { lineOf } from "../src/engine/rails.ts";
import { boxOf, insideOf, project, sites } from "../src/builder/geo.mjs";
import { offPlazas } from "../src/builder/greenery.mjs";
import { buildScene } from "../src/builder/scene.mjs";

const CENTER = [-27.469, 153.029], ROOT = fileURLToPath(new URL("../../../", import.meta.url)), PLACE = join(ROOT, "places/au/brisbane");

test("Brisbane draws more of the trees that the satellite sees, and other cities as many as before", () => {
  assert.equal(mostCanopyIn(CENTER), 128_000);
  for (const at of [[-33.8615, 151.2106], [48.8566, 2.3522]]) assert.equal(mostCanopyIn(at), undefined);
});

test("the satellite adds no tree to the watered lawns of the City Botanic Gardens", () => {
  const [gardens] = brisbane.greenery.open, holds = insideOf(gardens);
  assert.ok(holds([-27.4755, 153.03]));
  // Queen Street and the cliffs across the river are outside.
  assert.ok(!holds([-27.4698, 153.0252]) && !holds([-27.4755, 153.0347]));
});

test("no tree is guessed on the paths of Anzac Square, in the Great Court or in the view from Mt Coot-tha", () => {
  const { open, cleared } = brisbane.greenery, square = insideOf(open.at(-1)), [terrace, court] = cleared.map((r) => insideOf(r));
  assert.ok(square([-27.46654, 153.02667]) && !square([-27.4673, 153.0273]));
  assert.ok(terrace([-27.4849, 152.9592]));
  assert.ok(court([-27.4974, 153.0133]) && !court([-27.4962, 153.0133]));
});

test("a wood on the map fills an open lawn, and stays out of a cleared one", () => {
  const p = project(CENTER), at = (x, y) => p.from([x, y]), geometry = [[-300, -300], [300, -300], [300, 300], [-300, 300], [-300, -300]].map(([x, y]) => at(x, y));
  const lawn = [[-100, -100], [100, -100], [100, 100], [-100, 100]], holds = insideOf(lawn);
  const grown = (options) => {
    // Nothing outside the wood is green here.
    const canopy = Object.assign(offPlazas([lawn], () => false), { everywhere: true, wild: () => false, ...options });
    const { trees } = buildScene({ center: CENTER, reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [{ type: "way", id: 1, tags: { natural: "wood" }, geometry }] }, canopy });
    const spots = Array.from({ length: trees.length / 6 }, (_, i) => [trees.readInt16LE(i * 6), trees.readInt16LE(i * 6 + 2)]);
    return { all: spots.length, lawn: spots.filter(holds).length };
  };
  const open = grown({}), cleared = grown({ grows: offPlazas([lawn], () => true) });
  assert.ok(open.lawn > 50);
  assert.equal(cleared.lawn, 0);
  assert.ok(cleared.all > 500);
});

test("no section of a building in Brisbane crosses itself", () => {
  const p = project(CENTER), turn = ([a, b], [c, d], [e, f]) => (c - a) * (f - b) - (d - b) * (e - a);
  const cross = (a, b, c, d) => turn(a, b, c) * turn(a, b, d) < -1e-6 && turn(c, d, a) * turn(c, d, b) < -1e-6, bad = new Set();
  for (const file of readdirSync(join(PLACE, "buildings")).filter((f) => f.endsWith(".json"))) for (const { outline = [] } of JSON.parse(readFileSync(join(PLACE, "buildings", file), "utf8")).sections ?? []) {
    const ring = outline.map(([lat, lon]) => p.exact({ lat, lon })), n = ring.length;
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (cross(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n])) bad.add(file);
  }
  assert.deepEqual([...bad], []);
});

test("no bench in Brisbane ends up on a railway", () => {
  const copy = mkdtempSync(join(tmpdir(), "benches-"));
  try {
    for (const f of ["place", "scene", "rails", "street", "furniture"]) copyFileSync(join(PLACE, `${f}.json`), join(copy, `${f}.json`));
    const said = execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", join(ROOT, "site/scripts/art/brisbane-benches.mjs"), copy], { encoding: "utf8" });
    assert.match(said, /^[1-9]\d* benches near a track, 0 taken out/);
  } finally { rmSync(copy, { recursive: true, force: true }); }
});

test("satellite greenery leaves streets open without taking their trees or mapped lawns", () => {
  const centre = insideOf(brisbane.greenery.mapped);
  assert.ok(centre([-27.4713, 153.0283]) && !centre([-27.464, 153.06]));
  const square = (x) => [[x - 80, -80], [x + 80, -80], [x + 80, 80], [x - 80, 80]];
  const fields = [square(0), square(200), square(400), square(600)];
  assert.deepEqual(brisbane.greenery.offStreets(fields, [
    [6, -100, 0, 100, 0], [6, 200, 0, 230, 0], [6, 300, 84, 500, 84],
  ]), [fields[3]]);
  const draw = (center) => {
    const p = project(center), line = (points) => points.map((q) => p.from(q));
    const road = { type: "way", id: 1, tags: { highway: "residential" }, geometry: line([[-200, 0], [200, 0]]) };
    const lawn = { type: "way", id: 2, tags: { leisure: "park" }, geometry: line([...square(400), square(400)[0]]) };
    const canopy = Object.assign(() => true, { fields: [fields[0]], wild: () => true });
    return buildScene({ center, reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [road, lawn] }, canopy });
  };
  const here = draw(CENTER);
  assert.deepEqual(here.scene.green, [fields[2].flat()]);
  for (const center of [[-33.8615, 151.2106], [48.8566, 2.3522]]) {
    const elsewhere = draw(center);
    assert.equal(elsewhere.scene.green.length, 2);
    assert.deepEqual(here.trees, elsewhere.trees);
  }
});

test("both shelters on King George Square are open underneath after a rebuild", () => {
  const { buildings, parts } = JSON.parse(readFileSync(join(PLACE, "scene.json"), "utf8"));
  for (const id of ["w482580487", "w482580489"]) {
    assert.ok(!buildings.some((b) => b[0] === id));
    const structure = parts.filter((p) => p[9] === id);
    assert.equal(structure.filter((p) => p[2] === ROOF.arcade && p[1] >= 6).length, 1);
    const posts = structure.filter((p) => !p[1]);
    assert.ok(posts.length >= 4);
    for (const p of posts) {
      const [w, s, e, n] = boxOf(Array.from({ length: (p.length - 10) / 2 }, (_, i) => p.slice(10 + 2 * i, 12 + 2 * i)));
      assert.ok(e - w <= 2 && n - s <= 2);
    }
  }
});

test("trains and their wires clear station walls, including Milton and Taringa", () => {
  const read = (name) => JSON.parse(readFileSync(join(PLACE, name + ".json"), "utf8"));
  const buildings = Object.fromEntries(readdirSync(join(PLACE, "buildings")).filter((f) => f.endsWith(".json")).map((f) => {
    const id = f.slice(0, -5);
    return [id, read("buildings/" + id)];
  }));
  const scene = applyEdits(read("scene"), { buildings }, CENTER), ground = groundOf(scene.hills), samples = [];
  for (const track of read("rails").tracks) {
    const line = lineOf(track, 1);
    for (let i = 1; i < line.length; i++) {
      const a = line[i-1], b = line[i], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
      const count = Math.ceil(length * 2);
      for (let j = 0; j < count; j++) {
        const t = j / count, y = a.y + t * (b.y - a.y);
        for (const side of [-1.43, 0, 1.43]) {
          const height = !side && track[0] % 2 === 0 ? 5.7 : 4;
          samples.push([a.x + dx * t + dz * side / length, -a.z - dz * t + dx * side / length, y, height]);
        }
      }
    }
  }
  const path = sites(samples), hits = new Set();
  for (const wall of solidsOf(scene, ground, true)) {
    if (wall.rough || wall.site) continue;
    const ring = wall.ring.map((p) => [p.x, p.y]), inside = insideOf(ring);
    path.mark(...boxOf(ring), ([x, y, z, height]) => {
      if (z + height > wall.low && z + 0.3 < wall.high && inside([x, y])) hits.add(wall.id || ring[0].join());
      return false;
    });
  }
  assert.deepEqual([...hits], []);
});
