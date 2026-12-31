// Draws Sutro Tower in San Francisco: three leaning legs, three girders, two rings of trusses, the cables between them and the three masts.
//   node site/scripts/art/sutro-tower.mjs places/us/san-francisco     puts it on the map
//   node site/scripts/art/sutro-tower.mjs --save out.glb              only saves the drawing
// The legs, the height of every level, the trusses that reach past the legs and the masts: the 2023 laser scan of the US Geological Survey (CA_SanFrancisco_1_B23).
// The bands of paint, the lacing and the antennas: openly licensed photos on Wikimedia Commons, named in places/us/san-francisco/SOURCES.md.
// A plan counts meters from the tower's middle, u to the east and v to the north. Heights are meters above the sea, as in the scan.
import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { landmark } from "./london-kit.mjs";
import { sanFrancisco } from "./san-francisco.mjs";

const { PI, ceil, cos, hypot, max, round, sin } = Math;
const AT = [37.755236, -122.452825], FOOT = 253, RED = "paint #a8442f", WHITE = "paint #e3e2dc", IRON = "metal #8c8f90", DARK = "metal #5a4a45", BEACON = "neon #ff3b24";
/** How far each leg stands from the middle at a height. */
const LEAN = [[FOOT, 26.5], [311, 21.5], [370, 16], [423, 10.8], [453, 13.7], [486, 17.7]];
const reach = (z) => { const i = max(1, LEAN.findIndex((q) => q[0] >= z - 1e-6)), [a, b] = [LEAN[i - 1], LEAN[i]]; return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]); };
const LEGS = [PI, PI / 3, -PI / 3], leg = (i, z, r = reach(z)) => [r * cos(LEGS[i % 3]), r * sin(LEGS[i % 3]), z];
/** The bands of paint, from the ground up. */
const BANDS = [[FOOT, WHITE], [301, RED], [330, WHITE], [362, RED], [391, WHITE], [418, RED], [443, WHITE], [461, RED], [486, RED]];
const between = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t), apart = (a, b) => hypot(...a.map((x, k) => b[k] - x));

function tower(d) {
  const { k } = d, { s } = k, up = ([u, v, z]) => [u, z, -v], bar = (m, a, b, w) => d.bar(m, a, b, w, w);
  // ---------- The legs: hollow triangles of steel, with a point on the outside ----------
  const R = 1.95, corner = (i, z, n) => { const [u, v] = leg(i, z), a = LEGS[i] + (n * 2 * PI) / 3; return [u + R * cos(a), v + R * sin(a), z]; };
  for (let i = 0; i < 3; i++) {
    const cuts = [...new Set([...BANDS, ...LEAN].map((q) => q[0]))].sort((a, b) => a - b);
    for (let j = 0; j + 1 < cuts.length; j++) { const [z0, z1] = [cuts[j], cuts[j + 1]], m = BANDS.findLast((q) => q[0] <= z0)[1]; for (let n = 0; n < 3; n++) s.quad(m, ...[corner(i, z0, n), corner(i, z0, n + 1), corner(i, z1, n + 1), corner(i, z1, n)].map(up)); }
    s.tri?.(RED, ...[0, 1, 2].map((n) => up(corner(i, 486, n)))); k.turned("concrete #a9a69e", leg(i, FOOT)[0], leg(i, FOOT)[1], [[3.4, FOOT - 3], [3.4, 257.4], [0.02, 257.45]], 12);
    // The tracks of the elevator and the ladder run up the inside.
    if (!d.simple) for (let j = 0; j + 1 < LEAN.length; j++) for (const w of [-0.5, 0.5]) { const at = (z) => { const [u, v] = leg(i, z, reach(z) - R / 2 - 0.12), a = LEGS[i] + PI / 2; return [u + w * cos(a), v + w * sin(a), z]; }; bar(DARK, at(max(258, LEAN[j][0])), at(LEAN[j + 1][0]), 0.14); }
  }

  // ---------- Three levels of girders ----------
  for (const [z0, z1] of [[307.3, 312.1], [366.8, 371.8], [420, 424.8]]) for (let i = 0; i < 3; i++) {
    const z = (z0 + z1) / 2, a = leg(i, z), b = leg(i + 1, z); d.bar(RED, a, b, 2.3, z1 - z0); if (d.simple) continue;
    const L = apart(a, b), side = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L, 0], out = side.map((x) => x * 1.17), rail = side.map((x) => x * 1.05);
    for (const y of [z0 + 0.12, z1 - 0.12]) bar(DARK, a.map((x, n) => (n < 2 ? x + out[n] : y)), b.map((x, n) => (n < 2 ? x + out[n] : y)), 0.16);
    for (const w of [-1, 1]) { const at = (t, y) => between(a, b, t).map((x, n) => (n < 2 ? x + rail[n] * w : y)); bar(IRON, at(0.03, z1 + 1.05), at(0.97, z1 + 1.05), 0.06); const n = ceil(L / 3); for (let j = 1; j < n; j++) bar(IRON, at(j / n, z1), at(j / n, z1 + 1.05), 0.05); }
    // Plates in the corners, where a girder meets a leg.
    for (const [p, q] of [[a, b], [b, a]]) for (const [y, w] of [[z1, 1], [z0, -1]]) { const t = 1.6 / L, f = 5 / L; for (const e of [0.1, -0.1]) { const o = side.map((x) => x * e), three = [[t, y], [f, y], [t, y + w * 3]].map(([g, h]) => up(between(p, q, g).map((x, n) => (n < 2 ? x + o[n] : h)))); s.quad(RED, three[0], three[1], three[2], three[2]); s.quad(RED, three[0], three[2], three[1], three[1]); } }
  }

  // ---------- Two rings of trusses. The upper ones reach past the legs ----------
  const truss = (m, a, b, z0, z1, w, step) => {
    const L = apart(a, b), n = round(L / step), q = [(b[1] - a[1]) / L * w / 2, -(b[0] - a[0]) / L * w / 2], at = (t, e, z) => { const p = between(a, b, t); return [p[0] + q[0] * e, p[1] + q[1] * e, z]; };
    for (const e of [-1, 1]) for (const z of [z0, z1]) bar(m, at(0, e, z), at(1, e, z), 0.42);
    for (let i = 0; i <= n; i++) { const t = i / n, r = (i + 1) / n; for (const e of [-1, 1]) bar(m, at(t, e, z0), at(t, e, z1), 0.2); for (const z of [z0, z1]) bar(m, at(t, -1, z), at(t, 1, z), 0.2); if (i === n) break; for (const e of [-1, 1]) bar(m, at(t, e, i % 2 ? z1 : z0), at(r, e, i % 2 ? z0 : z1), 0.24); if (!d.simple) for (const z of [z0, z1]) bar(m, at(t, i % 2 ? 1 : -1, z), at(r, i % 2 ? -1 : 1, z), 0.16); }
  };
  const ends = [];
  for (let i = 0; i < 3; i++) {
    truss(WHITE, leg(i, 453), leg(i + 1, 453), 451, 455.3, 2.4, d.simple ? 5 : 2.5);
    const a = leg(i, 485), b = leg(i + 1, 485), L = apart(a, b), over = [-9 / L, 1 + 9 / L].map((t) => between(a, b, t)); truss(RED, ...over, 482.8, 487.2, 2.8, d.simple ? 6 : 3); ends.push(...over);
  }

  // ---------- Cables that cross between the levels ----------
  for (const [z0, z1] of [[259, 307.5], [312.3, 367], [372, 420.2], [425, 451], [455.5, 483]]) for (let i = 0; i < 3; i++) for (const [p, q] of [[i, i + 1], [i + 1, i]]) for (const e of d.simple ? [0] : [-0.45, 0.45]) { const a = leg(p, z0), b = leg(q, z1), L = hypot(b[0] - a[0], b[1] - a[1]), o = [((b[1] - a[1]) / L) * e, (-(b[0] - a[0]) / L) * e, 0]; bar(IRON, between(a, b, 0.03).map((x, n) => x + o[n]), between(a, b, 0.97).map((x, n) => x + o[n]), d.simple ? 0.22 : 0.11); }

  // ---------- The masts: a lattice below, then a pole ----------
  const lattice = (m, u, v, z0, z1, r, step) => { const at = (n, z) => [u + r * cos((n * 2 * PI) / 3), v + r * sin((n * 2 * PI) / 3), z]; if (d.simple) return k.turned(m, u, v, [[r * 0.8, z0], [r * 0.8, z1]], 5); const c = round((z1 - z0) / step); for (let n = 0; n < 3; n++) { bar(m, at(n, z0), at(n, z1), 0.17); for (let j = 0; j < c; j++) { const y = z0 + ((z1 - z0) * j) / c, w = z0 + ((z1 - z0) * (j + 1)) / c; bar(m, at(n, y), at(n + 1, w), 0.09); bar(m, at(n, w), at(n + 1, w), 0.09); } } };
  const [NORTH, SOUTH, WEST] = [[[487, 514, "lattice", 0.75, WHITE], [514, 528, "pole", 0.42, WHITE], [528, 537, "pole", 0.34, RED], [537, 545, "pole", 0.24, WHITE], [545, 552.8, "pole", 0.1, WHITE]], [[487, 506, "lattice", 0.75, WHITE], [506, 526, "lattice", 0.75, RED], [526, 540, "pole", 0.62, RED], [540, 552.8, "pole", 0.14, WHITE]], [[487, 512, "lattice", 0.75, WHITE], [512, 538, "lattice", 0.75, RED], [538, 552.5, "pole", 0.62, RED]]];
  [WEST, NORTH, SOUTH].forEach((parts, i) => {
    const [u, v] = leg(i, 486), tip = parts.at(-1)[1]; for (const [z0, z1, kind, r, m] of parts) if (kind === "pole") k.turned(m, u, v, [[r, z0], [r, z1 - 0.1], [0.02, z1]], d.simple ? 6 : 10); else lattice(m, u, v, z0, z1, r, 1.8);
    if (!d.simple) { d.ball(u, v, tip + 0.25, 0.3, BEACON, 6); for (const e of ends) for (const t of [0.45, 0.85]) bar(IRON, [e[0], e[1], 487.2], [u, v, 487 + (tip - 487) * t], 0.045); }
    if (!d.simple) for (const z of [312, 424, 487]) { const [x, y] = leg(i, z, reach(z) + 2.2); d.ball(x, y, z + 0.6, 0.32, BEACON, 6); }
  });

  // ---------- Antennas: a tall one in the middle, drums and dishes on the levels ----------
  lattice(RED, -0.6, 0, 372, 417, 0.6, 1.8); bar(RED, [-0.6, 0, 371.4], leg(1, 371.4), 0.5); bar(RED, [-0.6, 0, 371.4], leg(2, 371.4), 0.5);
  if (!d.simple) {
    const drum = (i, z, turn, r, m = WHITE) => { const [u, v] = leg(i, z, reach(z) + 0.4), a = LEGS[i] + turn, x = u + 2.4 * cos(a), y = v + 2.4 * sin(a); bar(IRON, [u, v, z], [x, y, z], 0.14); k.turned(m, x, y, [[0.02, z - r * 0.7], [r, z - r * 0.7], [r, z + r * 0.7], [0.02, z + r * 0.7]], 12); };
    for (const z of [303, 299, 316.5]) drum(0, z, 0.9, 1); for (const z of [444, 448, 457, 461]) drum(2, z, -0.7, 0.85); for (const z of [303.5, 440]) drum(1, z, 0.8, 0.9);
    for (const [i, t, r] of [[0, 0.3, 0.9], [0, 0.6, 1.2], [1, 0.25, 1.1], [1, 0.42, 0.8], [1, 0.7, 1.2], [2, 0.5, 1]]) { const [u, v] = between(leg(i, 312), leg(i + 1, 312), t); bar(IRON, [u, v, 312], [u, v, 313.6], 0.2); d.ball(u, v, 313.8, r, i % 2 ? "paint #7d5a4e" : WHITE, 9); }
    for (const [i, t, h] of [[0, 0.45, 9], [1, 0.55, 12], [2, 0.3, 7]]) { const [u, v] = between(leg(i, 312), leg(i + 1, 312), t); k.turned(i === 1 ? RED : WHITE, u, v, [[0.14, 312], [0.14, 312 + h], [0.02, 312.1 + h]], 6); }
  }
}

const NOTES = "The legs, the levels, the trusses and the masts are measured from the 2023 USGS laser scan. The bands of paint and the lacing follow openly licensed photos of 2006 and later, listed in SOURCES.md. The masts are simplified, and most of the antennas are estimated.";
const simple = (await import("./victorian-kit.mjs")).simplest, options = sanFrancisco({ id: "sutro-tower", name: "Sutro Tower", at: AT, turn: 0, building: "r3829019", open: true, script: "sutro-tower.mjs", notes: NOTES });
await landmark(tower, { ...options, plain: simple(tower, options) });

// The tower was a frame of plain beams before.
if (process.argv[2] && process.argv[2] !== "--save") {
  const places = new URL("../../../places/us/san-francisco/", import.meta.url), file = new URL("scene.json", places), scene = JSON.parse(readFileSync(file)), { center } = JSON.parse(readFileSync(new URL("place.json", places))), [x, y] = project(center).to({ lat: AT[0], lon: AT[1] });
  const beams = (scene.beams ?? []).filter((b) => hypot(b[2] - x, b[3] - y) > 100); if (beams.length) scene.beams = beams; else delete scene.beams; writeFileSync(file, JSON.stringify(scene));
}
