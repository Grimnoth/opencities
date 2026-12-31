// The Reno Nevada Temple: light gray granite, a long high middle between two lower sides with piers, a flat-roofed porch at the west and a stepped tower with a slender top.
// Heights and the plan come from the public domain USGS 3DEP laser scan of 2017 and OpenStreetMap. A simple shape on purpose: its main blocks with plain piers, the flat roof of the porch, the low walls of the corner yards, and the tower's steps. Windows, moldings, words and the figure are left out.
//   node site/scripts/art/reno-temple.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";
import { lift } from "./reno.mjs";

const [out] = process.argv.slice(2), { max, min } = Math;
if (!out) throw new Error("Say where to save it.");
const k = kit();
const WALL = "flood #d6d5d2", TRIM = "flood #dfdedb", ROOF = "dull #b9b8b4", LOW = -4;
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A plain flat stone on top of a wall. */
const coping = (ring, top) => k.molding(TRIM, ring, [[0, top - 0.16], [0.1, top - 0.12], [0.1, top + 0.07], [-0.34, top + 0.07], [-0.34, top - 0.5]]);
/** A solid with a wall on each side and a roof inside its parapet. */
function mass([x0, x1, y0, y1], top, { low = LOW, roof = 0.5 } = {}) {
  const ring = box(x0, x1, y0, y1);
  k.skin(WALL, [[ring, low], [ring, top]], { cap: false, base: low > 0 });
  coping(ring, top); k.flat(ROOF, ring, top - roof);
  return ring;
}

const TX = 0, TY = -7.75;

// ---- The high middle ----
mass([-5.3, 5.3, -23, 22.9], 7.15, { roof: 0.55 });

// ---- The lower sides, with their piers and bays ----
const PIERS = [[14.6, 17.6], [7.1, 10.1], [3.1, 6.1], [-4.3, -1.3], [-13.3, -10.3], [-20.8, -17.7]];
for (const s of [-1, 1]) {
  const at = (a, b) => [min(s * a, s * b), max(s * a, s * b)];
  for (const [y0, y1] of [[-4.6, 18.6], [-21.6, -10.4]]) {
    mass([...at(5.2, 11.6), y0, y1], 6.05, { roof: 0.85 });
  }
  for (const [y0, y1] of PIERS) mass([...at(9.9, 12.2), y0, y1], 6.3, { roof: 0.06 });
  // The low roof beside the tower, between two higher walls.
  mass([...at(5.2, 11.1), -10.6, -4.5], 4.8, { roof: 1 });
  for (const y of [-10.2, -5]) mass([...at(5.2, 11.2), y - 0.4, y + 0.4], 5.7, { low: 3, roof: 0.05 });
}

// ---- The tower ----
const block = (hx, hy, low, top) => mass([TX - hx, TX + hx, TY - hy, TY + hy], top, { low, roof: 0.09 });
mass([-5.95, 5.95, TY - 2.35, TY + 2.35], 9.5, { low: 4, roof: 0.3 });
mass([-3.9, 3.9, TY - 4.45, TY + 4.45], 9.4, { low: 6, roof: 0.45 });
block(2.35, 2.3, 9, 10.7); block(1.24, 1.24, 10.5, 13.2);
const sq = (h) => rect(TX, TY, 2 * h, 2 * h), step = (h, a, b) => k.skin(WALL, [[sq(h), a], [sq(h), b]]);
step(0.92, 13.1, 13.85); step(0.78, 13.8, 14.55);
k.skin(WALL, [[sq(0.68), 14.5], [sq(0.56), 17.2]], { cap: false });
k.skin(WALL, [[sq(0.66), 17.15], [sq(0.66), 17.5]], { base: true });
k.skin(WALL, [[sq(0.58), 17.45], [sq(0.56), 18.1]], { cap: false });
k.skin(WALL, [[sq(0.62), 18.05], [sq(0.62), 18.45], [sq(0.02), 19.3]], { base: true });

// ---- The porch at the west: a deep flat roof on two piers, open on three sides ----
{
  const x0 = -18.15, x1 = -11, y0 = -11.8, y1 = -3.7, c = (y0 + y1) / 2;
  const head = mass([x0, x1, y0, y1], 3.62, { low: 2.62, roof: 0.12 }); k.flat("dull #e3e1dc", [...head].reverse(), 2.62);
  for (const [a, b] of [[y0, y0 + 1.15], [y1 - 1.15, y1]]) mass([x0 + 0.05, x0 + 1.35, a + 0.05, b - 0.05], 2.66, { roof: 0 });
  // The entrance block under it.
  mass([-13.6, x1, y0 + 1.3, y1 - 1.3], 2.66, { roof: 0 });
  k.box("glass #6f8f8a", -13.62, c, 0.1, 3.2, 0.03, 2.4);
}

// ---- The low walls that screen a small yard at each corner ----
for (const [x0, x1, y0, y1] of [[-13.1, -5, 18.7, 23.45], [4.9, 12.55, 18.2, 23.75], [5.5, 13.3, -25.55, -21.4], [-12.1, -4.6, -25.95, -21.7]]) {
  const T = 0.36, top = 2.0, w = (a, b, c, d) => { const r = mass([a, b, c, d], top, { roof: 0.02 }); void r; };
  const north = y0 > 0, west = x0 < 0; if (north) w(x0, x1, y1 - T, y1); else w(x0, x1, y0, y0 + T); if (west) w(x0, x0 + T, y0, y1); else w(x1 - T, x1, y0, y1);
}

const up = lift(); for (const list of k.s.sets.values()) for (let i = 1; i < list.length; i += 3) list[i] += up;
k.save(out);
