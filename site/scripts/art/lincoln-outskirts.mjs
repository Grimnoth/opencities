// Two landmarks away from Lincoln's old center: Ellis' Mill on the edge of the hill, and the memorial spire of the International Bomber Command Centre south of the city.
// Usage, from the main folder: node site/scripts/art/lincoln-outskirts.mjs places/gb/lincoln [mill|spire]
import { BLACK, GLASS, WHITE, put, stonework } from "./lincoln-kit.mjs";

const [where = "lincoln-outskirts.glb", only] = process.argv.slice(2), { PI, cos, hypot, sin } = Math, mix = (a, b, t) => a + (b - a) * t;
const draw = async (name, turn, options, shape) => { if (only && only !== name) return; const k = stonework(); shape(k); k.turn(turn); console.log(name, k.count()); await put(k.save(), where.endsWith(".glb") ? where.replace(/(\.glb)$/, `-${name}$1`) : where, options); };
/** A square bar between two [east, north, up] points. */
const bar = (s, m, a, b, w = 0.1, h = w) => {
  const d = b.map((v, i) => v - a[i]), l = hypot(...d), e = d.map((v) => v / l), up = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], unit = (p) => p.map((v) => v / hypot(...p)), x = unit(cross(up, e)), y = cross(e, x);
  const at = (p, i, j) => { const q = p.map((v, n) => v + (x[n] * i * w) / 2 + (y[n] * j * h) / 2); return [q[0], q[2], -q[1]]; }, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  C.forEach((c, i) => { const n = C[(i + 1) % 4]; s.quad(m, at(a, ...c), at(a, ...n), at(b, ...n), at(b, ...c)); }); s.quad(m, ...C.map((c) => at(b, ...c))); s.quad(m, ...[...C].reverse().map((c) => at(a, ...c)));
};
/** A thin board seen from both sides. */
const board = (s, m, p) => { const q = p.map(([a, b, c]) => [a, c, -b]); s.quad(m, ...q); s.quad(m, ...[...q].reverse()); };

// Ellis' Mill: a tarred brick tower with a white cap, four sails and a fantail. Drawn with the sails toward x, then turned the way they face in the laser scan.
await draw("mill", 157, {
  building: "w516609983", id: "lincoln-ellis-mill", name: "Ellis' Mill", at: [53.238176, -0.54668],
  notes: "Drawn in site/scripts/art/lincoln-outskirts.mjs. The spot, the heights and the way the sails face are measured from the Environment Agency's laser scan. Windows, sails, fantail and colors follow openly licensed photos, so their sizes are estimates. The sails do not turn.",
}, (k) => {
  const { s } = k, TAR = "brick #2c2a2a", CAP = "paint #dfe0dc", wide = (y) => mix(3.4, 2.3, y / 9.2);
  k.turned(TAR, 0, 0, [[3.75, -2], [3.75, 0.1], ...Array.from({ length: 6 }, (_, i) => [wide(i * 1.84 + 0.12), i * 1.84 + 0.12])], 32); k.turned(TAR, 0, 0, [[2.3, 9.2], [2.48, 9.3], [2.48, 9.6]], 32);
  const side = (turn, y) => { const r = wide(y); return { at: (u, h, d) => { const q = r + d - (h - y) * 0.12; return [q * cos(turn) - u * sin(turn), h, -(q * sin(turn) + u * cos(turn))]; } }; };
  for (const [turn, list] of [[1, [1.5, 4.6, 7.3]], [-1.9, [1.5, 4.6, 7.3]], [2.7, [4.6, 7.3]]]) for (const y of list) {
    const f = side(turn, y + 0.55); k.block(WHITE, f, -0.42, 0.42, y - 0.06, y + 1.16, -0.35, 0.04); k.pane(GLASS, f, -0.34, 0.34, y, y + 1.1, 0.06);
    for (const u of [-0.11, 0.11]) k.pane(WHITE, f, u - 0.02, u + 0.02, y, y + 1.1, 0.08); for (const h of [0.35, 0.73]) k.pane(WHITE, f, -0.34, 0.34, y + h, y + h + 0.04, 0.08);
  }
  for (const turn of [0.1, PI]) { const f = side(turn, 1); k.block(TAR, f, -0.7, 0.7, -1, 2.3, -0.4, 0.05); k.pane("paint #d8d8d2", f, -0.5, 0.5, 0, 2.05, 0.08); }
  // The cap, shaped like an onion, with a black ball on top
  k.turned(CAP, 0, 0, [[2.5, 9.6], [2.62, 9.65], [2.62, 10.2], [2.5, 10.8], [2.15, 11.5], [1.55, 12.1], [0.85, 12.5], [0.3, 12.75], [0.13, 13.1], [0.06, 13.5]], 28); k.turned(BLACK, 0, 0, [[0.02, 13.45], [0.2, 13.6], [0.2, 13.75], [0.02, 13.95]], 10);
  // Four sails with bare bars, on a shaft that tips up a little
  const hub = [3.35, 0, 10.35], sail = "paint #e4e4de"; bar(s, BLACK, [1.8, 0, 10.2], [3.6, 0, 10.38], 0.4);
  for (let q = 0; q < 4; q++) {
    const a = 1.12 + (q * PI) / 2, R = 7.4, at = (r, o, d = 0) => { const h = r * sin(a) + o * cos(a); return [hub[0] + d - h * 0.1, r * cos(a) - o * sin(a), hub[2] + h]; };
    bar(s, sail, at(0, 0), at(R, 0), 0.2); bar(s, sail, at(1.3, 1.25, 0.05), at(R, 1.25, 0.05), 0.07); bar(s, sail, at(1.3, -0.35, 0.05), at(R, -0.35, 0.05), 0.05);
    for (let i = 0; i <= 20; i++) { const r = mix(1.3, R, i / 20); bar(s, sail, at(r, -0.35, 0.05), at(r, 1.25, 0.05), 0.05); }
  }
  // The fantail that turns the cap into the wind
  const c = [-4.6, 0, 12.9];
  for (const v of [-1, 1]) { bar(s, sail, [-1.9, v * 0.9, 10], [-4.3, v * 0.9, 10.3], 0.14); bar(s, sail, [-4.2, v * 0.9, 10.3], [-4.5, v * 0.3, 12.9], 0.1); bar(s, sail, [-1.8, v * 0.8, 11.4], [-4.5, v * 0.3, 12.9], 0.1); }
  bar(s, sail, [-4.3, -0.9, 10.3], [-4.3, 0.9, 10.3], 0.1); bar(s, BLACK, [-4.4, 0, 12.9], [-4.85, 0, 12.9], 0.25);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, at = (r, o, d) => [c[0] + d, r * cos(a) - o * sin(a), c[2] + r * sin(a) + o * cos(a)]; board(s, sail, [at(0.18, -0.08, 0), at(1.35, -0.4, -0.12), at(1.35, 0.4, 0.12), at(0.18, 0.08, 0)]); }
});

// The memorial spire: two tall wedges of rusting steel with a gap that points at the cathedral, inside rings of low steel walls. It is newer than the laser scan and kept simple.
await draw("spire", 8.6, {
  building: "n4611884919", id: "lincoln-ibcc-spire", name: "IBCC Memorial Spire", at: [53.213925, -0.530968], source: "https://www.openstreetmap.org/copyright",
  notes: "Drawn in site/scripts/art/lincoln-outskirts.mjs as a simple shape. The height, the width at the foot and the direction are from the memorial's own page, https://internationalbcc.co.uk/about-ibcc/the-spire/, and the paved circle is from OpenStreetMap. The thickness of the wedges and the places of the low walls are estimated from open photos.",
}, (k) => {
  const { s } = k, STEEL = ["metal #7d4a30", "metal #8a5235"], TOP = 31.09, q = (m, ...p) => s.quad(m, ...p.map(([x, y, h]) => [x, h, -y]));
  // Each wedge is thick along the gap and thin outside, like a slice of a wing
  for (const e of [-1, 1]) {
    const plan = (h, t) => { const w = mix(2.5, 0.42, t), d = mix(1.5, 0.3, t), g = mix(0.45, 0.06, t); const p = [[g, -w], [g + d, -w * 0.35], [g + d * 0.8, w * 0.3], [g, w]].map(([x, y]) => [x * e, y * e, h]); return p; };
    const n = 4; for (let i = 0; i < n; i++) { const h = (j) => mix(-2, TOP, j / n), a = plan(h(i), i / n), b = plan(h(i + 1), (i + 1) / n); for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; q(STEEL[j % 2], a[j], a[m], b[m], b[j]); } }
    q(STEEL[0], ...plan(TOP, 1));
  }
  const wall = (r, a0, a1, high) => { const n = Math.max(2, Math.round(((a1 - a0) * r) / 2.4)); for (let i = 0; i < n; i++) { const p = (j, w) => { const a = mix(a0, a1, j / n); return [(r + w) * cos(a), (r + w) * sin(a)]; }, a = p(i, -0.12), b = p(i, 0.12), c = p(i + 0.985, 0.12), d = p(i + 0.985, -0.12), m = STEEL[i % 2], up = (v, h) => [...v, h];
    for (const [u, v] of [[b, c], [d, a], [a, b], [c, d]]) q(m, up(u, -1), up(v, -1), up(v, high), up(u, high)); q(m, up(a, high), up(b, high), up(c, high), up(d, high)); } };
  for (const [r, n, off] of [[10, 5, 0.3], [15.5, 7, 0], [21.5, 9, 0.2]]) for (let i = 0; i < n; i++) { const a = off + (i / n) * 2 * PI, gap = 1.5 / r; wall(r, a + gap, a + (2 * PI) / n - gap, 2.5); }
});
