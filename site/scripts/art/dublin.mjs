// Draws Dublin's landmarks: Trinity's Old Library and Campanile, the Custom House, St Patrick's Cathedral, the Ha'penny Bridge, the Guinness Storehouse and the Spire.
//   node site/scripts/art/dublin.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as library, it does only that one.
// Heights, roofs and widths are measured from the 2015 laser scan of the city (Laefer et al., New York University, CC BY 4.0). dublin.json holds the outlines, from OpenStreetMap (ODbL). Windows, ornaments and colors are estimated from openly licensed photos.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";
import { along, round } from "./tools.mjs";

const folder = process.argv[2]; if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const only = process.argv[3], G = JSON.parse(fs.readFileSync(new URL("dublin.json", import.meta.url))), { PI, cos, sin, hypot, abs, sign, round: near } = Math, K = 111320;
/** Meters east and north of a spot. */
const from = ([la, lo]) => ([a, b]) => [(b - lo) * K * cos((la * PI) / 180), (a - la) * K];
const middle = (r) => { const [a, b] = [0, 1].map((k) => { const v = r.map((p) => p[k]); return (Math.min(...v) + Math.max(...v)) / 2; }); return [a, b]; };
/** The direction of an outline's longest wall, from -90 to 90 degrees counterclockwise from east. */
const angle = (r) => { let far = 0, turn = 0; r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l > far) [far, turn] = [l, Math.atan((b[1] - a[1]) / (b[0] - a[0]))]; }); return (turn * 180) / PI; };
/** An outline in its own straight axes, counterclockwise, without the corners that lie on a straight wall. */
function straight(ring, at, turn = 0) {
  const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), p = ring.map(from(at)).map(([x, y]) => [x * c + y * s, y * c - x * s]);
  const flat = p.filter((q, i) => { const a = p.at(i - 1), b = p[(i + 1) % p.length]; return abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 0.15 * hypot(b[0] - a[0], b[1] - a[1]); });
  return flat.reduce((t, a, i) => { const b = flat[(i + 1) % flat.length]; return t + a[0] * b[1] - a[1] * b[0]; }, 0) > 0 ? flat : flat.reverse();
}
/** The middle of the Spire in the scan. */
const SPIRE = [53.349807, -6.260256];
const SCAN = "https://doi.org/10.17609/N8MQ0N";
async function save(k, id, name, building, at, notes, road, from = { credit: "Laefer et al., New York University", source: SCAN, license: "CC-BY-4.0" }) {
  notes = `Drawn in code by site/scripts/art/dublin.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`;
  fs.writeFileSync(file, k.save());
  if (!process.env.DRAW_ONLY) await addLandmark(new URL("../../../places/ie/dublin", import.meta.url).pathname, file, { id, name, building, at, road, by: "armandParser", ...from, notes }, console.log);
}
const GLASS = "glass #39424a", SASH = "paint #dcdad2";
/** A sash window: dark glass with thin white bars. */
const sash = (k, f, across, down, bar = 0.05) => (h, d) => {
  k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, d);
  const w = h.u1 - h.u0, t = h.y1 - h.y0, line = (a, b, c, e) => k.pane(SASH, f, a, b, c, e, d + 0.03);
  line(h.u0, h.u0 + 0.08, h.y0, h.y1); line(h.u1 - 0.08, h.u1, h.y0, h.y1); line(h.u0, h.u1, h.y0, h.y0 + 0.1); line(h.u0, h.u1, h.y1 - 0.08, h.y1);
  for (let i = 1; i < across; i++) line(h.u0 + (w * i) / across - bar / 2, h.u0 + (w * i) / across + bar / 2, h.y0, h.y1);
  for (let j = 1; j < down; j++) line(h.u0, h.u1, h.y0 + (t * j) / down - bar / 2, h.y0 + (t * j) / down + bar / 2);
};
const draw = {
  /** Three floors of granite: an open arcade that was glazed later, the Long Room's two rows of windows, and a parapet with balusters. */
  library() {
    const at = middle(G.library), turn = angle(G.library.map(from(at))), plan = straight(G.library, at, turn), k = masonry(), { s } = k;
    const LOW = "ashlar #8d8a83", WALL = "ashlar #aaa598", TRIM = "stone #b7b2a6", ROOF = "slate #7d7f7e";
    const foot = sides(grow(plan, 0.12));
    for (const [n, f] of sides(plan).entries()) {
      const { long } = f, half = long / 2, bays = long > 21 ? 8 : long > 15 && abs(f.out[1]) > 0.7 ? 5 : long > 15 ? 5 : long > 8 ? 3 : 0, wide = long / (bays || 1), mid = (i) => -half + wide * (i + 0.5), end = abs(f.out[0]) > 0.7, corner = long < 11;
      const hole = (i, w, y0, y1, o) => ({ u0: mid(i) - w / 2, u1: mid(i) + w / 2, y0, y1, ...o }), each = (...a) => Array.from({ length: bays }, (_, i) => hole(i, ...a));
      // The arcade runs between the corner blocks. Those have a plain ground floor, with a door in the west one.
      const arch = (h, d) => { k.pane("glass #20262b", foot[n], h.u0, h.u1, h.y0, h.y1 - 0.02, d); k.pane("paint #23282b", foot[n], h.u0, h.u1, h.y1 - 1.05, h.y1 - 0.9, d + 0.05); for (const u of [-0.4, 0.4]) k.pane("paint #23282b", foot[n], (h.u0 + h.u1) / 2 + u - 0.05, (h.u0 + h.u1) / 2 + u + 0.05, h.y0, h.y1 - 0.95, d + 0.05); };
      const below = !bays ? [] : end ? (f.out[0] < 0 ? [hole(2, 1.5, 0.35, 3.3, { deep: 0.4, fill: (h, d) => k.pane("paint #2e2b28", foot[n], h.u0, h.u1, h.y0, h.y1, d) }), hole(1, 1.15, 1.3, 4, { deep: 0.3, fill: sash(k, foot[n], 3, 4) }), hole(3, 1.15, 1.3, 4, { deep: 0.3, fill: sash(k, foot[n], 3, 4) })] : each(1.15, 1.3, 4, { deep: 0.3, fill: sash(k, foot[n], 3, 4) })) : corner ? each(1.3, 1.2, 4, { deep: 0.18, fill: (h, d) => k.pane(LOW, foot[n], h.u0, h.u1, h.y0, h.y1, d) }) : each(1.95, 0.25, 4.45, { deep: 0.55, arch: true, fill: arch });
      k.wall(LOW, foot[n], -foot[n].long / 2, foot[n].long / 2, 0, 5.15, 0, below);
      k.wall(WALL, f, -half, half, 5.15, 16.2, 0, [...each(1.35, 6.45, 10.35, { deep: 0.28, fill: sash(k, f, 3, 6) }), ...each(1.35, 11.9, 14.85, { deep: 0.28, fill: sash(k, f, 3, 4) })]);
      // Frames and sills.
      for (let i = 0; i < bays; i++) for (const [y0, y1] of [[6.45, 10.35], [11.9, 14.85]]) { const u = mid(i); k.block(TRIM, f, u - 0.95, u + 0.95, y0 - 0.25, y0, 0, 0.16); k.block(TRIM, f, u - 0.9, u - 0.68, y0, y1 + 0.22, 0, 0.07); k.block(TRIM, f, u + 0.68, u + 0.9, y0, y1 + 0.22, 0, 0.07); k.block(TRIM, f, u - 0.68, u + 0.68, y1, y1 + 0.22, 0, 0.07); }
      if (bays) k.row(TRIM, f, -half, half, 0.62, 0.26, 16.5, 16.85, 0.1, 0.42);
      // Balusters over the windows and solid piers between them.
      for (let i = 0; i < bays; i++) { const u = mid(i), w = wide / 2 - 0.5; k.row(TRIM, f, u - w, u + w, 0.34, 0.16, 17.7, 18.5, -0.33, -0.17); }
      for (let i = 0; i <= bays && bays; i++) { const u = -half + wide * i; k.block(TRIM, f, Math.max(-half, u - 0.5), Math.min(half, u + 0.5), 17.7, 18.5, -0.4, -0.1); }
      if (!bays) k.block(TRIM, f, -half, half, 17.7, 18.5, -0.4, -0.1);
    }
    k.ledge(TRIM, plan, [[0.12, 5.05], [0.26, 5.1], [0.26, 5.32], [0, 5.42]]);
    k.ledge(TRIM, plan, [[0, 16.2], [0.1, 16.25], [0.1, 16.5], [0.45, 16.85], [0.62, 17.0], [0.66, 17.28], [0, 17.4]]);
    k.ledge(TRIM, plan, [[-0.05, 17.4], [-0.05, 17.7], [-0.45, 17.7]]); k.ledge(TRIM, plan, [[-0.42, 18.5], [-0.04, 18.5], [-0.02, 18.9], [-0.46, 18.9], [-0.46, 17.9]]);
    k.lid(ROOF, grow(plan, -0.4), 17.95);
    // The long roof is steep at its foot and gentle above. Its shape comes from the scan.
    const [x0, x1] = [Math.min(...plan.map((p) => p[0])), Math.max(...plan.map((p) => p[0]))], [v0, v1] = [Math.min(...plan.map((p) => p[1])), Math.max(...plan.map((p) => p[1]))], body = [[-6.95, 17.9], [-5.75, 20.4], [-0.3, 22.75], [5.35, 20.35], [6.4, 18.4], [6.5, 17.9]];
    for (let i = 0; i + 1 < body.length; i++) { const [a, y] = body[i], [b, z] = body[i + 1]; s.quad(ROOF, [x0 + 4.2, z, -b], [x0 + 4.2, y, -a], [x1 - 4.2, y, -a], [x1 - 4.2, z, -b]); }
    for (const side of [-1, 1]) {
      const out = side < 0 ? x0 : x1, e = (m, n) => (side < 0 ? [out + m, out + n] : [out - n, out - m]);
      k.s.skin(ROOF, [[1.1, 9.1, 0.95, 18], [2.1, 8.5, 2, 20.2], [5.1, 6.9, 5, side < 0 ? 22.52 : 22.25]].map(([m, n, v, y]) => lift(box(...e(m, n), v0 + v, v1 - v), y)));
      const [c0, c1] = e(9.2, 10.4); s.box(TRIM, (c0 + c1) / 2, side < 0 ? -0.2 : 1.6, 1.1, 1.3, 21.5, 23.75);
    }
    // Steps and the door's stone frame on the west end.
    const west = sides(plan).find((f) => f.out[0] < -0.7 && f.long > 15);
    k.block(TRIM, west, -1.15, -0.75, 0.3, 3.5, 0.1, 0.4); k.block(TRIM, west, 0.75, 1.15, 0.3, 3.5, 0.1, 0.4); k.slab(TRIM, west, [[-1.5, 3.5], [1.5, 3.5], [1.5, 3.75], [0, 4.45], [-1.5, 3.75]], 0.1, 0.6); k.block(TRIM, west, -1.6, 1.6, 0, 0.3, 0.1, 1.2);
    k.turn(turn);
    return save(k, "old-library", "Old Library", "w44075406", at, "The roof, cornice, parapet and chimneys are measured from New York University's 2015 laser scan, and the outline is from OpenStreetMap. The rows of windows, the arcade and all colors are estimated from openly licensed photos of the west end and the long sides on Wikimedia Commons. No photo of the east end was found, so its windows copy the west end's.");
  },
  /** Four arches, a ring of steps with four seated figures, an eight-sided belfry and two domes. */
  campanile() {
    const at = middle(G.campanile), turn = angle(G.campanile.map(from(at))), k = masonry(), { s } = k, r = 5.05, plan = box(-r, r, -r, r), BASE = "ashlar #98938a", STEP = "stone #7d7a72", PALE = "stone #bdb6a8", SCALE = "ashlar #a29c8f";
    for (const f of sides(plan)) {
      k.wall(BASE, f, -r, r, 0, 7.4, 0, [{ u0: -1.85, u1: 1.85, y0: 0, y1: 6.6, deep: r - 1.85, arch: true }]);
      // Banded columns in pairs beside each arch.
      for (const u of [-4.35, -2.95, 2.95, 4.35]) { k.block(BASE, f, u - 0.55, u + 0.55, 0, 1.9, 0, 0.42); for (let y = 1.9; y < 7.3; y += 0.92) { k.block(BASE, f, u - 0.46, u + 0.46, y, y + 0.56, 0, 0.36); k.block(BASE, f, u - 0.38, u + 0.38, y + 0.56, y + 0.92, 0, 0.26); } }
      k.block(PALE, f, -0.35, 0.35, 5.9, 7.1, 0, 0.4); k.row(PALE, f, -r, r, 0.75, 0.3, 8, 8.25, 0.3, 0.75);
    }
    k.lid(BASE, box(-1.86, 1.86, -1.86, 1.86), 6.6, true);
    k.ledge(BASE, plan, [[0, 7.4], [0.42, 7.42], [0.42, 8.2], [0.95, 8.4], [1.02, 8.75], [0.3, 8.9]]); k.lid(STEP, grow(plan, 0.4), 8.88);
    k.square(STEP, 0, 0, [[4.9, 8.85], [4.9, 9.5]]);
    k.turned(STEP, 0, 0, [[5.5, 9.4], [5.5, 9.75], [5.15, 9.75], [5.15, 10.25], [4.85, 10.25], [4.85, 10.75], [4.55, 10.75], [4.55, 11.25], [4.25, 11.25], [4.25, 11.7]], 32);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = x * 4.05, b = y * 4.05; k.square(STEP, a, b, [[0.95, 9.4], [0.95, 10.9]]); k.turned(PALE, a, b, [[0.78, 10.9], [0.7, 11.6], [0.55, 11.9], [0.52, 12.6], [0.24, 12.85], [0.26, 13.15], [0.05, 13.4]], 10); }
    // The belfry's eight sides, each with a tall arched opening, and a column on each corner.
    const eight = (q, y, o = 0.5) => Array.from({ length: 8 }, (_, i) => { const a = ((i + o) * PI) / 4; return [q * cos(a), y, -q * sin(a)]; }), wall = eight(3.45, 0).map(([x, , z]) => [x, -z]);
    for (const f of sides(wall)) { const h = f.long / 2; k.wall(PALE, f, -h, h, 11.7, 18.4, 0, [{ u0: -0.68, u1: 0.68, y0: 13.1, y1: 17.6, deep: 0.35, arch: true, fill: (o, d) => { k.pane("paint #26282a", f, o.u0, o.u1, o.y0, o.y1 - 0.02, d); for (const u of [-0.04, 0.04]) k.pane(PALE, f, u - 0.04, u + 0.04, o.y0, o.y1 - 0.5, d + 0.06); } }]); }
    for (const [x, , z] of eight(3.72, 0)) { k.square(PALE, x, -z, [[0.44, 11.7], [0.44, 13]], (Math.atan2(-z, x) * 180) / PI); k.turned(PALE, x, -z, [[0.36, 13], [0.31, 13.2], [0.27, 17.5], [0.42, 18.1], [0.42, 18.4]], 12); }
    s.skin(PALE, [[3.95, 18.4], [3.95, 19.1], [4.35, 19.35], [4.4, 19.65], [3.6, 19.7]].map(([q, y]) => eight(q, y)));
    k.turned(SCALE, 0, 0, [[3.55, 19.65], [3.5, 20.2], [3.28, 20.9], [3.0, 21.5], [2.62, 22.05], [2.2, 22.5], [1.9, 22.75]], 32);
    for (const [x, , z] of eight(1.5, 0)) k.turned(PALE, x, -z, [[0.24, 23.3], [0.2, 24.7]], 8);
    k.turned(PALE, 0, 0, [[1.95, 22.7], [1.85, 23.3], [1.85, 23.35]], 24); k.turned("paint #2c2d2e", 0, 0, [[1.15, 23.3], [1.15, 24.7]], 16); k.turned(PALE, 0, 0, [[1.75, 24.7], [1.75, 25.05], [2.0, 25.2], [2.0, 25.35], [1.7, 25.4]], 24);
    k.turned(SCALE, 0, 0, [[1.72, 25.4], [1.6, 25.95], [1.25, 26.5], [0.75, 26.9], [0.2, 27.1], [0.12, 27.5]], 24);
    s.bar("metal #3b3d3c", [0, 27.4, 0], [0, 29.1, 0], 0.1); s.bar("metal #3b3d3c", [-0.5, 28.5, 0], [0.5, 28.5, 0], 0.09);
    k.turn(turn);
    return save(k, "campanile", "Campanile", "w44075420", at, "The heights of the base, the steps, the belfry, both domes and the cross are measured from New York University's 2015 laser scan. The arches, columns, openings and colors are estimated from openly licensed photos on Wikimedia Commons, and the four seated figures are only rough shapes.");
  },
  /** Four ranges around two courtyards, with corner pavilions, a raised middle block, porticos and a copper dome. Its own axes start under the dome. */
  custom() {
    const ring = G.custom.find((m) => m.role === "outer").ring.slice(0, -1), dome = middle(G.customDome), turn = angle(ring.map(from(dome))), k = masonry(), { s } = k;
    const WALL = "ashlar #c4bfb2", TRIM = "stone #cfcabd", ROOF = "lead #a19f97", DRUM = "ashlar #a49d8f", COPPER = "copper #86bfa3", DARK = "paint #3a3d3e";
    /** One side: `low` openings on the ground floor, windows above, and the ledges between. */
    const front = (f, bays, { low = "window", skip = [], top = 12.15 } = {}) => {
      const half = f.long / 2, wide = f.long / bays, mid = (i) => -half + wide * (i + 0.5), holes = [];
      for (let i = 0; i < bays; i++) {
        if (skip.includes(i)) continue;
        const u = mid(i), w = Math.min(1.35, wide * 0.5);
        if (low === "arch") holes.push({ u0: u - 1.15, u1: u + 1.15, y0: 0.35, y1: 5.1, deep: 1.6, arch: true, fill: (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.02, d) });
        else holes.push({ u0: u - w / 2, u1: u + w / 2, y0: 1.9, y1: 4.4, deep: 0.25, fill: sash(k, f, 3, 4) });
        if (top < 9) continue;
        holes.push({ u0: u - w / 2, u1: u + w / 2, y0: 7.35, y1: 10, deep: 0.25, fill: sash(k, f, 3, 4) });
        k.block(TRIM, f, u - w / 2 - 0.3, u + w / 2 + 0.3, 7.1, 7.35, 0, 0.18); k.block(TRIM, f, u - w / 2 - 0.35, u + w / 2 + 0.35, 10.2, 10.42, 0, 0.3);
        if (low === "arch") k.slab(TRIM, f, [[u - w / 2 - 0.35, 10.42], [u + w / 2 + 0.35, 10.42], [u, 10.95]], 0, 0.25);
      }
      k.wall(WALL, f, -half, half, 0, top - 0.9, 0, holes);
      if (top > 9) k.mould(TRIM, f, -half, half, [[0, 6.0], [0.14, 6.05], [0.14, 6.35], [0, 6.4]]); k.row(TRIM, f, -half, half, 0.8, 0.3, top - 0.55, top - 0.28, 0.1, 0.5);
    };
    /** A block with its cornice, parapet and roof. `plain` names sides that stand against another block. */
    const mass = (x0, x1, y0, y1, bays, { low = [], skip = [], cornice = 12.15, high = 13.85, roof = 14.3, solid = false, plain = [] } = {}) => {
      const plan = box(x0, x1, y0, y1);
      sides(plan).forEach((f, i) => { if (!plain.includes(i) && bays[i]) front(f, bays[i], { low: low[i], skip: skip[i], top: cornice }); else k.pane(WALL, f, -f.long / 2, f.long / 2, 0, cornice - 0.9, 0); });
      k.ledge(TRIM, plan, [[0, cornice - 0.9], [0.1, cornice - 0.85], [0.1, cornice - 0.6], [0.5, cornice - 0.3], [0.62, cornice - 0.2], [0.65, cornice], [0, cornice + 0.1]]);
      if (solid) k.ledge(WALL, plan, [[-0.1, cornice + 0.1], [-0.1, high], [-0.5, high], [-0.5, roof - 0.4]]);
      else {
        k.ledge(TRIM, plan, [[-0.05, cornice + 0.1], [-0.05, cornice + 0.45], [-0.45, cornice + 0.45]]); k.ledge(TRIM, plan, [[-0.4, high - 0.3], [-0.05, high - 0.3], [-0.05, high], [-0.45, high], [-0.45, high - 0.3]]);
        sides(plan).forEach((f, i) => { if (plain.includes(i)) return; const n = Math.max(1, near(f.long / 3.1)), w = f.long / n; for (let j = 0; j < n; j++) { const u = -f.long / 2 + w * (j + 0.5); k.row(TRIM, f, u - w / 2 + 0.4, u + w / 2 - 0.4, 0.42, 0.18, cornice + 0.45, high - 0.3, -0.34, -0.16); k.block(TRIM, f, u + w / 2 - 0.4, u + w / 2 + (j < n - 1 ? 0.4 : 0), cornice + 0.45, high - 0.3, -0.4, -0.1); } k.block(TRIM, f, -f.long / 2, -f.long / 2 + 0.4, cornice + 0.45, high - 0.3, -0.4, -0.1); });
      }
      const e = solid ? -0.5 : -1.5; s.skin(ROOF, [[solid ? -0.5 : -0.45, cornice + 0.3], [e, roof - 0.35], [e - 1.8, roof]].map(([m, y]) => lift(grow(plan, m), y)));
    };
    // South front, by the river.
    mass(-57.6, -41.8, -10.3, 3, [3, 0, 0, 3], { skip: [[1]], plain: [1, 2] }); mass(42.6, 58.2, -10.4, 4.6, [3, 3, 3, 0], { skip: [[1]], plain: [3] });
    mass(-42, -20, -8.2, 2.7, [7, 0, 5, 0], { low: ["arch"], plain: [1, 3] }); mass(20, 43, -8.2, 2.7, [7, 0, 5, 0], { low: ["arch"], plain: [1, 3] });
    // North front.
    mass(-58.2, -43, 36, 54.2, [0, 0, 3, 3], { skip: [[], [], [1]], plain: [0, 1] }); mass(40.8, 57.2, 41, 55, [3, 3, 3, 0], { skip: [[], [], [1]], plain: [3] });
    mass(-43.2, -18.6, 42, 53.2, [5, 0, 7, 0], { low: ["window", "", "arch"], plain: [1, 3] }); mass(19.6, 41, 42, 53.4, [5, 0, 7, 0], { low: ["window", "", "arch"], plain: [1, 3] });
    // West and east ranges. The east one has a low roof behind its front.
    mass(-62, -42.4, 8, 36, [0, 8, 0, 9], { plain: [0, 2] }); mass(-57.8, -42.4, 2, 9, [0, 2, 0, 2], { plain: [0, 2] });
    mass(41, 57.4, 11, 35.5, [0, 7, 0, 7], { cornice: 7.6, high: 7.9, roof: 9.9, solid: true, plain: [0, 2] }); mass(41, 53.4, 4, 42, [0, 0, 0, 10], { cornice: 7.4, high: 7.6, roof: 7.6, solid: true, plain: [0, 1, 2] });
    // The raised middle of both fronts, and the wings between them.
    mass(-20.2, 20.2, -9, 3, [9, 0, 7, 0], { skip: [[1, 3, 4, 5, 7]], high: 15.85, roof: 15.1, solid: true, plain: [1, 3] }); mass(-19.4, 20, 37.8, 53.8, [7, 0, 9, 0], { skip: [[], [], [1, 3, 4, 5, 7]], high: 16.2, roof: 15.3, solid: true, plain: [1, 3] });
    mass(-21, -7, 2.5, 38, [0, 5, 0, 9], { cornice: 9.9, high: 10.3, roof: 10.35, solid: true, plain: [0, 2] }); mass(6, 20.6, 2.5, 38, [0, 9, 0, 5], { cornice: 9.9, high: 10.3, roof: 10.35, solid: true, plain: [0, 2] });
    for (const [a, b, y, z] of [[-7, -0.5, 3.1, 5.05], [-0.5, 6, 5.05, 3.1]]) s.quad("glass #6f7a7d", [a, y, -5], [b, z, -5], [b, z, -31], [a, y, -31]);
    // Small attic windows, columns in pairs on the pavilions and beside each portico.
    const S = sides(box(-20.2, 20.2, -9, 3))[0], N = sides(box(-19.4, 20, 37.8, 53.8))[2], column = (x, n, y0, y1, r = 0.55) => { k.square(TRIM, x, n, [[r * 1.35, y0], [r * 1.35, y0 + 0.4]]); k.turned(TRIM, x, n, [[r * 1.2, y0 + 0.4], [r, y0 + 0.65], [r * 0.98, y0 + 3.5], [r * 0.84, y1 - 0.75], [r * 1.05, y1 - 0.6], [r * 1.2, y1 - 0.25]], 16); k.square(TRIM, x, n, [[r * 1.3, y1 - 0.25], [r * 1.3, y1]]); };
    for (const f of [S, N]) for (const u of [-16.5, -12.5, -9, 9, 12.5, 16.5]) k.wall(WALL, { ...f, at: (a, y, d = 0) => f.at(a, y, d) }, u - 1, u + 1, 12.9, 14.6, 0.02, [{ u0: u - 0.6, u1: u + 0.6, y0: 13.15, y1: 14.2, deep: 0.15, fill: sash(k, f, 3, 2) }]);
    const recess = (x, n, out) => { for (const d of [-1.55, 1.55]) column(x + d, n + out * 0.35, 0.5, 11.2, 0.52); const f = sides(box(x - 2.4, x + 2.4, n - 0.05, n + 0.05))[out < 0 ? 0 : 2]; k.pane(DARK, f, -0.75, 0.75, 0.5, 4.6, 0.03); sash(k, f, 3, 4)({ u0: -0.68, u1: 0.68, y0: 7.35, y1: 10 }, 0.03); };
    for (const x of [-49.7, 50.4]) recess(x, -10.35, -1); for (const x of [-50.6, 49]) recess(x, x < 0 ? 54.2 : 55, 1); for (const x of [-15.7, 15.7]) { recess(x, -9, -1); recess(x + 0.3, 53.8, 1); }
    // The south portico: four columns, a pediment and four statues. The north one has no pediment.
    for (const [y0, out, gable, c] of [[-9, -1, true, 0], [53.8, 1, false, 0.3]]) {
      const face = y0 + out * 2.1, plan = box(c - 6.9, c + 6.9, Math.min(y0, face), Math.max(y0, face)), f = sides(plan)[out < 0 ? 0 : 2];
      for (const x of [-5.9, -2.1, 2.1, 5.9]) column(c + x, face - out * 0.8, 0.9, 10.9, 0.68);
      for (let i = 0; i < 6; i++) s.box(TRIM, c, -(y0 + out * (1.9 - i * 0.05 + (6 - i) * 0.16)), 15.4 - i * 0.1, 3.8 + (6 - i) * 0.32, 0, 0.15 * (i + 1));
      k.block(WALL, f, -6.9, 6.9, 10.9, 12.2, -2.1, 0); k.ledge(TRIM, plan, [[0, 12.0], [0.5, 12.3], [0.55, 12.5], [0, 12.55]]); k.lid(TRIM, plan, 12.52);
      const back = sides(box(c - 6.9, c + 6.9, y0 - 0.1, y0 + 0.1))[out < 0 ? 0 : 2]; k.pane(DARK, back, -0.9, 0.9, 0.9, 4.6, 0.04); for (const u of [-4, 4]) sash(k, back, 3, 4)({ u0: u - 0.7, u1: u + 0.7, y0: 1.9, y1: 4.4 }, 0.04); for (const u of [-4, 0, 4]) sash(k, back, 3, 4)({ u0: u - 0.7, u1: u + 0.7, y0: 7.35, y1: 10 }, 0.04);
      if (gable) { k.slab(WALL, f, [[-6.6, 12.5], [6.6, 12.5], [0, 14.7]], -2.4, -0.2); for (const e of [-1, 1]) s.bar(TRIM, f.at(e * 7.2, 12.65, -0.6), f.at(0, 15, -0.6), 1.9, 0.35); for (const u of [-3, -1.5, 0, 1.5, 3]) s.box(TRIM, c + u, -(face + 0.2), 0.7, 0.35, 12.6, 13.9 - abs(u) * 0.35); }
      k.block(WALL, f, -6.9, 6.9, 12.5, 16.1, -4.2, -2.4);
      for (const u of [-5.7, -1.95, 1.95, 5.7]) { const [x, , z] = f.at(u, 0, gable ? -3 : -3); k.square(TRIM, x, -z, [[0.6, 16.1], [0.55, 16.6]]); k.turned(TRIM, x, -z, [[0.5, 16.6], [0.55, 17.3], [0.4, 18.2], [0.5, 18.9], [0.2, 19.2], [0.24, 19.6], [0.05, 19.9]], 10); }
    }
    // Coats of arms on the four corner pavilions.
    for (const [x, n] of [[-49.7, -10], [50.4, -10.1], [-50.6, 53.9], [49, 54.7], [-57.3, -3.5], [57.9, -3], [-57.9, 46], [56.9, 48]]) { const wide = abs(x) < 55; s.box(TRIM, x, -n, wide ? 3.4 : 0.8, wide ? 0.8 : 3.4, 13.8, 14.6); s.box(TRIM, x, -n, wide ? 1.9 : 0.7, wide ? 0.7 : 1.9, 14.6, 15.7); k.turned(TRIM, x, n, [[0.45, 15.7], [0.5, 16.1], [0.1, 16.6]], 8); }
    // The dome: a square foot, a ring of columns, a clock on each side, copper, and a statue on top.
    k.square(DRUM, 0, 0, [[5.35, 14], [5.35, 18.6], [5.6, 18.8], [5.6, 19.7]]); k.turned(DRUM, 0, 0, [[3.7, 19.7], [3.7, 24.2]], 32);
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; for (const t of [-0.13, 0.13]) k.turned(DRUM, 4.95 * cos(a + t), 4.95 * sin(a + t), [[0.42, 19.7], [0.36, 20], [0.31, 23.6], [0.44, 24.1], [0.44, 24.25]], 12); s.bar(DRUM, [3 * cos(a), 21.95, -3 * sin(a)], [4.7 * cos(a), 21.95, -4.7 * sin(a)], 1.5, 4.5); }
    for (let i = 0; i < 16; i++) { const a = ((i + 0.5) * PI) / 8; if (abs(((a + PI / 4) % (PI / 2)) - PI / 2) < 0.01) continue; k.turned(DRUM, 4.4 * cos(a), 4.4 * sin(a), [[0.36, 19.7], [0.3, 20], [0.26, 23.6], [0.38, 24.1], [0.38, 24.25]], 10); }
    k.turned(DRUM, 0, 0, [[4.8, 24.2], [4.8, 24.8], [5.3, 25.05], [5.3, 25.25], [4.35, 25.3], [4.3, 27.4], [4.5, 27.6], [4.5, 27.8], [4.1, 27.85]], 40);
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, f = { at: (u, y, d) => [(4.3 + d) * cos(a) - u * sin(a), y, -((4.3 + d) * sin(a) + u * cos(a))] }; k.hoop(DRUM, f, [0, 26.4], [[1.05, -0.4], [1.05, 0.12], [0.85, 0.14]], 24); k.hoop("paint #1f2c4a", f, [0, 26.4], [[0.88, 0.1], [0.01, 0.1]], 24); for (const [u, v] of [[0.35, 0.3], [0.05, 0.65]]) s.bar("gold #d0ab55", f.at(0, 26.4, 0.13), f.at(u, 26.4 + v, 0.13), 0.06); }
    k.turned(COPPER, 0, 0, [[4.12, 27.8], [4.05, 28.3], [3.8, 29.3], [3.45, 30.2], [3, 31.05], [2.5, 31.75], [2, 32.3], [1.5, 32.7], [1, 32.95]], 40); for (let i = 0; i < 20; i++) { const a = (i * PI) / 10, q = [[4.12, 28.2], [3.5, 30.2], [2.5, 31.83], [1.05, 33]]; for (let j = 0; j < 3; j++) s.bar(COPPER, [q[j][0] * cos(a), q[j][1], -q[j][0] * sin(a)], [q[j + 1][0] * cos(a), q[j + 1][1], -q[j + 1][0] * sin(a)], 0.12); }
    k.turned(DRUM, 0, 0, [[1.1, 32.9], [1.1, 33.3], [0.75, 33.5], [0.7, 34.9], [0.9, 35.1]], 16); k.turned("stone #8f887a", 0, 0, [[0.55, 35.1], [0.62, 36], [0.42, 37.2], [0.55, 38], [0.24, 38.35], [0.27, 38.8], [0.05, 39.4]], 10);
    k.turn(turn);
    return save(k, "custom-house", "Custom House", "r610966", dome, "The ranges, roofs, parapets and every step of the dome are measured from New York University's 2015 laser scan. Windows, arcades, columns, clocks and colors are estimated from openly licensed photos of the river front on Wikimedia Commons. The north front copies it, and the statues and coats of arms are only rough shapes.");
  },
  /** A long cross-shaped church with lower aisles, a chapel at the east end, and Minot's Tower beside its west front. Its own axes start at the crossing. */
  patrick() {
    const C = [53.339505, -6.271465], at = C, turn = angle(G.patrick.map(from(at))), k = masonry(), { s } = k;
    const WALL = "ashlar #7d776b", TRIM = "stone #98917f", TOWER = "ashlar #79746a", ROOF = "slate #595a5d", DARK = "glass #2a2f36";
    /** A pointed window, dark behind a stone frame. */
    const lancet = (f, u, w, y0, y1, d = 0.02) => { const r = w / 2, pts = (g) => [[u - r - g, y0 - g], [u + r + g, y0 - g], [u + r + g, y1 - w], [u + r * 0.72 + g * 0.8, y1 - w * 0.45], [u, y1 + g], [u - r * 0.72 - g * 0.8, y1 - w * 0.45], [u - r - g, y1 - w]]; k.slab(TRIM, f, pts(0.2), 0, 0.1); k.slab(DARK, f, pts(0), 0, 0.1 + d); if (w > 1.3) for (const q of [-w / 6, w / 6]) k.pane(TRIM, f, u + q - 0.05, u + q + 0.05, y0, y1 - w * 0.75, 0.15 + d); };
    const merlons = (plan, y, which = [0, 1, 2, 3]) => sides(plan).forEach((f, i) => { if (which.includes(i)) { k.block(WALL, f, -f.long / 2, f.long / 2, y - 1.3, y - 0.55, -0.35, 0.08); k.row(WALL, f, -f.long / 2, f.long / 2, 1.3, 0.78, y - 0.55, y, -0.35, 0.08); } });
    /** Walls up to a parapet, with windows and buttresses on each named side. */
    const hall = (x0, x1, y0, y1, top, on = {}) => { const plan = box(x0, x1, y0, y1); sides(plan).forEach((f, i) => { const o = on[i]; k.pane(WALL, f, -f.long / 2, f.long / 2, -0.5, top, 0); if (!o) return; const w = f.long / o.n; for (let j = 0; j < o.n; j++) { const u = -f.long / 2 + w * (j + 0.5); if (!o.skip?.includes(j)) lancet(f, u, o.w, o.y0, o.y1); } if (o.ribs) for (let j = 0; j <= o.n; j++) { const u = -f.long / 2 + w * j; k.block(WALL, f, u - 0.4, u + 0.4, -0.5, top * 0.62, 0, 0.95); k.slab(WALL, f, [[u - 0.4, top * 0.62], [u + 0.4, top * 0.62], [u + 0.4, top * 0.8], [u - 0.4, top * 0.8]], 0, 0.45); } }); return plan; };
    /** A pitched roof along x or along y. */
    const ridge = (x0, x1, y0, y1, low, high, way = "x", ends = true) => { const m = way === "x" ? (y0 + y1) / 2 : (x0 + x1) / 2, a = way === "x" ? [[x0, low, -y0], [x1, low, -y0], [x1, high, -m], [x0, high, -m]] : [[x1, low, -y0], [x1, low, -y1], [m, high, -y1], [m, high, -y0]], b = way === "x" ? [[x1, low, -y1], [x0, low, -y1], [x0, high, -m], [x1, high, -m]] : [[x0, low, -y1], [x0, low, -y0], [m, high, -y0], [m, high, -y1]]; s.quad(ROOF, ...a); s.quad(ROOF, ...b); if (ends) { s.tri(WALL, b[1], a[0], a[3]); s.tri(WALL, a[1], b[0], a[2]); } };
    /** A roof that leans against a wall. (x, y) pairs give its high and low edges. */
    const lean = (h0, h1, l0, l1, high, low) => { const q = [[...l0, low], [...l1, low], [...h1, high], [...h0, high]].map(([x, y, z]) => [x, z, -y]), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]); s.quad(ROOF, ...(up > 0 ? q : q.reverse())); };
    const turret = (x, y, r, y0, y1, tip = 1.6) => { k.square(WALL, x, y, [[r, y0], [r, y1], [r * 1.18, y1 + 0.1], [r * 1.18, y1 + 0.55], [r * 0.9, y1 + 0.6]]); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.square(WALL, x + a * r * 0.85, y + b * r * 0.85, [[r * 0.32, y1 + 0.5], [r * 0.32, y1 + 1.3], [0.02, y1 + tip]]); };
    // Nave, transepts and choir share one roof height.
    merlons(hall(-47.6, -5.9, -6, 6, 18.4, { 0: { n: 8, w: 1.5, y0: 12.6, y1: 17.3 }, 2: { n: 8, w: 1.5, y0: 12.6, y1: 17.3, skip: [7] } }), 19.5, [0, 2]); ridge(-46.9, 0.1, -5.65, 5.65, 19.1, 24.98, "x", false);
    merlons(hall(5.9, 24.2, -6, 6, 18.4, { 0: { n: 4, w: 1.5, y0: 12.6, y1: 17.3 } }), 19.5, [0]); ridge(-0.1, 24, -5.65, 5.65, 19.1, 25.5, "x", false);
    for (const e of [-1, 1]) { const plan = hall(-6, 6, Math.min(e * 5.9, e * 24), Math.max(e * 5.9, e * 24), 18.4, { 1: { n: 3, w: 1.4, y0: 12.6, y1: 17.2, skip: e > 0 ? [0] : [2] }, 3: { n: 3, w: 1.4, y0: 12.6, y1: 17.2, skip: e > 0 ? [2] : [0] } }); merlons(plan, 19.5, [1, 3]); }
    ridge(-5.65, 5.65, -24, 24, 19.1, 25.3, "y", false);
    // Gables: the west front, both transepts and the choir's east end.
    const gable = (f, base, top, half = 6) => { k.slab(WALL, f, [[-half, base], [half, base], [half, base + 0.8], [0, top], [-half, base + 0.8]], -0.55, 0.05); };
    const W = sides(box(-47.6, -47, -6, 6))[3], TN = sides(box(-6, 6, 23, 24.05))[2], TS = sides(box(-6, 6, -24.05, -23))[0], E = sides(box(23, 24.25, -6, 6))[1];
    k.block(WALL, W, -4.6, 4.6, 18.3, 23.4, -0.9, 0.05); merlons(box(-47.6, -46.7, -4.6, 4.6), 24.4, [1, 3]); for (const u of [-1.9, 0, 1.9]) lancet(W, u, 1.35, 8.4, u ? 15.6 : 16.8); for (const u of [-1.6, -0.55, 0.55, 1.6]) lancet(W, u, 0.6, 20, 22); k.hoop(TRIM, W, [0, 2.4], [[2.5, 0.05], [2.5, 0.5], [2.1, 0.45], [2.1, 0.2], [1.6, 0.15]], 24, 0, 0.5); k.slab("paint #332d28", W, [[-1.6, 0], [1.6, 0], [1.6, 2.4], [1.1, 3.6], [0, 4], [-1.1, 3.6], [-1.6, 2.4]], 0, 0.12); for (const e of [-1, 1]) { k.block(TRIM, W, e * 2.05 - 0.45, e * 2.05 + 0.45, 0, 2.4, 0, 0.45); turret(-47.1, e * 4.9, 1.45, -0.5, 23.6); }
    for (const f of [TN, TS]) { gable(f, 18.3, 26.3); for (const u of [-2.4, 0, 2.4]) { lancet(f, u, 1.5, 2.2, 7.2); lancet(f, u, 1.3, 9.4, u ? 15.6 : 17.2); } for (const u of [-0.8, 0.8]) lancet(f, u, 0.8, 19.6, 22); const [x, , z] = f.at(0, 0, -0.25); s.bar(TRIM, [x, 26.2, z], [x, 27.9, z], 0.2); s.bar(TRIM, [x - 0.5, 27.3, z], [x + 0.5, 27.3, z], 0.18); }
    for (const x of [-5.6, 5.6]) for (const y of [-23.4, 23.4]) turret(x, y, 1.1, -0.5, 25.6, 2.2);
    gable(E, 18.3, 26.6); for (const u of [-3, -1.5, 0, 1.5, 3]) lancet(E, u, 0.95, 13, 17.6 - abs(u) * 0.4); for (const y of [-5.6, 5.6]) { k.turned(WALL, 24.1, y, [[1, -0.5], [1, 24.8], [1.15, 25], [0.05, 28]], 8); }
    // Aisles, each leaning against the wall beside it.
    merlons(hall(-47.4, -11.9, -12.6, -5.9, 8.4, { 0: { n: 8, w: 1.9, y0: 2.2, y1: 6.6, ribs: true, skip: [2, 3] }, 3: { n: 1, w: 2.8, y0: 1.8, y1: 7.6 } }), 9.6, [0, 3]); lean([-6, -6], [-47.2, -6], [-12, -12.2], [-47.2, -12.2], 11.7, 8.7);
    merlons(hall(-33.8, -11.9, 5.9, 12.6, 8.4, { 2: { n: 5, w: 1.9, y0: 2.2, y1: 6.6, ribs: true } }), 9.6, [2]); merlons(hall(-47.4, -33.6, 5.9, 11, 8.4, { 3: { n: 1, w: 2.4, y0: 1.8, y1: 7 } }), 9.6, [3]); lean([-47.2, 6], [-6, 6], [-47.2, 12.2], [-12, 12.2], 11.7, 8.7);
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const [a, b] = x < 0 ? [-12, -5.9] : [5.9, 12], [c, d] = y < 0 ? [-23.6, -5.9] : [5.9, 23.6], side = x < 0 ? 3 : 1;
      merlons(hall(a, b, c, d, 9, { [side]: { n: 3, w: 1.7, y0: 2.4, y1: 7, ribs: true, skip: y > 0 ? (x < 0 ? [2] : [0]) : (x < 0 ? [0] : [2]) }, [y < 0 ? 0 : 2]: { n: 1, w: 1.8, y0: 2.4, y1: 7.2 } }), 10.2, [side, y < 0 ? 0 : 2]);
      lean([x * 6, y * 6], [x * 6, y * 23.4], [x * 11.6, y * 12], [x * 11.6, y * 23.4], 11.5, 9.1); k.square(WALL, x * 11.7, y * 23.3, [[0.75, -0.5], [0.75, 10.8], [0.02, 12.6]]);
    }
    // The choir: a second pitched roof over its north aisle, a low aisle to the south, and buttresses flying to both.
    hall(5.9, 19.4, 5.9, 11.6, 18.6, { 2: { n: 3, w: 1.6, y0: 11, y1: 16.6 }, 1: { n: 1, w: 1.8, y0: 11, y1: 17 } }); ridge(5.9, 19.6, 5.6, 11.9, 18.6, 22.3); hall(12, 24.4, 6, 12, 8, { 2: { n: 3, w: 1.8, y0: 2, y1: 6.4 } }); lean([19.4, 6], [24.4, 6], [19.4, 12], [24.4, 12], 11.7, 8.2);
    merlons(hall(12, 24.4, -12, -5.9, 8, { 0: { n: 3, w: 1.8, y0: 2, y1: 6.4 } }), 9, [0]); lean([24.4, -6], [12, -6], [24.4, -11.8], [12, -11.8], 11.5, 8.2);
    for (const x of [10.4, 14.5, 18.7]) for (const y of [-1, 1]) { const out = y * 13.1; k.square(WALL, x, out, [[0.75, -0.5], [0.75, 13], [0.02, 15.6]]); s.bar(WALL, [x, 12, -out], [x, y < 0 ? 17.3 : 15.8, -y * (y < 0 ? 5.9 : 11.6)], 0.65, 0.9); }
    for (const y of [-1, 1]) { k.square(WALL, 30.4, y * 13.6, [[0.85, -0.5], [0.85, 12.6], [0.02, 15.6]], 45); s.bar(WALL, [30.4, 11.8, -y * 13.6], [24.3, 18, -y * 6], 0.75, 1); }
    // The Lady Chapel and the two small chapels beside it.
    merlons(hall(24.2, 42.6, -6.1, 6.1, 9.4, { 0: { n: 4, w: 1.9, y0: 2.2, y1: 7.6, ribs: true, skip: [0, 1] }, 1: { n: 5, w: 1.2, y0: 2.4, y1: 8.2 }, 2: { n: 4, w: 1.9, y0: 2.2, y1: 7.6, ribs: true, skip: [2, 3] } }), 10.3, [0, 2]); ridge(27, 42.5, -5.8, 5.8, 9.9, 17.9, "x", true); s.tri(ROOF, [27, 17.9, 0], [24.3, 9.9, -5.8], [24.3, 9.9, 5.8]); for (const y of [-1, 1]) { const q = [[27, 17.9, 0], [24.3, 9.9, -y * 5.8], [27, 9.9, -y * 5.8]]; s.tri(ROOF, ...(y > 0 ? [q[0], q[2], q[1]] : q)); }
    gable(sides(box(42, 42.7, -6.1, 6.1))[1], 9.3, 18.4, 6); for (const y of [-1, 1]) { hall(24.4, 34, Math.min(y * 6, y * 12), Math.max(y * 6, y * 12), 8.6, { 1: { n: 1, w: 2.2, y0: 2, y1: 7.4 }, [y < 0 ? 0 : 2]: { n: 3, w: 1.5, y0: 2.2, y1: 6.8, ribs: true } }); ridge(24.4, 34.1, Math.min(y * 6, y * 12.1), Math.max(y * 6, y * 12.1), 8.7, 12.2); }
    // The south-west porch.
    merlons(hall(-38.9, -32.2, -20.6, -12.4, 6, { 1: { n: 2, w: 1.2, y0: 2, y1: 5 }, 3: { n: 2, w: 1.2, y0: 2, y1: 5 } }), 7.1, [1, 3]); ridge(-38.6, -32.5, -20.6, -9, 6.4, 8.6, "y"); { const f = sides(box(-38.9, -32.2, -20.65, -20))[0]; gable(f, 5.9, 9.4, 3.35); k.slab("paint #332d28", f, [[-1.2, 0], [1.2, 0], [1.2, 2.6], [0, 4.1], [-1.2, 2.6]], 0, 0.1); }
    // Minot's Tower: stepped corner buttresses up to four turrets, a clock, and an eight-sided granite spire.
    const [tx, ty] = [-40.65, 15.3], plan = box(tx - 5.45, tx + 5.2, ty - 5.3, ty + 5.3);
    sides(plan).forEach((f, i) => { k.pane(TOWER, f, -f.long / 2, f.long / 2, -0.5, 38.4, 0); for (const y of [8.2, 17.4, 26.8, 37.6]) k.mould(TRIM, f, -f.long / 2, f.long / 2, [[0, y], [0.18, y + 0.08], [0.18, y + 0.3], [0, y + 0.42]]); for (const u of [-0.95, 0.95]) lancet(f, u, 1.35, 28.6, 35.4); lancet(f, 0, 0.9, 11, 15); if (i !== 0) lancet(f, 0, 1.5, 2.2, 6.6); if (i === 2 || i === 3) { k.hoop(TRIM, f, [0, 22.4], [[1.5, 0], [1.5, 0.2], [1.25, 0.2]], 28); k.hoop("paint #23262c", f, [0, 22.4], [[1.28, 0.16], [0.01, 0.16]], 28); for (const [u, v] of [[0.5, 0.45], [-0.1, 0.95]]) s.bar("gold #cfa850", f.at(0, 22.4, 0.2), f.at(u, 22.4 + v, 0.2), 0.08); } });
    merlons(plan, 40.2); k.lid(ROOF, plan, 38.35); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, y] = [tx - 0.1 + a * 4.95, ty + b * 4.95]; k.square(TOWER, x, y, [[1.55, -0.5], [1.55, 12], [1.4, 12.4], [1.4, 26], [1.25, 26.4], [1.25, 42.2], [1.4, 42.35], [1.4, 42.7], [1.1, 42.75]]); for (const [c, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.square(TOWER, x + c * 0.95, y + d * 0.95, [[0.42, 42.7], [0.42, 43.6], [0.3, 43.7]]); }
    k.turned("ashlar #948e80", tx, ty, [[4.5, 38.3], [4.25, 38.9], [0.12, 68.4]], 8); k.turned(TRIM, tx, ty, [[0.12, 68.3], [0.34, 68.7], [0.1, 69.1], [0.05, 70.4]], 8);
    k.turn(turn);
    return save(k, "st-patricks-cathedral", "St Patrick's Cathedral", "w43981182", at, "The tower and spire, the turrets, and the height and slope of every roof are measured from New York University's 2015 laser scan. Windows, the west door, battlements, clocks and colors are estimated from openly licensed photos of the north side and the west front on Wikimedia Commons. No clear photo of the south and east sides was found, so their windows are guesses.");
  },
  /** Seven brick storeys on a stone foot, with stone bays over the street, a plain west wall and the round Gravity Bar on the roof. */
  guinness() {
    const at = middle(G.guinness), turn = angle(G.guinness.map(from(at))), k = masonry(), { s } = k;
    const BROWN = "brick #66543f", RED = "brick #874f40", STONE = "ashlar #a39e94", TRIM = "stone #aba698", BLACK = "metal #232527", W = 26.1, D = 23.5, plan = box(-W, W, -D, D), TOP = 34.4;
    const [S, E, N, B] = sides(plan);
    for (const f of [S, E, N]) {
      const h = f.long / 2, n = f === S || f === N ? 5 : 4, mid = (2 * h - 19) / n, spans = [[-h, -h + 9.5, 1], ...Array.from({ length: n }, (_, i) => [-h + 9.5 + i * mid, -h + 9.5 + (i + 1) * mid, 0]), [h - 9.5, h, 1]];
      k.wall(STONE, f, -h, h, 0, 5.4, 0.25, spans.flatMap(([a, b], i) => (f === S && i === 3 ? [{ u0: (a + b) / 2 - 1.5, u1: (a + b) / 2 + 1.5, y0: 0, y1: 4.6, deep: 0.8, arch: true, fill: (q, d) => k.pane("paint #26231f", f, q.u0, q.u1, q.y0, q.y1 - 0.02, d) }] : [-1.7, 0, 1.7].map((o) => ({ u0: (a + b) / 2 + o - 0.55, u1: (a + b) / 2 + o + 0.55, y0: 1.7, y1: 3.5, deep: 0.3, fill: (q, d) => k.pane(BLACK, f, q.u0, q.u1, q.y0, q.y1, d) })))));
      k.mould(TRIM, f, -h, h, [[0.25, 5.4], [0.45, 5.5], [0.45, 5.9], [0, 6]]);
      for (const [a, b, tower] of spans) {
        const c = (a + b) / 2, out = tower ? 0.35 : 0, step = tower ? 2.35 : Math.min(2.05, mid / 3.3), holes = [];
        for (let i = 0; i < 7; i++) for (const o of [-1, 0, 1]) holes.push({ u0: c + o * step - 0.62, u1: c + o * step + 0.62, y0: 6.8 + i * 3.9, y1: 9 + i * 3.9, deep: 0.3, arch: i === 6 || i === 1, fill: sash(k, f, 3, 3) });
        k.wall(tower ? RED : BROWN, f, a, b, 6, TOP - 1, out, holes);
        for (const u of [a, b]) k.block(RED, f, Math.max(-h, u - 0.55), Math.min(h, u + 0.55), 6, TOP - 1, 0, out + 0.3);
        for (let i = 0; i < 7; i++) k.block(i === 6 ? RED : TRIM, f, a + 0.7, b - 0.7, 6.5 + i * 3.9, 6.72 + i * 3.9, out, out + 0.12);
        // A row of little brick arches under each corner's top.
        if (tower) { k.row(RED, f, a + 0.3, b - 0.3, 0.75, 0.35, TOP - 2.2, TOP - 1, out, out + 0.45); k.block(RED, f, a, b, TOP - 1, TOP + 1.2, -0.5, out + 0.45); k.block(TRIM, f, a - 0.05, b + 0.05, TOP + 1.2, TOP + 1.4, -0.6, out + 0.55); }
        else k.block(BROWN, f, a, b, TOP - 1, TOP + 0.2, -0.45, 0.12);
      }
    }
    // The west wall: two rows of arched windows, one of tall ones, and plain brick above.
    const holes = []; for (let g = 0; g < 4; g++) for (const o of [-1, 0, 1]) { const u = -B.long / 2 + (B.long / 4) * (g + 0.5) + o * 2.5; for (const y of [6.6, 10.4]) holes.push({ u0: u - 0.7, u1: u + 0.7, y0: y, y1: y + 2, deep: 0.3, arch: true, fill: sash(k, B, 3, 3) }); holes.push({ u0: u - 0.75, u1: u + 0.75, y0: 14.6, y1: 18.2, deep: 0.3, fill: sash(k, B, 2, 4) }); }
    k.wall(BROWN, B, -B.long / 2, B.long / 2, 0, TOP + 0.2, 0, holes); k.block(TRIM, B, -B.long / 2, B.long / 2, 14.1, 14.35, 0, 0.12); for (let i = 0; i <= 4; i++) { const u = -B.long / 2 + (B.long / 4) * i; k.block(i % 4 ? BROWN : RED, B, Math.max(-B.long / 2, u - 0.4), Math.min(B.long / 2, u + 0.4), 0, TOP + (i % 4 ? 0.2 : 1.2), 0, 0.3); }
    // Stone bays over the street, half round, with windows between their posts.
    for (const [u, r] of [[-20.9, 1.9], [-13.5, 2.7], [6.8, 1.9], [13.5, 1.9], [20.9, 1.9]]) {
      const n = -D + 0.5, y = 7.2; k.turned(TRIM, u, n, [[0.3, y - 2.4], [r * 0.55, y - 1.9], [r * 0.9, y - 0.9], [r + 0.15, y - 0.3], [r + 0.15, y], [r - 0.15, y + 0.05]], 28); k.turned("glass #3d464b", u, n, [[r - 0.2, y], [r - 0.2, y + 2.6]], 28); k.turned(TRIM, u, n, [[r - 0.2, y + 2.55], [r + 0.1, y + 2.6], [r + 0.1, y + 3.3], [r + 0.3, y + 3.5], [r + 0.3, y + 3.75], [0.1, y + 4]], 28);
      for (let i = 0; i <= 6; i++) { const a = -PI + (i * PI) / 6; k.square(TRIM, u + (r - 0.1) * cos(a), n + (r - 0.1) * sin(a), [[0.17, y], [0.17, y + 2.6]], 0); }
    }
    // The covered bridge to the store across the street.
    s.box(BLACK, -7, D + 7.4, 2.6, 15.4, 11.2, 14); s.box("metal #34373a", -7, D + 7.4, 2.9, 15.4, 14, 14.25); for (const y of [13.2]) for (const z of [3, 7.4, 11.8]) for (const e of [-1, 1]) s.box("glass #8a8f8b", -7 + e * 1.31, D + z, 0.04, 0.9, y - 0.9, y);
    // Roof, the glass over the hall inside, and the Gravity Bar on its round stem.
    k.lid("slate #6b6a66", plan, TOP - 0.6); const roof = box(-9, 13, -8, 8); s.skin("glass #7f959b", [lift(roof, TOP - 0.6), lift(roof, TOP + 0.6), lift(grow(roof, -3.5), TOP + 2.2), lift(grow(roof, -7.8), TOP + 2.4)]);
    const [x, y] = [2, 0]; k.turned("metal #5a5f62", x, y, [[3.4, TOP - 0.6], [3.4, 37]], 32); k.turned("metal #43484b", x, y, [[3.4, 36.6], [6.4, 37.2], [8, 37.8], [8.15, 38.1], [7.9, 38.2]], 48); k.turned("glass #8fa9b0", x, y, [[7.8, 38.1], [7.8, 41.5]], 48); k.turned("metal #6d7376", x, y, [[7.8, 41.45], [8.25, 41.6], [8.25, 41.9], [6.5, 42.2], [0.1, 42.5]], 48); for (let i = 0; i < 24; i++) { const a = (i * PI) / 12; k.square("metal #6d7376", x + 7.85 * cos(a), y + 7.85 * sin(a), [[0.06, 38.1], [0.06, 41.5]]); }
    k.turn(turn);
    return save(k, "guinness-storehouse", "Guinness Storehouse", "w44597908", at, "Outside the laser scan. The outline and the 42.5 m to the top of the Gravity Bar are from OpenStreetMap. The rest is estimated from openly licensed photos on Wikimedia Commons: the stone bays and covered bridge on the south front, the plain west wall, brick, windows and the round bar. The north side copies the others, and the heights of the storeys, the parapet and the bar are guesses.", undefined, { credit: "OpenStreetMap contributors", source: "https://www.openstreetmap.org/way/44597908", license: "ODbL-1.0" });
  },
  /** A plain steel cone. */
  spire() {
    const k = masonry(); k.turned("metal #b4b9bd", 0, 0, [[1.5, 0], [1.33, 14], [0.98, 44], [0.62, 74], [0.27, 104], [0.21, 108.5]], 32); k.turned("lamp #dfe6ea", 0, 0, [[0.21, 108.5], [0.075, 120], [0.01, 120.1]], 16);
    return save(k, "spire", "The Spire", "w96578181", SPIRE, "A plain cone. Its place and height are measured from New York University's 2015 laser scan. Its thickness, 3 m at the foot and 15 cm at the tip, is from Wikipedia. The lit tip is an estimate.");
  },
  /** One shallow cast-iron arch of three ribs, with a railing and three lamps on hoops. */
  hapenny() {
    const [a, z] = [G.hapenny[0], G.hapenny.at(-1)], at = middle([a, z]), [p, q] = [a, z].map(from(at)), long = hypot(q[0] - p[0], q[1] - p[1]), turn = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / PI, k = masonry(), { s } = k, IRON = "paint #dedcd0", STONE = "ashlar #a39e94";
    // Deck heights above the sea every few meters from the north side, measured in the scan. u runs along the bridge and v to its left.
    const deck = [[-3, 4], [-2, 4.1], [0, 4.48], [2, 4.8], [4, 5.15], [6, 5.45], [8, 5.67], [10, 5.85], [12, 5.99], [14, 6.08], [16, 6.14], [18, 6.18], [20, 6.2], [22, 6.19], [24, 6.16], [26, 6.09], [28, 5.97], [30, 5.81], [32, 5.6], [34, 5.33], [36, 5], [38, 4.62], [40, 4.23], [42, 3.95]], D = (u) => along(deck, u), foot = (u) => 4.72 - 3.75 * ((u - 20) / 21.6) ** 2, x = (u) => u - long / 2, V = [-1.3, 0.6, 2.5], O = [-1.45, 2.65], MID = 0.6, y0 = -1.6, y1 = 41.6;
    const P = (u, y, v) => [x(u), y, -(v - MID)], bar = (m, a, b, w, h) => s.bar(m, P(...a), P(...b), w, h), N = 58, at_ = (i) => y0 + ((y1 - y0) * i) / N, under = (u) => D(u) - 0.42;
    for (let i = 0; i < N; i++) {
      const [u, w] = [at_(i), at_(i + 1)];
      s.quad("stone #8d8b86", P(u, D(u), V[0]), P(w, D(w), V[0]), P(w, D(w), V[2]), P(u, D(u), V[2])); s.quad(IRON, P(u, D(u) - 0.12, V[2]), P(w, D(w) - 0.12, V[2]), P(w, D(w) - 0.12, V[0]), P(u, D(u) - 0.12, V[0]));
      for (const v of O) bar(IRON, [u, D(u) - 0.18, v], [w, D(w) - 0.18, v], 0.14, 0.42);
      // Each rib has three curved bars and an upright at every step.
      for (const v of V) { const m = (t, f) => under(t) * (1 - f) + foot(t) * f; bar(IRON, [u, m(u, 1), v], [w, m(w, 1), v], 0.16, 0.16); bar(IRON, [u, m(u, 0.5), v], [w, m(w, 0.5), v], 0.1, 0.1); bar(IRON, [u, under(u), v], [w, under(w), v], 0.12, 0.12); bar(IRON, [u, under(u), v], [u + (20 - u) * -0.012, foot(u), v], 0.1, 0.1); }
      if (i % 4 === 0) { bar(IRON, [u, foot(u), V[0]], [u, foot(u), V[2]], 0.1, 0.1); bar(IRON, [u, foot(u), V[0]], [u, under(u), V[2]], 0.07, 0.07); }
    }
    // Railings: pointed uprights 13 cm apart, between two rails.
    for (const v of O) {
      for (let i = 0; i < N; i++) for (const h of [0.14, 1.12]) bar(IRON, [at_(i), D(at_(i)) + h, v], [at_(i + 1), D(at_(i + 1)) + h, v], 0.05, 0.06);
      for (let u = y0; u <= y1; u += 0.135) { const b = D(u) + 0.05, [e, , f] = P(u, 0, v); s.skin(IRON, [[0.017, b], [0.017, b + 1.28], [0.002, b + 1.36]].map(([r, y]) => round(r, y, 4, e, f)), { cap: false }); }
      for (let u = y0; u <= y1; u += 2.7) k.turned(IRON, x(u), v - MID, [[0.05, D(u)], [0.05, D(u) + 1.3], [0.085, D(u) + 1.36], [0.02, D(u) + 1.48]], 8);
    }
    // Three hoops across the path, each carrying a lamp.
    for (const u of [8.6, 19.6, 30.6]) {
      const b = D(u) + 1.05, half = (O[1] - O[0]) / 2, curve = (t, o) => [(O[0] + half) + sign(t) * half * abs(t), b + 0.25 + 1.55 * (1 - abs(t)) ** 1.5 + 0.35 * sin(abs(t) * PI) + o], M = 28;
      for (let i = 0; i < M; i++) for (const o of [0, 0.2]) { const [v, y] = curve(-1 + (2 * i) / M, o), [w, h] = curve(-1 + (2 * (i + 1)) / M, o); bar(IRON, [u, y, v], [u, h, w], 0.05, 0.05); }
      for (let i = 1; i < M; i++) { const [v, y] = curve(-1 + (2 * i) / M, 0); bar(IRON, [u, y, v], [u, y + 0.2, v], 0.035, 0.05); }
      for (const v of O) k.turned(IRON, x(u), v - MID, [[0.09, D(u)], [0.07, b + 0.2], [0.13, b + 0.35], [0.06, b + 0.6], [0.02, b + 0.85]], 8);
      const top = b + 1.8, [e, n] = [x(u), O[0] + half - MID];
      k.turned(IRON, e, n, [[0.07, top], [0.06, top + 0.55], [0.12, top + 0.62], [0.07, top + 0.7]], 8); k.turned("lamp #fff1cf", e, n, [[0.13, top + 0.7], [0.22, top + 1.22]], 6); k.turned(IRON, e, n, [[0.27, top + 1.2], [0.27, top + 1.25], [0.12, top + 1.42], [0.05, top + 1.5], [0.02, top + 1.65]], 6);
    }
    // The granite walls that the arch stands against, and the curved ends of the parapet.
    for (const [u, w, e] of [[y0 - 2.2, y0 + 0.1, -1], [y1 - 0.1, y1 + 2.2, 1]]) {
      s.box(STONE, (x(u) + x(w)) / 2, 0, abs(w - u), 5.4, -0.5, D(e < 0 ? w : u) - 0.03);
      for (const v of [-1, 1]) { const n = v * 2.45, c = e < 0 ? w - 0.45 : u + 0.45; s.box(STONE, x(c), -n, 0.9, 0.62, D(c) - 0.6, D(c) + 1.35); s.box(STONE, x(c + e * 1.0), -(n + v * 0.25), 1.2, 0.62, D(c) - 0.8, D(c) + 0.85); }
    }
    k.lower(6.2); k.turn(turn);
    const spot = (u) => { const c = cos((turn * PI) / 180), d = sin((turn * PI) / 180); return [at[0] + (x(u) * d) / K, at[1] + (x(u) * c) / (K * cos((at[0] * PI) / 180))]; }, line = [y0, 4, 10, 16, 20, 25, 30, 35, y1].map((u) => [...spot(u).map((v) => +v.toFixed(6)), +D(u).toFixed(2)]);
    return save(k, "hapenny-bridge", "Ha'penny Bridge", "w399007550", at, "The deck's line, height and width and the spots and height of the three lamps are measured from New York University's 2015 laser scan. The three ribs, their bars, the railing, the hoops, the stone ends and all colors are estimated from openly licensed photos on Wikimedia Commons.", { height: 6.2, width: 3.8, ends: [spot(y0), spot(y1)].map((q) => q.map((v) => +v.toFixed(6))), along: line });
  },
};
fs.mkdirSync(folder, { recursive: true });
for (const [name, make] of Object.entries(draw)) if (!only || only === name) await make();
