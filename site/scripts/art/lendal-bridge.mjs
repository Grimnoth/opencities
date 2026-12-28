// Lendal Bridge in York, drawn in code. Run: node site/scripts/art/lendal-bridge.mjs places/gb/york, then npm run roads -- places/gb/york
// Its line and width are from OpenStreetMap. The iron arch, the rings above it, the railing with its shields and the lamps follow
// openly licensed photos on Geograph (7720574, 6817264, 7956253, 5262580). u runs across the river from the station's side, v upstream.
// York's map is flat and its river lies at the height of the streets, so the arch is flatter than the real one. The road's rise
// from the streets on both sides is the one that the Environment Agency's laser scan shows.
import { readFileSync, writeFileSync } from "node:fs";
import { M, side, york } from "./york-kit.mjs";

const [folder] = process.argv.slice(2), { PI, abs, cos, sin, hypot, min } = Math;
const HOME = [53.959966, -1.087286], TURN = 50.1, KX = 111320 * cos((HOME[0] * PI) / 180), H = 3.2, SPAN = 25.6, V = [-6.05, 5.65];
const IRON = "paint #dcdfdc", SHADE = "paint #b9c0c3", RED = "paint #a5342c", GOLD = "paint #c79a3c", STONE = "ashlar #a89a7f", CAP = "stone #b5a98f";
/** The road's height at `u` meters from the middle, and the arch's under side, above the water. */
const road = (u) => H - 0.7 * (u / 30) ** 2, arch = (u) => 0.25 + 2.2 * (1 - (u / SPAN) ** 2);

const d = york(), { k } = d, { s } = k, N = 32, at = (i) => -SPAN + (2 * SPAN * i) / N, p = (u, v, y) => [u, y - H, -v];
/** A long piece that follows two curves, between two sides of the bridge. */
function strip(m, v0, v1, low, high, a = 0, b = N, step = at) {
  for (let i = a; i < b; i++) {
    const [u, w] = [step(i), step(i + 1)], q = (x, v, f) => p(x, v, f(x));
    d.face(m, [0, 1, 0], q(u, v0, high), q(w, v0, high), q(w, v1, high), q(u, v1, high)); d.face(m, [0, -1, 0], q(u, v0, low), q(w, v0, low), q(w, v1, low), q(u, v1, low));
    for (const [v, z] of [[v0, 1], [v1, -1]]) d.face(m, [0, 0, z], q(u, v, low), q(w, v, low), q(w, v, high), q(u, v, high));
  }
}
// The footways and what carries the road.
strip(M.path, V[0] + 0.1, V[1] - 0.1, (u) => road(u) - 0.45, (u) => road(u) - 0.05);
for (const v of [-4.2, -2.1, 0, 2.1, 4.2]) strip(SHADE, v - 0.15, v + 0.15, arch, (u) => arch(u) + 0.35);
for (const [v, e] of [[V[0], 1], [V[1], -1]]) {
  strip(IRON, v, v + e * 0.35, arch, (u) => arch(u) + 0.42); strip(IRON, v - e * 0.12, v + e * 0.3, (u) => road(u) - 0.35, (u) => road(u) + 0.12);
  // Rings that shrink toward the middle fill the space over the arch.
  const f = e > 0 ? side([-SPAN, v], [SPAN, v]) : side([SPAN, v], [-SPAN, v]);
  for (const w of [-1, 1]) for (let u = SPAN - 0.2; ;) { const r = (road(u - 0.6) - 0.35 - arch(u - 0.6) - 0.42) / 2; if (r < 0.16) break; const c = u - r, y = arch(c) + 0.42 + r - H; d.rib(IRON, f, Array.from({ length: 13 }, (_, i) => [SPAN + w * e * c + r * cos((i * PI) / 6), y + r * sin((i * PI) / 6)]), 0.1, -0.2, 0.12); if (r > 0.55) { const x = SPAN + w * e * c; k.block(RED, f, x - r * 0.42, x + r * 0.42, y - r * 0.45, y + r * 0.5, -0.16, -0.06); } u -= 2 * r + 0.05; }
  // The railing: a top and a bottom bar, with a round shield between every two posts.
  const inner = [v, v + e * 0.22]; strip(IRON, ...inner, (u) => road(u) + 0.98, (u) => road(u) + 1.16); strip(IRON, ...inner, (u) => road(u) + 0.12, (u) => road(u) + 0.3);
  // People also see it from the road.
  const slab = (m, g, a, b, y0, y1, e0, e1) => { k.block(m, g, a, b, y0, y1, e0, e1); d.back(m, g, a, b, y0, y1, e0); };
  const n = 64; for (let i = 0; i <= n; i++) { const u = -SPAN + (2 * SPAN * i) / n, x = SPAN + e * u, y = road(u) - H; slab(IRON, f, x - 0.07, x + 0.07, y + 0.3, y + 0.98, -0.2, -0.02); if (i < n) { const c = u + SPAN / n, z = SPAN + e * c, q = road(c) - H + 0.64; slab(i % 2 ? RED : GOLD, f, z - 0.15, z + 0.15, q - 0.2, q + 0.2, -0.15, -0.05); for (const g of [-1, 1]) slab(IRON, f, z - 0.36, z + 0.36, q + g * 0.27 - 0.035, q + g * 0.27 + 0.035, -0.15, -0.05); } }
  // Three lamps on a post in the middle of each side.
  const y = road(0) - H, o = v + e * 0.12; k.turned(IRON, 0, o, [[0.4, y - 0.4], [0.4, y + 1.35], [0.2, y + 1.5], [0.11, y + 1.8], [0.08, y + 3.6], [0.05, y + 4.3]], 8);
  s.bar(IRON, [-0.6, y + 3.4, -o], [0.6, y + 3.4, -o], 0.07, -0.07); for (const [x, z] of [[-0.6, 3.45], [0.6, 3.45], [0, 4.3]]) k.turned("lamp #ffe7b8", x, o, [[0.09, y + z], [0.19, y + z + 0.35], [0.04, y + z + 0.55]], 8);
  // Stone piers at both ends, with a wall that goes on beside the road.
  for (const w of [-1, 1]) {
    const box = (a, b, m0, m1) => { const [x0, x1] = w > 0 ? [a, b] : [-b, -a]; return [[x0, min(m0, m1)], [x1, min(m0, m1)], [x1, Math.max(m0, m1)], [x0, Math.max(m0, m1)]]; }, q = road(SPAN + 1) - H;
    d.prism(STONE, CAP, box(SPAN, SPAN + 1.9, v - e * 0.55, v + e * 0.5), -H, q + 1.5); d.prism(CAP, CAP, box(SPAN - 0.12, SPAN + 2.02, v - e * 0.67, v + e * 0.62), q + 1.5, q + 1.75);
    d.prism(STONE, CAP, box(SPAN + 1.9, SPAN + 6, v, v + e * 0.4), -H, q + 0.95);
  }
}
for (const w of [-1, 1]) { const f = w > 0 ? side([SPAN, V[1]], [SPAN, V[0]]) : side([-SPAN, V[0]], [-SPAN, V[1]]); k.pane(STONE, f, 0, f.long, -H, road(SPAN) - H - 0.1, 0); d.roof(M.path, ...[[SPAN, V[0]], [SPAN + 6, V[0]], [SPAN + 6, V[1]], [SPAN, V[1]]].map(([u, v]) => [w * u, v, road(abs(u)) - H - 0.06])); }

const a = (TURN * PI) / 180, spot = (x, y) => [+(HOME[0] + y / 111320).toFixed(6), +(HOME[1] + x / KX).toFixed(6)], on = (u) => [...spot(u * cos(a), u * sin(a)), +road(u).toFixed(2)];
/** The streets on both sides, from OpenStreetMap, in meters east and north of the bridge's middle, with their heights. */
const WEST = [[-75, -65.9, 0.1], [-68.8, -63.4, 0.5]], EAST = [[38.1, 50.4, 0.8], [47.9, 66.3, 0.05]], street = ([x, y, h]) => [...spot(x, y), h];
await d.place(folder, {
  home: HOME, turn: TURN, id: "lendal-bridge", name: "Lendal Bridge", building: "w664287676", road: { height: H, width: 12, ends: [on(-29).slice(0, 2), on(29).slice(0, 2)], along: [...WEST.map(street), ...[-30, -20, -10, 0, 10, 20, 30].map(on), ...EAST.map(street)] },
  notes: "The line and the width are from OpenStreetMap, and the rise of the streets toward the bridge from the Environment Agency's laser scan. The map's river lies at the height of the streets, so the arch is flatter than the real one. The rings, railing, shields, lamps and piers are estimated from openly licensed photos on Geograph.",
});

// People walk on both footways too, which are wider than the map's road. `npm run new` leaves these out, so run this script again after it.
if (!process.env.KEEP) {
  const file = `${folder}/scene.json`, scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(`${folder}/place.json`, "utf8")), kx = 111320 * cos((center[0] * PI) / 180);
  scene.floors = [-4.4, 4].map((v) => [2, ...[-30, -20, -10, 0, 10, 20, 30].flatMap((u) => { const [lat, lon] = spot(u * cos(a) - v * sin(a), u * sin(a) + v * cos(a)); return [Math.round((lon - center[1]) * kx * 2), Math.round((lat - center[0]) * 111320 * 2), +((road(u) - 0.25) * 2).toFixed(1)]; })]);
  writeFileSync(file, JSON.stringify(scene));
}
