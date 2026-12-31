import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { inside, METERS } from "../../packages/opencities/src/builder/geo.mjs";
import { bands, groundsOf, withGrounds } from "../scripts/art/buenos-aires-grounds.mjs";

const read = (f) => JSON.parse(readFileSync(new URL(`../../places/ar/buenos-aires/${f}`, import.meta.url), "utf8")), GROUNDS = groundsOf();
const size = (r) => Math.abs(r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0)) / 2;

test("a stand rises in bands away from the pitch and keeps its size", () => {
  const all = bands([[-50, 40], [50, 40], [50, 60], [-50, 60]], [0, 0], 12, 4);
  assert.deepEqual(all.map((b) => b.top), [3, 6, 9, 12]);
  assert.ok(Math.abs(all.reduce((t, b) => t + size(b.ring), 0) - 2000) < 20);
  const far = all.map((b) => Math.max(...b.ring.map(([, y]) => y)));
  assert.ok(far.every((y, i) => !i || y > far[i - 1]));
});
test("a bowl goes all the way around and leaves the pitch open", () => {
  const out = [[-100, -80], [100, -80], [100, 80], [-100, 80]], hole = [[-60, -40], [60, -40], [60, 40], [-60, 40]];
  const all = bands(out, [0, 0], 20, 5, hole);
  assert.equal(all.length, 5);
  assert.ok(Math.abs(all.reduce((t, b) => t + size(b.ring), 0) - (32000 - 9600)) < 400);
});
test("every football ground on the map is drawn the same way, with its name, and none is on the tour", () => {
  const facts = read("facts.json"), tour = read("place.json").landmarks.map((l) => l.id), { stadiums, buildings } = read("scene.json");
  assert.equal(GROUNDS.length, 29);
  for (const g of GROUNDS) {
    assert.ok(existsSync(new URL(`../../places/ar/buenos-aires/buildings/${g.id}.json`, import.meta.url)), g.name);
    assert.ok(read(`buildings/${g.id}.json`).sections.length > 0, g.name);
    assert.equal(facts[g.id]?.name, g.name);
    assert.ok(!tour.includes(g.id), g.name);
  }
  // People can click each one, and no outline has too many corners.
  for (const g of GROUNDS) {
    assert.equal(buildings.filter(([id]) => id === g.id).length, 1, `${g.name} can't be clicked`);
    assert.ok(g.sections.every((q) => q.outline.length <= 200), g.name);
  }
  assert.ok(!stadiums.some(([, ...r]) => GROUNDS.some((g) => g.under(r))), "a plain bowl is left under a ground");
});

test("nothing plain is left on a ground, also not a block that is only a part", () => {
  const { parts, buildings } = read("scene.json"), { center } = read("place.json"), facts = read("facts.json"), k = 2 * METERS, east = k * Math.cos((center[0] * Math.PI) / 180);
  for (const [flat, id] of [...parts.map((p) => [p.slice(10), p[9]]), ...buildings.filter(([b]) => !GROUNDS.some((g) => g.id === b)).map(([b, , ...r]) => [r, b])]) {
    const n = flat.length / 2, at = [center[0] + flat.reduce((t, v, i) => t + (i % 2 ? v : 0), 0) / n / k, center[1] + flat.reduce((t, v, i) => t + (i % 2 ? 0 : v), 0) / n / east];
    const g = GROUNDS.find((q) => q.lying(at));
    assert.ok(!g, `${id || "a block"} stands on ${g?.name}`);
  }
  for (const id of ["r18016440", "r18016441", "r18016442"]) assert.ok(!(id in facts), id);
});
test("no stand or wall reaches onto a pitch", () => {
  for (const g of GROUNDS.filter((q) => q.pitch)) {
    const kx = METERS * Math.cos((g.pitch[0][0] * Math.PI) / 180), flat = (r) => r.map(([lat, lon]) => [(lon - g.pitch[0][1]) * kx, (lat - g.pitch[0][0]) * METERS]), field = flat(g.pitch);
    const deep = ([x, y]) => Math.min(...field.map(([ax, ay], i) => { const [bx, by] = field[(i + 1) % field.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); }));
    // Some stands touch the line on the map itself, so half a meter is allowed.
    for (const q of g.sections) flat(q.outline).forEach((a, i, all) => { const b = all[(i + 1) % all.length]; for (let t = 0; t < 1; t += 0.05) { const p = a.map((v, k) => v + (b[k] - v) * t); assert.ok(!inside(p, field) || deep(p) < 0.5, `${g.name}: ${deep(p).toFixed(1)} m`); } });
  }
  // A wall on the line itself would also be wrong.
  for (const g of GROUNDS.filter((q) => q.pitch && q.kind === "wall")) assert.ok(g.pitch.every((p) => inside(p, g.whole)), g.name);
});
test("drawing the grounds again changes nothing", () => {
  const scene = read("scene.json"), again = withGrounds(scene, read("facts.json"), read("place.json").center);
  assert.deepEqual(again.scene, scene);
  assert.deepEqual(again.facts, read("facts.json"));
});
test("the tour shows no country's name, and no house has a joke for a name", () => {
  const { landmarks } = read("place.json"), facts = read("facts.json");
  assert.ok(!landmarks.some((l) => /\u963f\u6839\u5ef7|argentin/i.test(JSON.stringify(l.names))));
  assert.ok(!Object.values(facts).some((f) => /^[67]{6,}$/.test(f.name ?? "")));
});
test("the bridge is a plain deck and one straight mast, and its designer is named", () => {
  const { faces } = read("models/puente-de-la-mujer.json"), sources = readFileSync(new URL("../../places/ar/buenos-aires/SOURCES.md", import.meta.url), "utf8");
  // One tapered piece has four sides and a tip, so 10 triangles. The cables had their own color.
  assert.equal((faces.find(([color]) => color === "#e8e8e4").length - 2) / 3, 10);
  assert.ok(!faces.some(([color]) => color === "#dfe1e1"));
  assert.match(sources, /Santiago Calatrava/);
  assert.match(sources, /commons\.wikimedia\.org\/wiki\/File:2011\.10\.17\.151426/);
});
