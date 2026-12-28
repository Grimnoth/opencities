// The Spokane Washington Temple: light gray granite, a long high middle between two lower sides, a lower entrance at the west and a stepped tower with a slender top.
// Heights and the plan come from the public 2022 laser scan. A simple shape on purpose: only the main stepped forms. Windows, porches, ornament and statues are left out.
//   node site/scripts/art/spokane-temple.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin } = Math;
if (!out) throw new Error("Say where to save it.");
const k = kit();
const WALL = "ashlar #dbd8d2", TRIM = "ashlar #e6e3dd", ROOF = "paint #b9b8b4", LOW = -4;
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], SIDES = ["s", "e", "n", "w"];

/** A flat coping that sticks out, at the top of a mass. */
const coping = (ring, top) => k.molding(TRIM, ring, [[0, top - 0.3], [0.08, top - 0.25], [0.08, top - 0.04], [0.14, top], [0.14, top + 0.1], [-0.35, top + 0.1], [-0.35, top - 0.45]]);
/** A solid with a wall on each side and a roof inside its parapet. `on` gives what is on a wall. */
function mass([x0, x1, y0, y1], top, { low = LOW, on = {}, roof = 0.45 } = {}) {
  const ring = box(x0, x1, y0, y1);
  SIDES.forEach((n, i) => { const w = k.wall(WALL, ring[i], ring[(i + 1) % 4], low, top); on[n]?.(w); w.done(); });
  coping(ring, top); k.flat(ROOF, ring, top - roof);
  if (low < 0) k.molding(TRIM, ring, [[0, -0.3], [0.1, -0.25], [0.1, 0.5], [0, 0.58]]);
  return ring;
}


const CX = 1.5, TY = -18.5;

// ---- The high middle ----
mass([CX - 5.5, CX + 5.5, -34.5, 11.5], 7.2);
// The two piers that frame each end stand forward and a little higher.
for (const [y0, y1] of [[10.9, 11.95], [-34.95, -33.9]]) for (const s of [-1, 1]) { mass([CX + s * 4.25 - 1.3, CX + s * 4.25 + 1.3, y0, y1], 7.55, { roof: 0.05 }); }

// ---- The lower sides ----
const AISLE = 6.3, W = CX - 12.5, E = CX + 12.5;
for (const [x0, x1, side] of [[W, CX - 5.4, "w"], [CX + 5.4, E, "e"]]) {
  mass([x0, x1, -14, 7.5], AISLE);
  mass([x0, x1, -34, -23], AISLE);
}

// ---- The crossing under the tower ----
mass([W + 1.4, E - 1.4, -23.1, -13.9], 4.9);

// ---- The entrance mass at the west ----
mass([-16, W + 1.5, -23, -13.9], 4.4);

// ---- The two small wings at the south, and the low walls around the building ----
for (const s of [-1, 1]) { mass([CX + s * 7.3 - 3, CX + s * 7.3 + 3, -41, -34.4], 3.9); }
for (const s of [-1, 1]) {
  const x = CX + s * 13.6;
  for (const [y0, y1] of [[-13.9, 7.4], [-34, -23.1]]) mass([x - 1.1, x + 0.9, y0, y1], 1.05, { roof: 0.3 });
  mass([CX + s * 11.6 - 1.2, CX + s * 11.6 + 1.2, 7.4, 13.6], 2.0, { roof: 0.05 });
  mass([CX + s * 8 - 2.6, CX + s * 8 + 2.6, 11.4, 13.4], 2.0, { roof: 0.35 });
}

// ---- The tower ----
const step = (hx, hy, low, top) => mass([CX - hx, CX + hx, TY - hy, TY + hy], top, { low, roof: 0.08 });
mass([CX - 5.5, CX + 5.5, TY - 5, TY + 5], 8.6, { low: 3 });
step(4, 4, 8.4, 9.2); step(2.6, 3, 9, 10.7); step(1.55, 1.55, 10.5, 11.4); step(1.3, 1.3, 11.2, 13.2);
const sq = (h) => rect(CX, TY, 2 * h, 2 * h);
k.skin(TRIM, [[sq(0.95), 13.1], [sq(0.95), 13.7], [sq(0.8), 13.9]]);
k.skin(WALL, [[sq(0.78), 13.85], [sq(0.64), 17.6]], { cap: false });
k.skin(TRIM, [[sq(0.66), 17.55], [sq(0.78), 17.7], [sq(0.78), 17.9], [sq(0.62), 17.98]]);
k.skin(WALL, [[sq(0.6), 17.95], [sq(0.52), 18.8]], { cap: false });
k.skin(TRIM, [[sq(0.54), 18.75], [sq(0.62), 18.86], [sq(0.62), 19.0], [sq(0.14), 19.4]]);

k.save(out);
