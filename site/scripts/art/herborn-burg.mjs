// The Protestant church of Burg, a village that belongs to Herborn: a white nave with a round end, and a slim white tower in front of it.
// The outline and heights are from Hesse's survey office (LoD2). The tower's curved eaves, the slate gable, and the windows and doors of the west and south sides are drawn by eye from a photo, which SOURCES.md names. The other sides are estimated.
// Run with: node site/scripts/art/herborn-burg.mjs herborn-burg.glb
import { writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const t = survey(Number(process.argv[3])), { PI, atan2, cos, hypot, sin } = Math;
const WHITE = "paint #efece3", FOOT = "stone #a09c92", ROOF = "slate #5a5046", SLATE = "slate #5b5e64", BROWN = "paint #4a2f28", RED = "stone #b98a78", HOLE = "paint #2c2624", LEAD = "metal #6d757c";
// [along the nave from west to east, toward the south, up]. 0 is the middle of the tower's west wall, and up is from 230 m above sea.
const L = hypot(0.9237, 0.383), u = [0.9237 / L, 0.383 / L], LOW = -6;
const spot = (a, b) => [-9.3 + u[0] * a + u[1] * b, -4.1 + u[1] * a - u[0] * b], p3 = ([a, b, z]) => [...spot(a, b), z];
const roof = (m, ...faces) => t.roofs({ roofs: faces.map((f) => f.map(p3)) }, m);
const wall = (a, b, top, bands, windows = [], low = LOW) => { const w = t.wall(spot(...a), spot(...b)); t.facade(w.at, [[0, low], [w.long, low], ...(typeof top === "number" ? [[w.long, top], [0, top]] : top)], bands, windows); return w; };
const plain = [[-99, WHITE]], base = [[-99, FOOT], [1, WHITE]], small = { frame: "paint #e6e2d8", bars: [2, 4], deep: 0.2 }, louvre = { glass: HOLE, frame: "paint #5a4a42", bars: [1, 11], deep: 0.2 };

// The nave: its walls, a gable of slate at the west end, and the roof.
wall([3.5, 4.1], [19, 4.1], 6.85, plain, [[5.5, 0.6, 4.1, 5.35, small], [9.5, 0.75, 1.5, 2.95, small], [9.5, 0.6, 4.1, 5.35, small], [13, 0.75, 1.5, 2.95, small], [13, 0.6, 4.1, 5.35, small], [5.4, 0.85, 0.35, 2.3, { arch: true, trim: RED, wide: 0.2, glass: "paint #6d5a50", frame: "paint #8b7a6e", bars: [2, 2] }]]);
wall([19, -4.1], [3.5, -4.1], 6.85, plain, [3, 6.5, 10].flatMap((x) => [[x, 0.75, 1.5, 2.95, small], [x, 0.6, 4.1, 5.35, small]]));
wall([19, 4.1], [19, -4.1], [[8.2, 6.8], [4.1, 9.3], [0, 6.8]], plain); wall([3.5, -4.1], [3.5, 4.1], [[8.2, 6.8], [4.1, 9.3], [0, 6.8]], [...plain, [6.3, SLATE]]);
roof(ROOF, [[3.2, 4.55, 6.55], [19.3, 4.55, 6.55], [19.3, 0, 9.32], [3.2, 0, 9.32]], [[3.2, -4.55, 6.55], [19.3, -4.55, 6.55], [19.3, 0, 9.32], [3.2, 0, 9.32]]);
for (const [a, b] of [[[3.2, 4.55], [19.3, 4.55]], [[19.3, -4.55], [3.2, -4.55]]]) { const w = t.wall(spot(...a), spot(...b)); t.block(BROWN, w.at, 0, w.long, 6.42, 6.68, -0.45, 0.02); }
for (const [a, b, k] of [[3.2, -4.55, 1], [19.3, 4.55, -1]]) { const f = t.wall(spot(a, b), spot(a, b + k)); for (const [x0, y0, x1, y1] of [[0, 6.55, 4.55, 9.32], [4.55, 9.32, 9.1, 6.55]]) t.quad(BROWN, f.at(x0, y0 - 0.15), f.at(x1, y1 - 0.15), f.at(x1, y1 + 0.12), f.at(x0, y0 + 0.12)); }
// The round east end under its own lower roof.
{
  const n = 12, r = 3.7, at = (q, i) => { const g = (i / n) * PI - PI / 2; return [19 + q * cos(g), q * sin(g)]; };
  for (let i = 0; i < n; i++) { const [a, b] = [at(r, i + 1), at(r, i)]; wall(a, b, 3.75, plain); roof(ROOF, [[...at(r + 0.35, i), 3.45], [...at(r + 0.35, i + 1), 3.45], [19, 0, 7.9]]); }
  for (const g of [-48, 0, 48]) t.port(spot(19, 0), r * 0.995, (atan2(u[1], u[0]) * 180) / PI + g, 0.75, 1.3, 2.8, { ...small, deep: 0.1, trim: WHITE });
}
// The tower: its upper story steps back a little behind a ledge.
{
  const corner = (a0, a1, h) => [[a0, -h], [a0, h], [a1, h], [a1, -h]], low = corner(0, 3.5, 1.78), high = corner(0.07, 3.43, 1.71);
  const door = [1.78, 1.1, 1, 3.3, { arch: true, glass: "paint #a9b0b2", frame: "paint #d9d9d5", bars: [2, 3], deep: 0.7 }], hole = [1.78, 0.68, 5.4, 6.7, { glass: "paint #8d8a83", frame: WHITE, bars: [1, 1], deep: 0.45 }];
  const lower = [[door, hole], [[2, 0.32, 6.1, 6.5, { glass: HOLE, frame: WHITE, bars: [1, 1] }]], [], []];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, w = wall(low[i], low[j], 10.6, base, lower[i]), top = 15;
    t.quad(FOOT, w.at(0, 10.6), w.at(w.long, 10.6), [...spot(...high[j]), 10.68], [...spot(...high[i]), 10.68]); t.block(FOOT, w.at, -0.04, w.long + 0.04, LOW, 1, 0, 0.05);
    // The wall ends in a soft arch, and the brown eaves follow it.
    const v = t.wall(spot(...high[i]), spot(...high[j])), n = 8, xs = Array.from({ length: n + 1 }, (_, k) => k / n), rise = (k) => top + 0.55 * sin(k * PI) ** 2;
    t.facade(v.at, [[0, 10.6], [v.long, 10.6], ...xs.slice().reverse().map((k) => [k * v.long, rise(k)])], [[-99, WHITE]], [[v.long / 2, 0.98, 11.5, 13.9, louvre]]);
    const inner = (k, z) => v.at(k * v.long, rise(k) + z, 0), mid = (k, z) => v.at(k * (v.long + 0.4) - 0.2, rise(k) + z, 0.2), out = (k, z) => v.at(k * (v.long + 1) - 0.5, rise(k) + z, 0.5), tip = [...spot(1.75, 0), 16.75];
    for (let k = 0; k < n; k++) {
      const [a, b] = [xs[k], xs[k + 1]];
      t.quad(BROWN, inner(a, -0.15), inner(b, -0.15), mid(b, 0), mid(a, 0)); t.quad(BROWN, mid(a, 0), mid(b, 0), out(b, 0.12), out(a, 0.12)); t.quad(BROWN, out(a, 0.12), out(b, 0.12), out(b, 0.3), out(a, 0.3)); t.tri(SLATE, out(a, 0.3), out(b, 0.3), tip);
    }
  }
  t.turned(LEAD, spot(1.75, 0), [[0.14, 16.5], [0.06, 17.4], [0.2, 17.5], [0.29, 17.7], [0.2, 17.92], [0.03, 18], [0.03, 19.1], [0.1, 19.15], [0.001, 19.25]], 10);
  const vane = t.wall(spot(1.75, 0), spot(2.2, 0.4)); for (const q of [vane, { at: (x, y, o) => vane.at(-x, y, o) }]) t.flat("metal #3c3d40", (x, y) => q.at(x, y, 0), [[-0.35, 18.35], [0.3, 18.55], [-0.3, 18.75]]);
}
writeFileSync(process.argv[2] ?? "herborn-burg.glb", glb(t.s));
