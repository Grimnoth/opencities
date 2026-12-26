// Draws Cape Town's landmarks: the Castle of Good Hope, City Hall, the Clock Tower at the Waterfront, the Auwal Mosque in Bo-Kaap and the stadium in Green Point.
//   node site/scripts/art/cape-town.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as castle, it does only that one. Run all of it again after "npm run new", which takes the models off the map.
// cape-town.json holds the parts of the Castle and City Hall from OpenStreetMap (ODbL), in meters east and north of their middle. What the map doesn't say is estimated from openly licensed photos on Wikimedia Commons.
import fs from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry as plainMasonry, sides } from "./masonry.mjs";

const folder = process.argv[2]; if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/za/cape-town", import.meta.url).pathname, read = (f) => JSON.parse(fs.readFileSync(PLACE + "/" + f + ".json", "utf8"));
const only = process.argv[3], G = JSON.parse(fs.readFileSync(new URL("cape-town.json", import.meta.url))), { PI, cos, sin, hypot, abs, min, max, round: near } = Math, K = 111320;
const { center } = read("place"), { hills } = read("scene");
/** The shared tools, with bars whose faces point outward. */
function masonry() {
  const k = plainMasonry(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return k;
}
/** The height above the map's lowest ground of a spot this many meters east and north of another. */
const ground = ([la, lo], [x, y] = [0, 0]) => { const e = (lo - center[1]) * K * cos((center[0] * PI) / 180) + x, n = (la - center[0]) * K + y; return groundFrom(hills)([e * 2, n * 2]); };
const area = (r) => r.reduce((t, [a, b], i) => { const [c, d] = r[(i + 1) % r.length]; return t + a * d - c * b; }, 0) / 2, ccw = (r) => (area(r) > 0 ? r : [...r].reverse());
const within = ([x, y], r) => r.reduce((t, [a, b], i) => { const [c, d] = r[(i + 1) % r.length]; return b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a ? !t : t; }, false);
const middle = (r) => [(min(...r.map((p) => p[0])) + max(...r.map((p) => p[0]))) / 2, (min(...r.map((p) => p[1])) + max(...r.map((p) => p[1]))) / 2];
async function save(k, id, name, building, at, notes, o = {}) {
  notes = "Drawn in code by site/scripts/art/cape-town.mjs. " + notes;
  if (notes.length > 600) throw new Error(id + ": the notes have " + notes.length + " characters");
  const file = folder + "/" + id + ".glb";
  fs.writeFileSync(file, k.save());
  await addLandmark(PLACE, file, { id, name, building, at, by: "armandParser", credit: "OpenStreetMap contributors", source: "https://www.openstreetmap.org/" + (building[0] === "r" ? "relation/" : "way/") + building.slice(1), license: "ODbL-1.0", ...o, notes }, console.log);
}
const GLASS = "glass #3b444b", DARK = "paint #2f2b28", LEAD = "lead #8d9296";
const hole = (u, w, y0, y1, o) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, ...o });
/** A window: dark glass with thin bars. */
const sash = (k, f, across, down, frame = "paint #dcd8cc", bar = 0.05) => (h, d) => {
  k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1 - 0.02, d);
  const w = h.u1 - h.u0, t = h.y1 - h.y0, line = (a, b, c, e) => k.pane(frame, f, a, b, c, e, d + 0.03), top = h.arch ? h.y1 - w / 2 : h.y1;
  line(h.u0, h.u0 + 0.08, h.y0, top); line(h.u1 - 0.08, h.u1, h.y0, top); line(h.u0, h.u1, h.y0, h.y0 + 0.1); line(h.u0, h.u1, top - 0.08, top);
  for (let i = 1; i < across; i++) line(h.u0 + (w * i) / across - bar / 2, h.u0 + (w * i) / across + bar / 2, h.y0, h.arch ? top + w * 0.3 : top);
  for (let j = 1; j < down; j++) line(h.u0, h.u1, h.y0 + (t * j) / down - bar / 2, h.y0 + (t * j) / down + bar / 2);
};
/** Four slopes over a rectangle, meeting in a ridge along its longer side. */
function hip(k, m, [x0, x1, y0, y1], low, high, steep = 1) {
  const w = x1 - x0, d = y1 - y0, r = (min(w, d) / 2) * steep, P = lift(box(x0, x1, y0, y1), low), [a, b] = w > d ? [[x0 + r, high, -(y0 + y1) / 2], [x1 - r, high, -(y0 + y1) / 2]] : [[(x0 + x1) / 2, high, -(y0 + r)], [(x0 + x1) / 2, high, -(y1 - r)]], { s } = k;
  if (w > d) { s.quad(m, P[0], P[1], b, a); s.tri(m, P[1], P[2], b); s.quad(m, P[2], P[3], a, b); s.tri(m, P[3], P[0], a); } else { s.tri(m, P[0], P[1], a); s.quad(m, P[1], P[2], b, a); s.tri(m, P[2], P[3], b); s.quad(m, P[3], P[0], a, b); }
}
/** A row of balusters between solid piers, with a rail on top. */
function balusters(k, m, f, u0, u1, y0, y1, d, pitch = 4) {
  const n = max(1, near((u1 - u0) / pitch)), w = (u1 - u0) / n;
  k.block(m, f, u0, u1, y0, y0 + 0.18, d - 0.4, d); k.block(m, f, u0, u1, y1 - 0.2, y1, d - 0.44, d + 0.04);
  for (let i = 0; i < n; i++) { const a = u0 + w * i; k.block(m, f, a, a + 0.38, y0 + 0.18, y1 - 0.2, d - 0.4, d); k.block(m, f, a + w - 0.38, a + w, y0 + 0.18, y1 - 0.2, d - 0.4, d); if (w > 1.4) k.row(m, f, a + 0.45, a + w - 0.45, 0.42, 0.2, y0 + 0.18, y1 - 0.2, d - 0.3, d - 0.1); }
}
/** A round column with a base and a leafy capital. */
function column(k, m, x, n, y0, y1, r, cap = m) { k.square(m, x, n, [[r * 1.35, y0], [r * 1.35, y0 + r * 0.5]]); k.turned(m, x, n, [[r * 1.3, y0 + r * 0.5], [r * 1.05, y0 + r], [r, y0 + r * 1.2], [r * 0.86, y1 - r * 2.3]], 16); k.turned(cap, x, n, [[r * 0.95, y1 - r * 2.3], [r * 0.9, y1 - r * 2.1], [r * 1.12, y1 - r * 1.1], [r * 1.3, y1 - r * 0.35]], 16); k.square(cap, x, n, [[r * 1.28, y1 - r * 0.35], [r * 1.28, y1]]); }
/** A clock face: a pale disc with a dark rim, marks and hands. */
function clock(k, f, y, r, d, face = "lamp #f1ecdd", rim = DARK) {
  k.hoop(rim, f, [0, y], [[r * 1.12, d], [r * 1.12, d + 0.12], [r * 0.98, d + 0.12], [r * 0.98, d + 0.05]], 32); k.hoop(face, f, [0, y], [[r * 0.98, d + 0.05], [0.01, d + 0.05]], 32);
  const hand = (a, l0, l1, w) => { const c = cos(a), e = sin(a); k.slab(DARK, f, [[l0, -w], [l1, -w], [l1, w], [l0, w]].map(([p, q]) => [p * c - q * e, y + p * e + q * c]), d + 0.05, d + 0.1); };
  for (let i = 0; i < 12; i++) hand((i * PI) / 6, r * 0.72, r * 0.93, r * 0.035); hand(PI / 2 - 0.35, -r * 0.1, r * 0.78, r * 0.03); hand(PI - 0.55, -r * 0.1, r * 0.52, r * 0.045);
}
/** A pediment: a low gable with a sloping stone edge. */
function gable(k, m, f, u0, u1, y, high, d0, d1, face = m) {
  const c = (u0 + u1) / 2; k.slab(face, f, [[u0, y], [u1, y], [c, y + high]], d0, d1 - 0.18);
  for (const e of [-1, 1]) k.s.bar(m, f.at(e < 0 ? u0 - 0.15 : u1 + 0.15, y, (d0 + d1) / 2), f.at(c, y + high + 0.05, (d0 + d1) / 2), 0.26 + d1 - d0, 0.3);
}

const draw = {
  /** Five bastions of dark rubble stone with a brick parapet, the gateway with its bell tower, and the yellow houses inside. */
  async castle() {
    const { at, parts } = G.castle, k = masonry(), { s } = k, RUBBLE = "ashlar #877d70", BRICK = "brick #8b5b4b", GRASS = "paint #77804f", PAVE = "stone #a0968a", PLASTER = "paint #e3cd95", WHITE = "paint #f0ebdf", SLATE = "slate #4e5257", FLAT = "tile #85594b", GREEN = "paint #3f5142", BLUE = "stone #7f8b95", YELLOW = "brick #b3935f", DOWN = -3;
    const all = parts.map((p) => ({ ...p, ring: ccw(p.ring) })), blocked = (p, h) => all.some((q) => q.top > h && q.base < h && q.part !== "pillar" && q.part !== "roof" && within(p, q.ring));
    const skip = new Set(["w424790378", "w424790390", "w424790389"]); // the bell tower and two turrets are drawn below
    for (const p of all) {
      const { part, base, top, ring } = p, house = part === "yes" && base === 0 && top >= 8.5 || part === "wall" && top === 11, y0 = base || DOWN;
      if (skip.has(p.id)) continue;
      if (part === "pillar") { k.turned(WHITE, ...middle(ring), [[0.24, base], [0.24, base + 0.3], [0.17, base + 0.35], [0.15, top - 1.1], [0.24, top - 1], [0.24, top - 0.8]], 10); continue; }
      if (part === "roof" && top === 8) { const [x, n] = middle(ring); k.ledge("glass #7f9094", ring, [[0, 8], [-2.4, 9.2]]); k.lid("glass #7f9094", grow(ring, -2.4), 9.2); s.box(WHITE, x, -n, 0.2, 0.2, 8, 9.3); continue; }
      if (part === "roof") { k.ledge(WHITE, ring, [[0, 6], [0.2, 6.15], [0.2, 6.5], [0, 6.6]]); k.lid(LEAD, ring, 6.6); k.lid(WHITE, ring, 6, true); continue; }
      if (part === "wall" && !house) {
        const brick = max(base, top - (top >= 9 ? 1.7 : 1.3));
        if (brick > base) k.ledge(RUBBLE, ring, [[0.22, y0], [0, brick]]);
        k.ledge(BRICK, ring, [[0, brick], [0.06, brick], [0.06, brick + 0.12], [0, brick + 0.12], [0, top]]); k.lid(top >= 9 ? GRASS : BRICK, ring, top); continue;
      }
      if (!house) { k.ledge(part === "balcony" ? WHITE : RUBBLE, ring, [[0, y0], [0, top]]); k.lid(part === "castle" && /Bastion/.test(p.name ?? "") ? GRASS : PAVE, ring, top); if (base) k.lid(PAVE, ring, base, true); continue; }
      // A house: windows wherever its wall can be seen.
      const eave = p.roof === "gabled" ? top - 2 : top - 0.5;
      for (const f of sides(ring)) {
        if (f.long < 0.05) continue;
        const n = f.long < 3 ? 0 : max(1, near(f.long / 3.3)), w = f.long / (n || 1), holes = [];
        for (let i = 0; i < n; i++) {
          const u = -f.long / 2 + w * (i + 0.5), [x, , z] = f.at(u, 0, 1.2), spot = [x, -z];
          for (const [a, b] of [[1.1, 3.1], [4.9, 6.9]]) {
            if (b > eave - 0.5 || blocked(spot, a) || blocked(spot, b)) continue;
            const door = a < 2 && i % 4 === 2;
            holes.push(hole(u, door ? 1.3 : 1.15, door ? 0 : a, b, { deep: 0.22, side: WHITE, fill: door ? (h, d) => k.pane(GREEN, f, h.u0, h.u1, h.y0, h.y1, d) : sash(k, f, 3, 4, WHITE) }));
            if (!door) for (const e of [-1, 1]) k.block(GREEN, f, u + e * 0.92 - 0.3, u + e * 0.92 + 0.3, a, b, 0.01, 0.07);
          }
        }
        k.wall(PLASTER, f, -f.long / 2, f.long / 2, DOWN, eave, 0, holes);
      }
      k.ledge(WHITE, ring, [[0, eave - 0.35], [0.25, eave - 0.15], [0.25, eave], [0, eave + 0.02]]);
      if (p.roof === "gabled") { k.ledge(SLATE, ring, [[0.2, eave], [-2.6, top - 0.1]]); k.lid(SLATE, grow(ring, -2.6), top - 0.1); } else { k.ledge(PLASTER, ring, [[0, eave], [0, top], [-0.3, top], [-0.3, top - 0.35]]); k.lid(FLAT, grow(ring, -0.3), top - 0.35); }
    }
    // Chimneys of red brick along the northwest range, and the two turrets.
    for (const [x, n, y] of [[-33, 41, 8], [-27, 48, 8], [-20, 56, 8], [-52, 24, 8], [-61, 13, 8], [-12, 72, 10], [25, 57, 9.5], [48, 47, 9], [70, 10, 9.6]]) { k.square(BRICK, x, n, [[0.55, y - 1], [0.55, y + 2.5], [0.68, y + 2.6], [0.68, y + 2.9], [0.5, y + 3]], 40); k.turned("paint #b0694f", x, n, [[0.2, y + 3], [0.16, y + 3.4]], 8); }
    { const r = ccw(all.find((p) => p.id === "w424790389").ring); k.ledge(PLASTER, r, [[0, 8], [0, 10.8], [0.2, 11], [0.2, 11.2]]); k.ledge(SLATE, r, [[0.2, 11.2], [-1.6, 12.3]]); k.lid(SLATE, grow(r, -1.6), 12.3); }
    // The gateway: bluish stone columns and a carved gable around an arch of yellow brick.
    const B = [-45.9, 44.7], A = [-49.7, 40.4], o = [-0.749, 0.662], back = (p) => [p[0] - o[0] * 1.5, p[1] - o[1] * 1.5], f = sides([B, A, back(A), back(B)])[0], h = f.long / 2;
    k.wall(YELLOW, f, -h, h, DOWN, 6, 0.1, [hole(0, 3, 0, 4.3, { arch: true, deep: 0.8, side: YELLOW, fill: (q, d) => { k.pane(GREEN, f, q.u0, q.u1, q.y0, q.y1, d); for (const u of [-0.75, 0.75]) for (const y of [0.9, 2.6]) k.block(DARK, f, u - 0.65, u + 0.65, y, y + 0.09, d, d + 0.05); k.pane(DARK, f, -0.03, 0.03, 0, 4.2, d + 0.03); } })]);
    k.hoop(YELLOW, f, [0, 2.8], [[1.9, 0.1], [1.9, 0.2], [1.5, 0.2], [1.5, 0.1]], 24, 0, 0.5);
    for (const e of [-1, 1]) { const u = e * 2.35; k.block(BLUE, f, u - 0.6, u + 0.6, DOWN, 0.7, 0, 0.75); k.block(BLUE, f, u - 0.46, u + 0.46, 0.7, 4.6, 0, 0.55); k.block(BLUE, f, u - 0.6, u + 0.6, 4.6, 4.85, 0, 0.7); k.block(BLUE, f, u - 0.52, u + 0.52, 4.85, 5.1, 0, 0.62); }
    k.block(BLUE, f, -h, h, 5.1, 5.45, 0, 0.7); k.block("stone #6c7882", f, -h + 0.15, h - 0.15, 5.45, 6.2, 0, 0.5); k.block(BLUE, f, -h - 0.2, h + 0.2, 6.2, 6.5, 0, 0.85); gable(k, BLUE, f, -h, h, 6.5, 2.1, 0, 0.8, "stone #6c7882");
    k.hoop(BLUE, f, [0, 7.3], [[0.62, 0.62], [0.62, 0.72], [0.05, 0.75]], 18);
    // The bell tower behind it: eight sides, open arches, a small dome and a weathervane.
    { const [x, n] = [-46.6, 41.5], oct = (r) => Array.from({ length: 8 }, (_, i) => { const a = (i * PI) / 4 + 0.72 + PI / 8; return [x + r * cos(a), n + r * sin(a)]; });
      k.ledge(YELLOW, oct(1.95), [[0, 4.5], [0, 10.3], [0.18, 10.45], [0.18, 10.7], [-0.4, 10.8]]); k.lid(YELLOW, oct(1.6), 10.8);
      for (const g of sides(oct(1.5))) { const w = g.long / 2; k.wall(YELLOW, g, -w, w, 10.8, 13.2, 0, [hole(0, 0.62, 11.1, 12.8, { arch: true, deep: 0.3 })]); }
      k.lid(DARK, oct(1.25), 13.1, true); k.lid(YELLOW, oct(1.4), 10.85); k.ledge(YELLOW, oct(1.5), [[0, 13.1], [0.2, 13.25], [0.2, 13.45], [0, 13.5]]);
      k.turned("copper #7b7566", x, n, [[0.16, 12.6], [0.3, 12.2], [0.34, 11.8], [0.46, 11.5]].reverse(), 12);
      k.turned("stone #8f8670", x, n, [[1.5, 13.5], [1.46, 13.85], [1.28, 14.25], [0.95, 14.6], [0.5, 14.8], [0.12, 14.88], [0.1, 15.3], [0.16, 15.4], [0.05, 15.5], [0.04, 17]], 16); s.bar("gold #a98a4a", [x - 0.55, 16.7, -n - 0.5], [x + 0.35, 16.7, -n + 0.32], 0.05, 0.35); }
    return save(k, "castle-of-good-hope", "Castle of Good Hope", "r57263", at, "The plan and the heights of walls and houses are from the parts on OpenStreetMap, and no published height was found. The gateway, the bell tower (about 15 m to the top of its dome), windows, chimneys and colors are estimated from photos on Wikimedia Commons.");
  },

  /** A long front of honey-colored limestone on a granite base, with a portico, two end pavilions and a clock tower. */
  async hall() {
    const { at, parts } = G.hall, turn = -40.26, k = masonry(), { s } = k, STONE = "ashlar #d6bd93", TRIM = "stone #dfc9a2", GRANITE = "ashlar #8f8b84", SLATE = "slate #55585c", SASH = "paint #5b3a30", DOWN = -3;
    const c = cos((turn * PI) / 180), e = sin((turn * PI) / 180), own = (p) => ({ ...p, ring: ccw(p.ring.map(([x, y]) => [x * c + y * e, -x * e + y * c])) }), P = parts.map(own);
    const crown = (plan, y, rail) => { k.ledge(TRIM, plan, [[0.04, y - 1.75], [0.12, y - 1.7], [0.12, y - 1.35], [0.05, y - 1.3], [0.05, y - 0.7], [0.35, y - 0.55], [0.75, y - 0.4], [0.85, y - 0.05], [0, y]]); k.lid(LEAD, plan, y); for (const f of sides(plan)) { if (f.long < 2) continue; k.row(TRIM, f, -f.long / 2, f.long / 2, 0.7, 0.28, y - 0.85, y - 0.5, 0, 0.42); if (rail(f)) balusters(k, TRIM, f, -f.long / 2, f.long / 2, y, y + 1.3, -0.05); } };
    /** An arched window in a stone frame with a keystone. */
    const arched = (f, u, w, y0, y1, holes) => { holes.push(hole(u, w, y0, y1, { arch: true, deep: 0.45, side: TRIM, fill: sash(k, f, 2, 3, SASH, 0.09) })); k.hoop(TRIM, f, [u, y1 - w / 2], [[w / 2 + 0.36, 0], [w / 2 + 0.36, 0.14], [w / 2, 0.14], [w / 2, 0]], 16, 0, 0.5); k.block(TRIM, f, u - 0.2, u + 0.2, y1 - 0.1, y1 + 0.62, 0, 0.3); k.block(TRIM, f, u - w / 2 - 0.35, u + w / 2 + 0.35, y0 - 0.3, y0, 0, 0.3); };
    /** The long wings: two rows of arched windows with flat columns between them. */
    const wing = (f, u0, u1, n, low = DOWN) => {
      const w = (u1 - u0) / n, holes = []; for (let i = 0; i < n; i++) { const u = u0 + w * (i + 0.5); arched(f, u, 1.7, 3.1, 6.7, holes); arched(f, u, 1.75, 10.9, 14.5, holes); balusters(k, TRIM, f, u - 1.1, u + 1.1, 9.75, 10.6, 0.3, 2.2); }
      k.wall(STONE, f, u0, u1, 1.3, 17.28, 0, holes); k.block(GRANITE, f, u0, u1, low, 1.3, -0.2, 0.25);
      for (let i = 0; i <= n; i++) { const u = min(u1 - 0.6, max(u0 + 0.6, u0 + w * i)); k.block(GRANITE, f, u - 0.6, u + 0.6, 1.3, 8.9, 0, 0.3); k.block(TRIM, f, u - 0.42, u + 0.42, 10, 15, 0, 0.3); k.block(TRIM, f, u - 0.58, u + 0.58, 15, 15.5, 0, 0.42); }
      k.mould(TRIM, f, u0, u1, [[0, 8.8], [0.35, 9], [0.45, 9.45], [0.1, 9.65], [0, 9.65]]);
    };
    /** The end pavilions: granite corners two floors high, and a window with a gable on the third. */
    const pavilion = (f, u0, u1, n) => {
      const w = (u1 - u0) / n, holes = [];
      for (let i = 0; i < n; i++) { const u = u0 + w * (i + 0.5); holes.push(hole(u, 1.6, 1.9, 4.3, { deep: 0.4, side: TRIM, fill: sash(k, f, 2, 2, SASH, 0.09) })); k.block(TRIM, f, u - 1.05, u + 1.05, 4.35, 4.75, 0, 0.18); arched(f, u, 1.7, 5.9, 9, holes); holes.push(hole(u, 1.6, 11.3, 14.2, { deep: 0.4, side: TRIM, fill: sash(k, f, 2, 2, SASH, 0.09) })); for (const e of [-1, 1]) k.block(TRIM, f, u + e * 1.05 - 0.16, u + e * 1.05 + 0.16, 11, 14.3, 0, 0.3); if (i % 2 === 0) gable(k, TRIM, f, u - 1.4, u + 1.4, 14.35, 0.8, 0, 0.45); else k.block(TRIM, f, u - 1.4, u + 1.4, 14.35, 14.7, 0, 0.45); balusters(k, TRIM, f, u - 1.3, u + 1.3, 10.1, 11, 0.55, 2.6); }
      k.wall(STONE, f, u0, u1, 1.3, 17.28, 0, holes); k.block(GRANITE, f, u0, u1, DOWN, 1.3, -0.2, 0.3);
      for (let i = 0; i <= n; i++) { const u = min(u1 - 0.75, max(u0 + 0.75, u0 + w * i)); k.block(GRANITE, f, u - 0.75, u + 0.75, 1.3, 9.3, 0, 0.35); k.block(TRIM, f, u - 0.5, u + 0.5, 10, 15, 0, 0.28); k.block(TRIM, f, u - 0.66, u + 0.66, 15, 15.5, 0, 0.4); }
      k.mould(TRIM, f, u0, u1, [[0, 9.2], [0.4, 9.35], [0.5, 9.85], [0.1, 10], [0, 10]]);
    };
    const plain = (plan, y, rows, rail) => { for (const f of sides(plan)) { const n = f.long < 3 ? 0 : near(f.long / 4.1), w = f.long / (n || 1), holes = []; for (let i = 0; i < n; i++) for (const [a, b] of rows) arched(f, -f.long / 2 + w * (i + 0.5), 1.5, a, b, holes); k.wall(STONE, f, -f.long / 2, f.long / 2, DOWN, y, 0, holes); k.block(GRANITE, f, -f.long / 2, f.long / 2, DOWN, 1.3, 0, 0.2); } crown(plan, y, rail); };
    // The front: two pavilions, two wings, and the block behind them.
    const west = box(-40.7, -27.6, 2.9, 23.8), east = box(31.7, 44.7, -2.2, 24), wings = box(-27.6, 31.7, -2, 18.4);
    for (const plan of [west, east]) { for (const f of sides(plan)) pavilion(f, -f.long / 2, f.long / 2, f.long > 18 ? 4 : 2); crown(plan, 17.28, () => true); }
    { const f = sides(wings)[2], x = (u) => -(u - 2.05); wing(f, x(31.7), x(11.2), 5); wing(f, x(-7.1), x(-27.6), 5); const b = sides(wings)[0]; k.pane(STONE, b, -b.long / 2, b.long / 2, DOWN, 17.28, 0); crown(wings, 17.28, (g) => g === undefined || g.out[1] > 0.7); }
    for (const r of [[-39.9, -28.4, 3.7, 23], [32.5, 43.9, -1.4, 23.2]]) { hip(k, SLATE, r, 17.4, 25.28, 0.72); const [x0, x1, y0, y1] = r, x = (x0 + x1) / 2; for (const n of [y0 + 4.2, y1 - 4.2]) k.turned(LEAD, x, n, [[0.3, 24.9], [0.12, 25.6], [0.22, 25.9], [0.02, 27]], 8); s.bar(DARK, [x, 25.6, -(y0 + 4.2)], [x, 25.6, -(y1 - 4.2)], 0.08, 0.5); }
    for (const [x0, x1] of [[-28, -7.1], [11.2, 32]]) hip(k, SLATE, [x0, x1, 6.4, 16.7], 17.4, 22.6, 0.6);
    // Stone gables with side scrolls on the pavilions, chimneys on the wings, and stone vases along the front.
    for (const [plan, i, u] of [[west, 2, 0], [east, 2, 0], [west, 3, 0], [east, 1, 0]]) { const f = sides(plan)[i]; k.block(TRIM, f, u - 2.6, u + 2.6, 17.28, 19.3, -0.6, 0); const holes = [hole(u, 1.1, 19.6, 21.3, { deep: 0.3, fill: sash(k, f, 2, 2, SASH) })]; k.wall(TRIM, f, u - 1.7, u + 1.7, 19.3, 21.6, 0, holes); k.block(TRIM, f, u - 1.7, u + 1.7, 19.3, 21.6, -3.4, -0.32); gable(k, TRIM, f, u - 2, u + 2, 21.6, 1.1, -0.6, 0.2); for (const e of [-1, 1]) { k.slab(TRIM, f, e < 0 ? [[u - 2.6, 19.3], [u - 1.7, 19.3], [u - 1.7, 20.8]] : [[u + 1.7, 19.3], [u + 2.6, 19.3], [u + 1.7, 20.8]], -0.5, 0); } const [x, , z] = f.at(u, 0, -0.2); k.turned(TRIM, x, -z, [[0.25, 22.7], [0.16, 23], [0.34, 23.4], [0.05, 23.9]], 10); }
    for (const x of [-23.7, -19.6, -15.5, -11.5, 15, 19.3, 23.6, 28.8]) { s.box(TRIM, x, -15.9, 1.9, 3.5, 17.28, 19.68); s.box(TRIM, x, -15.7, 2.3, 4.4, 19.68, 19.95); for (const n of [14.6, 15.8, 17]) k.turned("paint #9c5f45", x, n, [[0.2, 19.95], [0.16, 20.5]], 8); }
    const vase = (x, n, y) => { k.square(TRIM, x, n, [[0.36, y], [0.36, y + 0.4]]); k.turned(TRIM, x, n, [[0.14, y + 0.4], [0.3, y + 0.8], [0.36, y + 1.05], [0.16, y + 1.2], [0.02, y + 1.5]], 10); };
    for (const [x, n] of [[-40.3, 23.4], [-28, 23.4], [-40.3, 3.3], [32.1, 23.6], [44.3, 23.6], [44.3, -1.8], [-24, 18.1], [-19.9, 18.1], [-15.8, 18.1], [-11.6, 18.1], [15.2, 18.1], [19.4, 18.1], [23.5, 18.1], [27.6, 18.1]]) vase(x, n, 18.55);
    // The portico: steps, a porch of dark granite columns, paired giant columns and a carved gable.
    { const X0 = -7.1, X1 = 11.2, m = 2.05, f = sides(box(X0, X1, 6, 18.6))[2], U = (x) => -(x - m), GR = "stone #6d5f5c";
      const holes = [], w = 3; for (const i of [-1, 0, 1]) { holes.push(hole(i * w, 1.9, 2, 8.2, { arch: true, deep: 0.8, side: TRIM, fill: (h, d) => { k.pane("paint #4a3029", f, h.u0, h.u1, h.y0, h.y1 - 1.1, d); k.pane(GLASS, f, h.u0, h.u1, h.y1 - 1.1, h.y1 - 0.02, d); } })); }
      for (const i of [-2, -1, 0, 1, 2]) { holes.push(hole(i * 2.35, 1.35, 10.9, 14, { deep: 0.4, side: TRIM, fill: sash(k, f, 2, 3, SASH, 0.08) })); k.hoop(TRIM, f, [i * 2.35, 15], [[0.62, 0], [0.62, 0.15], [0.42, 0.15], [0.42, 0.02]], 16); k.hoop(GLASS, f, [i * 2.35, 15], [[0.42, 0.03], [0.01, 0.03]], 16); }
      k.wall(STONE, f, -9.15, 9.15, DOWN, 16.36, 0, holes); for (const i of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) { const [x, , z] = f.at(i * 2.35, 0, 0.5); column(k, TRIM, x, -z, 10.8, 16.3, 0.3); }
      for (const [x, y] of [[X0, 1], [X1, -1]]) { const g = sides(box(X0, X1, 6, 21))[x === X1 ? 1 : 3]; k.pane(STONE, g, -7.5, 7.5, 16.3, 20.3, 0); void y; }
      s.box(TRIM, m, -23.9 + 1.9, 18.6, 4, DOWN, 0.9); s.box("stone #b9ab94", m, -22.5, 9.2, 3, 0.9, 2); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) s.box("stone #b9ab94", m + e * (5 + i * 0.5), -22.6, 0.52, 2.2, 0.8, 2 - i * 0.18); balusters(k, TRIM, sides(box(X0 - 1.6, X1 + 1.6, 20, 24.2))[2], -9.8, 9.8, 0.9, 1.9, 0, 3.3);
      for (const x of [6, 3.25, 0.5, -2.25]) { k.square(GRANITE, x, 23.85, [[0.55, DOWN], [0.55, 2.4]]); column(k, GR, x, 23.85, 2.4, 7.75, 0.37, TRIM); } s.box(TRIM, m - 0.2, -22.5, 9.5, 2.9, 7.74, 9.58);
      k.ledge(TRIM, box(-2.9, 6.6, 21, 23.9), [[0, 7.7], [0.1, 8.7], [0.45, 9.2], [0.45, 9.5], [0, 9.6]]); { const g = sides(box(-2.8, 6.5, 21, 23.8)); for (const i of [1, 2, 3]) balusters(k, TRIM, g[i], -g[i].long / 2, g[i].long / 2, 9.58, 10.77, 0); }
      for (const x of [10.65, 9.15, -5.25, -6.75]) { k.square(GRANITE, x, 21.2, [[0.78, DOWN], [0.78, 3.9], [0.85, 4], [0.85, 4.3]]); column(k, TRIM, x, 21.2, 4.3, 16.36, 0.52); }
      const top = box(X0 - 0.3, X1 + 0.3, 17, 21.8), g = sides(top)[2]; s.box(TRIM, m, -19.4, 18.7, 4.6, 16.36, 18.6); k.ledge(TRIM, top, [[0, 16.4], [0.08, 17.4], [0.08, 18.8], [0.45, 19.2], [0.8, 19.6], [0.9, 20.2], [0, 20.3]]); k.row(TRIM, g, -9.4, 9.4, 0.7, 0.3, 18.95, 19.4, 0, 0.5);
      gable(k, TRIM, g, -10, 10, 20.3, 3.7, -0.8, 0.75, "stone #cdb48a"); for (let i = 0; i < 15; i++) { const u = -6.3 + i * 0.9, t = 3.1 * (1 - abs(u) / 9.4); k.hoop("stone #dcc7a0", g, [u, 20.6 + t * 0.45], [[max(0.28, t * 0.3), 0.55], [max(0.2, t * 0.2), 0.8], [0.02, 0.86]], 9); }
      for (const [a, b, q] of [[-9.7, 0, 1], [0, 9.7, 0]]) { const y = (u) => 20.4 + 3.6 * (1 - abs(u) / 9.7), A = g.at(a, y(a), 0), B = g.at(b, y(b), 0), back = (p) => { const [x, h, z] = p; return [x, h, z + 11.5]; }; s.quad(SLATE, A, B, back(B), back(A)); void q; }
      for (const u of [-9.4, 0, 9.4]) { const [x, , z] = g.at(u, 0, -0.1); k.turned(TRIM, x, -z, [[0.32, u ? 20.4 : 24], [0.3, u ? 21 : 24.5], [0.42, u ? 21.5 : 25], [0.03, u ? 22.1 : 25.6]], 10); }
      for (const u of [-1.7, 0, 1.7]) s.bar(TRIM, g.at(u, 10.8, 1.8), g.at(u, 17.5, 2.6), 0.08); void U; }
    // Behind: the great hall with its high roof, lower rooms around it, and the back street's porch of columns.
    plain(box(-15, 34.4, -28.8, -1.6), 9.58, [[2, 4.2], [5.4, 8]], (f) => f.out[1] < -0.7); plain(box(-15, 34.4, -25.4, -5.6), 18.16, [[12, 15.6]], () => false); hip(k, SLATE, [-14.4, 33.8, -24.8, -6.2], 18.3, 23.1, 0.8);
    plain(box(-40, -14.9, -28.8, 2.9), 14.62, [[2, 4.6], [6, 9], [10, 12.6]], () => true); hip(k, SLATE, [-39.4, -15.5, -28.2, 2.4], 14.7, 19.73, 0.7);
    { const p = box(-43.9, -40, -16.7, -8); k.lid(TRIM, p, 7.2, true); k.ledge(TRIM, p, [[0, 7.2], [0.1, 8.4], [0.4, 8.8], [0.4, 9.2], [0, 9.4]]); k.lid(LEAD, p, 9.4); for (const n of [-9.2, -9.55 + 0.9, -12.1, -12.7, -15.2, -15.8]) { k.square(GRANITE, -43.05, n, [[0.36, DOWN], [0.36, 1.3]]); column(k, TRIM, -43.05, n, 1.3, 7.2, 0.24); } }
    // The tower: a square shaft, an open stage of columns, the clocks, and a stepped dome with a lantern.
    const T = 2, N = 2.15, sq = (r) => box(T - r, T + r, N - r, N + r);
    k.ledge(STONE, sq(5.1), [[0, 9], [0, 27.3], [0.15, 27.4], [0.5, 27.9], [0.55, 28.25], [0, 28.44]]); k.lid(TRIM, sq(5.1), 28.44);
    for (const f of sides(sq(5.1))) { for (const e of [-1, 1]) k.block(TRIM, f, e * 4.3 - 0.7, e * 4.3 + 0.7, 17.3, 27.3, 0, 0.18); k.block(TRIM, f, -5.1, 5.1, 24, 24.4, 0, 0.25); k.block("paint #5d4a3a", f, -0.7, 0.7, 25, 26.8, 0, 0.05); }
    for (const f of sides(sq(4.0))) { k.wall(STONE, f, -4, 4, 28.44, 38.2, 0, [hole(0, 2, 30.4, 36.2, { arch: true, deep: 0.7, side: TRIM, fill: (h, d) => { k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.02, d); for (let y = 30.8; y < 35; y += 0.5) k.block("paint #6a5644", f, -1, 1, y, y + 0.12, d, d + 0.25); } }), ...[-2.6, 2.6].map((u) => hole(u, 0.8, 30.6, 34.6, { arch: true, deep: 0.4, side: TRIM, fill: (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.02, d) }))]); balusters(k, TRIM, f, -4.2, 4.2, 28.44, 29.6, 0.8, 2.8); }
    for (const p of P.filter((q) => q.base === 28.44 && q.top > 35)) { const [x, n] = middle(p.ring); k.square(TRIM, x, n, [[0.42, 28.44], [0.42, 30.24]]); column(k, TRIM, x, n, 30.24, 37.7, 0.3); }
    for (const x of [-1, 1]) for (const y of [-1, 1]) { k.square(TRIM, T + x * 5.35, N + y * 5.2, [[0.75, 28.44], [0.75, 30.1], [0.85, 30.24]]); k.turned(TRIM, T + x * 5.35, N + y * 5.2, [[0.3, 30.24], [0.5, 30.9], [0.2, 31.4], [0.04, 32.6]], 10); }
    k.ledge(TRIM, sq(4.75), [[-0.2, 37.7], [0, 37.9], [0.05, 38.4], [0.4, 38.6], [0.45, 38.9], [-0.4, 38.95]]); k.lid(TRIM, sq(4.7), 37.75, true); k.lid(TRIM, sq(4.7), 38.95);
    for (const f of sides(sq(4.7))) balusters(k, TRIM, f, -4.7, 4.7, 38.95, 40.3, 0, 3.1);
    for (const f of sides(sq(3.7))) { k.pane(STONE, f, -3.7, 3.7, 38.95, 48.02, 0); for (const e of [-1, 1]) k.block(TRIM, f, e * 3 - 0.45, e * 3 + 0.45, 38.95, 46.4, 0, 0.3); k.block(TRIM, f, -3.8, 3.8, 46.4, 46.9, 0, 0.5); gable(k, TRIM, f, -3.3, 3.3, 46.9, 1.5, -0.3, 0.5); k.hoop(TRIM, f, [0, 43.6], [[2.2, 0], [2.2, 0.25], [1.75, 0.25], [1.75, 0]], 32); clock(k, f, 43.6, 1.6, 0.02); }
    for (const x of [-1, 1]) for (const y of [-1, 1]) k.turned(TRIM, T + x * 4.2, N + y * 4.2, [[0.4, 38.95], [0.45, 41], [0.55, 41.1], [0.3, 41.3], [0.42, 42], [0.05, 43.4]], 10);
    const oct = (r) => { const q = r / cos(PI / 8); return Array.from({ length: 8 }, (_, i) => { const a = (i * PI) / 4 + PI / 8; return [T + q * cos(a), N + q * sin(a)]; }); };
    k.ledge(TRIM, sq(3.7), [[0, 47.9], [0.35, 48.1], [0.35, 48.3], [-0.3, 48.4]]); k.lid(TRIM, sq(3.5), 48.4); k.ledge(STONE, oct(3.3), [[0, 48.3], [0, 49.2], [0.5, 49.3], [0.5, 49.6]]); k.ledge(LEAD, oct(3.8), [[0, 49.6], [-1, 50.2], [-1, 50.4], [-1.5, 51.2]]); k.ledge(LEAD, oct(2.3), [[0, 51.2], [0.05, 51.4], [-0.15, 52.4], [-0.55, 53.3], [-0.95, 53.9], [-1.1, 54.5]]); k.lid(LEAD, oct(1.2), 54.5);
    for (let i = 0; i < 8; i++) { const a = (i * PI) / 4 + PI / 8; s.box(TRIM, T + 0.75 * cos(a), -(N + 0.75 * sin(a)), 0.2, 0.2, 54.5, 56.4); } k.turned(DARK, T, N, [[0.45, 54.5], [0.45, 56.4]], 8); k.turned(TRIM, T, N, [[1.1, 56.4], [1.15, 56.65], [0.75, 57], [0.35, 57.8], [0.12, 58.3], [0.22, 58.5], [0.05, 58.7], [0.04, 59.61]], 12);
    k.turn(turn);
    return save(k, "city-hall", "Cape Town City Hall", "w1524822758", at, "The plan and all main heights, up to 59.6 m at the tip of the tower, are from the detailed parts on OpenStreetMap, and no other page with the height was found. Windows, columns, gables, the carving in the pediment and colors are estimated from photos on Wikimedia Commons. The back of the building is simpler, because few photos show it.");
  },

  /** A red tower with eight sides, a small stair wing, an iron balcony and a wooden clock house on its lead roof. */
  async clock() {
    const at = [-33.90648, 18.422163], facing = 17, k = masonry(), { s } = k, RED = "paint #c8382c", GRAY = "ashlar #a9aca3", FOOT = "stone #7e827c", TRIM = "paint #dcdcd2", IRON = "metal #362f2c", WOOD = "paint #6a4633", DOWN = -2.5;
    // Seen in its own axes, the stair wing points north.
    const W = 3.35, C = 1.7, body = [[-C, -W], [C, -W], [W, -C], [W, C], [C, W], [-C, W], [-W, C], [-W, -C]], wing = box(-2.1, 2.1, 1, 4.75);
    /** A zigzag band over the points of windows. */
    const zigzag = (f, us, w, y) => { const h = f.long / 2; let u = -h; for (const c of us) { const a = c - w / 2 - 0.12, b = c + w / 2 + 0.12; if (a > u) k.block(TRIM, f, u, a, y, y + 0.26, 0, 0.09); k.slab(TRIM, f, [[a - 0.02, y], [a + 0.28, y], [c, y + 0.62], [b - 0.28, y], [b + 0.02, y], [b, y + 0.26], [c, y + 0.98], [a, y + 0.26]], 0, 0.1); u = b; } if (h > u) k.block(TRIM, f, u, h, y, y + 0.26, 0, 0.09); };
    const pointed = (f, u, w, y0, y1, m = "paint #4b3128") => { const t = w * 0.62, p = (g) => [[u - w / 2 - g, y0 - g], [u + w / 2 + g, y0 - g], [u + w / 2 + g, y1 - t], [u, y1 + g * 1.3], [u - w / 2 - g, y1 - t]]; k.slab(m, f, p(0.07), 0, 0.05); k.slab(GLASS, f, p(-0.03), 0, 0.08); k.pane(m, f, u - w / 2, u + w / 2, (y0 + y1) / 2 - 0.05, (y0 + y1) / 2 + 0.05, 0.1); k.pane(m, f, u - 0.03, u + 0.03, y0, y1 - 0.1, 0.1); };
    const walls = (plan, parts) => { for (const f of sides(plan)) { const h = f.long / 2; k.block(FOOT, f, -h - 0.1, h + 0.1, DOWN, 1, -0.3, 0.16); k.pane(GRAY, f, -h, h, 1, 3.9, 0); k.block(TRIM, f, -h, h, 3.9, 4.15, -0.1, 0.1); k.pane(RED, f, -h, h, 4.15, 13, 0); parts(f, h); } k.ledge(TRIM, plan, [[0, 12.6], [0.14, 12.75], [0.14, 13.1], [0.42, 13.35]]); for (const f of sides(plan)) k.row(TRIM, f, -f.long / 2, f.long / 2, 0.42, 0.2, 12.85, 13.25, 0.1, 0.34); k.ledge(IRON, plan, [[0.42, 13.35], [0.55, 13.5], [0.55, 13.7], [0.4, 13.72]]); };
    walls(body, (f, h) => {
      const wide = h > 1.5, north = f.out[1] > 0.6; if (north && wide) return;
      if (wide) { k.pane(RED, f, -1.45, 1.45, 1, 3.5, 0.03); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) k.block(GRAY, f, e < 0 ? -1.7 : 1.7 - (i % 2 ? 0.45 : 0.75), e < 0 ? -1.7 + (i % 2 ? 0.45 : 0.75) : 1.7, 1 + i * 0.62, 1.6 + i * 0.62, 0, 0.07); k.slab(GRAY, f, [[-1, 1], [1, 1], [1, 2.2], [0, 3.7], [-1, 2.2]], 0, 0.12); pointed(f, 0, 1.15, 0.9, 3, "paint #3d2a24"); }
      const us = wide ? [-1.02, 0, 1.02] : [0]; for (const u of us) { pointed(f, u, 0.68, 5.3, 8.2); k.pane(GRAY, f, u - 0.42, u + 0.42, 4.15, 5.1, 0.04); k.hoop(IRON, f, [u, 4.62], [[0.17, 0.05], [0.01, 0.08]], 10); } zigzag(f, us, 0.72, 7.72);
      pointed(f, 0, 0.8, 9, 11.6); zigzag(f, [0], 0.86, 11.05);
    });
    walls(wing, (f, h) => {
      if (f.out[1] < -0.5) return; if (f.out[1] > 0.5) { pointed(f, 1, 0.95, 1.4, 3.3); pointed(f, -0.6, 1, 0, 3.4, WOOD); for (const u of [-0.85, 0.85]) { pointed(f, u, 0.55, 5.7, 7.6); pointed(f, u, 0.95, 9.4, 11.6); } zigzag(f, [-0.85, 0.85], 0.7, 7.15); zigzag(f, [-0.85, 0.85], 1, 11.05); k.block(TRIM, f, -h, h, 8.5, 8.85, 0, 0.1); return; }
      const out = h - 0.75; k.pane("paint #b23127", f, f.out[0] > 0 ? out - 0.55 : -out - 0.55, f.out[0] > 0 ? out + 0.55 : -out + 0.55, 5.2, 7.4, 0.03); zigzag(f, [], 1, 7.72); zigzag(f, [f.out[0] > 0 ? out : -out], 0.8, 11.05); pointed(f, f.out[0] > 0 ? out : -out, 0.75, 9, 11.6);
    });
    // The balcony runs around the tower and stops at the stair wing.
    const ring = (r) => { const q = r / cos(PI / 8); return Array.from({ length: 8 }, (_, i) => { const a = (i * PI) / 4 + PI / 8 - PI / 2 - PI / 4; return [q * cos(a), q * sin(a)]; }); }, outer = ring(4.7), rails = sides(outer).filter((f) => f.out[1] < 0.9);
    k.lid(WOOD, outer, 8.7, true); k.lid("paint #57504a", outer, 8.86); k.ledge(IRON, outer, [[0, 8.6], [0.06, 8.65], [0.06, 8.9], [0, 8.92]]);
    for (const f of rails) { const h = f.long / 2; for (const y of [9.02, 9.85]) k.block(IRON, f, -h, h, y, y + 0.06, -0.08, -0.02); const n = 5; for (let i = 0; i <= n; i++) { const u = -h + (2 * h * i) / n; k.block(IRON, f, max(-h, u - 0.03), min(h, u + 0.03), 8.9, 9.95, -0.09, -0.02); if (i < n) k.hoop(IRON, f, [u + h / n, 9.45], [[0.3, -0.06], [0.3, -0.03], [0.24, -0.03], [0.24, -0.06]], 10); } }
    for (const f of sides(body)) { if (f.out[1] > 0.9) continue; for (const u of f.long > 3 ? [-1.4, 0, 1.4] : [0]) { s.bar(IRON, f.at(u, 7.3, 0.05), f.at(u, 8.6, 1.2), 0.1); s.bar(IRON, f.at(u, 7.2, 0.06), f.at(u, 8.6, 0.06), 0.1); s.bar(IRON, f.at(u, 8.55, 0), f.at(u, 8.55, 1.3), 0.1, 0.12); } }
    // The lead roof sweeps up to a square neck, which carries the clock house.
    const square = [[-1, -1], [1, -1], [1, -1], [1, 1], [1, 1], [-1, 1], [-1, 1], [-1, -1]], roof = (t) => body.map(([x, y], i) => [x * 1.12 * (1 - t) + square[i][0] * 0.98 * t, y * 1.12 * (1 - t) + square[i][1] * 0.98 * t]);
    s.skin(LEAD, [[0, 13.72], [0.35, 14.35], [0.7, 15], [0.93, 15.6], [1, 16.1]].map(([t, y]) => lift(roof(t), y)), { cap: false }); { const top = [0, 16, -1], e = lift(grow(wing, 0.4), 13.72); s.quad(LEAD, e[1], e[2], [0.6, 15.1, -1.6], top); s.quad(LEAD, e[3], e[0], top, [-0.6, 15.1, -1.6]); s.quad(LEAD, e[2], e[3], [-0.6, 15.1, -1.6], [0.6, 15.1, -1.6]); }
    k.square(LEAD, 0, 0, [[0.98, 16], [0.98, 16.4], [1.12, 16.5]]); k.square(WOOD, 0, 0, [[1.1, 16.5], [1.1, 18.5]]);
    for (const f of sides(box(-1.1, 1.1, -1.1, 1.1))) { clock(k, f, 17.5, 0.82, 0.02, "lamp #f3f0e6"); for (const e of [-1, 1]) { k.block(WOOD, f, e * 1.02 - 0.1, e * 1.02 + 0.1, 16.5, 18.5, 0, 0.12); s.bar(WOOD, f.at(e * 1.45, 18.3, 0.35), f.at(0, 20, 0.35), 0.16, 0.2); } k.slab(WOOD, f, [[-1.25, 18.45], [1.25, 18.45], [0, 19.9]], -0.1, 0.12); }
    // Two crossing roofs with a gable over each clock.
    for (const t of [0, 1]) { const q = (x, y, z) => (t ? [z, y, -x] : [x, y, z]), R = "tile #8a7060"; for (const e of [-1, 1]) { const a = [q(e * 1.55, 18.2, 1.55), q(e * 1.55, 18.2, -1.55), q(0, 20.1, -1.55), q(0, 20.1, 1.55)]; s.quad(R, ...(e > 0 ? a : [...a].reverse())); s.quad(WOOD, ...(e > 0 ? [...a].reverse() : a)); } }
    for (const [x, n] of [[0, 1.5], [0, -1.5], [1.5, 0], [-1.5, 0]]) k.turned(IRON, x, n, [[0.06, 19.9], [0.09, 20.3], [0.02, 20.8]], 6); k.turned(IRON, 0, 0, [[0.09, 20], [0.06, 20.9], [0.13, 21], [0.03, 21.1], [0.03, 22.3]], 6); s.bar(IRON, [-0.4, 21.6, 0], [0.4, 21.6, 0], 0.05); s.bar(IRON, [0, 21.6, -0.4], [0, 21.6, 0.4], 0.05);
    // The white signal mast beside it.
    { const x = 0.6, n = 11; k.turned("paint #eceae4", x, n, [[0.26, DOWN], [0.2, 15], [0.14, 15.2], [0.07, 25]], 10); s.bar("paint #eceae4", [x - 3.6, 19.2, -n], [x + 3.6, 19.2, -n], 0.12); for (const e of [-1, 1]) s.bar(IRON, [x + e * 3.5, 19.2, -n], [x, 24, -n], 0.03); }
    k.turn(-facing);
    return save(k, "clock-tower", "V&A Waterfront Clock Tower", "w158441581", at, "The outline on OpenStreetMap is the balcony, 9.7 m wide. No published height was found, so the walls, the height of about 22 m to the tip, the clock house, the mast beside it and the colors are estimated from photos on Wikimedia Commons, with that width as the scale.");
  },

  /** A plain oval bowl: a pale outer skin with a wavy upper edge, a roof open in the middle, and rows of seats. It is a recent building, so nothing finer is drawn. */
  async stadium() {
    const at = [-33.90345, 18.411145], k = masonry(), { s } = k, SKIN = "paint #c9cac6", ROOF = "paint #d5d8d6", UNDER = "paint #a4a9a9", SEAT = "paint #9fa8b1", STONE = "concrete #aaa69c", GRASS = "paint #5f8746", STEEL = "metal #8d9292", n = 72;
    // Half the width and length of each ring as a share of the outline, and its height, which is greatest beside the long sides of the field.
    const ring = (w, l, y) => Array.from({ length: n }, (_, i) => { const a = (i * 2 * PI) / n; return [w * cos(a), typeof y === "function" ? y(cos(2 * a)) : y, -l * sin(a)]; });
    const band = (m, a, b) => a.forEach((p, i) => { const j = (i + 1) % n; s.quad(m, p, a[j], b[j], b[i]); }), inner = (m, a, b) => band(m, b, a);
    const rim = (c) => 44 + 6 * c, foot = ring(117, 128, -4), base = ring(117, 128, 7), waist = ring(130, 141, 20), top = ring(128, 139, rim), open = ring(54, 66, (c) => 36 + 5 * c), low = ring(54, 66, (c) => 33.5 + 5 * c);
    band(STONE, foot, base); band(SKIN, base, waist); band(SKIN, waist, top); band(ROOF, top, open); inner(STEEL, open, low); inner(UNDER, ring(126, 137, (c) => rim(c) - 2), low); inner(UNDER, ring(126, 137, 34), ring(126, 137, (c) => rim(c) - 2));
    const steps = [[44, 60, 1.2], [70, 84, 10], [74, 88, 14], [98, 110, 24], [102, 114, 28], [126, 137, 41]].map(([w, l, y]) => ring(w, l, y));
    for (let i = 0; i + 1 < steps.length; i++) inner(i % 2 ? STONE : SEAT, steps[i + 1], steps[i]);
    k.lid(GRASS, ring(45, 61, 0).map(([x, , z]) => [x, -z]), 1.2);
    for (let i = 0; i < n; i += 2) s.bar(STEEL, top[i].map((v, j) => v + (j === 1 ? 0.2 : 0)), open[i].map((v, j) => v + (j === 1 ? 0.2 : 0)), 0.5, 0.5);
    k.turn(12);
    return save(k, "dhl-stadium", "DHL Stadium", "w626140250", at, "A plain shape in place of the map's low open bowl. The oval is from OpenStreetMap. The height of 50 m and the 79 m span of the roof are from the stadium's own fact sheet for the Stormers. The curve of the skin, the wavy upper edge, the seats and the colors are estimated from openly licensed photos.");
  },

  /** A long green street front under a stepped edge, and a slim minaret with a brown dome. */
  async auwal() {
    const at = [-33.92233, 18.414954], turn = -41, k = masonry(), { s } = k, GREEN = "paint #8b8d70", WHITE = "paint #efece2", RED = "paint #8c3f2c", BROWN = "copper #6b5145", DOWN = -4;
    // In its own axes, the street front faces north. Its left end, seen from the street, is the low end of the hill.
    const X0 = -15.2, X1 = 15.2, N = 6.8, S = -6.4, plan = box(X0, X1, S, N), f = sides(plan)[2], h = f.long / 2, steps = [[-h, 9], [-h + 4.2, 8.55], [-h + 8.2, 8.1], [-h + 12.6, 7.6], [-h + 17, 7.1], [-h + 21.5, 6.6], [-h + 26, 6.2], [h, 6.2]], line = 5.7, slope = (u) => ((u + h) / (2 * h)) * 1.6;
    const holes = [], frame = (u, w, a, b) => { k.block(WHITE, f, u - w / 2 - 0.12, u + w / 2 + 0.12, b, b + 0.16, 0, 0.12); k.block(WHITE, f, u - w / 2 - 0.12, u + w / 2 + 0.12, a - 0.14, a, 0, 0.14); };
    for (const u of [-h + 1.8, -h + 4, -h + 6.1]) { holes.push(hole(u, 1.15, 1.9, 2.9, { deep: 0.2, fill: sash(k, f, 2, 2, RED) })); frame(u, 1.15, 1.9, 2.9); }
    holes.push(hole(-h + 8.4, 0.95, 0.35, 2.75, { deep: 0.25, fill: (q, d) => { k.pane(DARK, f, q.u0, q.u1, q.y0, q.y1, d); for (let i = 1; i < 5; i++) k.pane(WHITE, f, q.u0 + i * 0.19 - 0.02, q.u0 + i * 0.19 + 0.02, q.y0, q.y1, d + 0.05); } }));
    const door = -h + 12.7; holes.push(hole(door, 1.5, 0.6, 3.3, { arch: true, deep: 0.7, fill: (q, d) => { k.pane(DARK, f, q.u0, q.u1, q.y0, q.y1 - 0.02, d); for (let i = 1; i < 9; i++) k.pane("metal #4a4540", f, q.u0 + (i * 1.5) / 9 - 0.02, q.u0 + (i * 1.5) / 9 + 0.02, q.y0, 2.6, d + 0.3); } }));
    for (const [a, b, c, e] of [[-1.25, -0.95, 0.4, 3.75], [0.95, 1.25, 0.4, 3.75], [-1.35, 1.35, 3.6, 3.85]]) k.block(WHITE, f, door + a, door + b, c, e, 0, 0.14); k.slab("stone #cfc9ba", f, [[door - 0.55, 3.95], [door + 0.55, 3.95], [door + 0.55, 4.55], [door + 0.3, 4.85], [door - 0.3, 4.85], [door - 0.55, 4.55]], 0, 0.1);
    for (const u of [-h + 17, -h + 20.4, -h + 23.8, -h + 27.2]) { const y = slope(u); holes.push(hole(u, 1.1, 0.8 + y, 2.6 + y, { deep: 0.2, fill: sash(k, f, 3, 4, WHITE) })); frame(u, 1.1, 0.8 + y, 2.6 + y); for (const e of [-1, 1]) k.block(RED, f, u + e * 0.92 - 0.32, u + e * 0.92 + 0.32, 0.8 + y, 2.6 + y, 0.02, 0.09); }
    holes.push(hole(door, 0.55, 5.9, 7.2, { deep: 0.2, fill: sash(k, f, 1, 3, RED) }));
    k.wall(GREEN, f, -h, h, DOWN, line, 0, holes); for (let i = 0; i + 1 < steps.length; i++) { const [u, y] = steps[i], v = steps[i + 1][0]; k.wall(GREEN, f, u, v, line, y, 0, holes); k.block(GREEN, f, u, v, line, y, -0.35, -0.01); k.block(WHITE, f, u - 0.05, v + 0.05, y, y + 0.16, -0.42, 0.1); } k.block(WHITE, f, -h, h, line - 0.08, line + 0.08, 0, 0.07);
    for (const g of sides(plan)) if (g !== f && g.out[1] < 0.7) { const n = near(g.long / 4); k.wall(GREEN, g, -g.long / 2, g.long / 2, DOWN, 5.7, 0, Array.from({ length: n }, (_, i) => hole(-g.long / 2 + (g.long * (i + 0.5)) / n, 1, 2.6, 4.2, { deep: 0.2, fill: sash(k, g, 2, 3, WHITE) }))); k.block(WHITE, g, -g.long / 2, g.long / 2, 5.7, 5.85, -0.3, 0.08); }
    k.lid("metal #9a9d9c", plan, 5.6);
    // The minaret: a square foot, a balcony, then eight sides getting slimmer up to the dome.
    { const x = -door + 0.8, n = N - 3, oct = (r) => Array.from({ length: 8 }, (_, i) => { const a = (i * PI) / 4 + PI / 8; return [x + r * cos(a), n + r * sin(a)]; }), at2 = box(x - 1.45, x + 1.45, n - 1.45, n + 1.45);
      k.ledge(GREEN, at2, [[0, 5.5], [0, 9.7], [0.5, 9.95]]); k.ledge(WHITE, at2, [[0.5, 9.95], [0.55, 10], [0.55, 10.2], [0.5, 10.2]]); k.lid("stone #a39f93", grow(at2, 0.5), 10.2);
      for (const g of sides(grow(at2, 0.45))) { const w = g.long / 2; k.block(WHITE, g, -w, w, 11.05, 11.15, -0.08, 0); k.row(WHITE, g, -w, w, 0.24, 0.06, 10.2, 11.05, -0.07, -0.01); }
      k.ledge(GREEN, oct(1.35), [[0, 10.2], [-0.12, 13.4]]); k.ledge(WHITE, oct(1.23), [[0, 13.4], [0.35, 13.7], [0.38, 13.95], [0, 14]]); k.ledge(GREEN, oct(1.08), [[0, 14], [-0.05, 16]]); k.ledge(WHITE, oct(1.03), [[0, 15.9], [0.18, 16.05], [0.18, 16.25], [0, 16.3]]); k.lid(GREEN, oct(1.23), 14);
      sides(oct(1.28)).forEach((g, i) => { if (i % 2) return; k.slab(WHITE, g, [[-0.34, 11.6], [0.34, 11.6], [0.34, 12.75], [0, 13.15], [-0.34, 12.75]], -0.1, 0.05); k.slab(DARK, g, [[-0.24, 11.7], [0.24, 11.7], [0.24, 12.7], [0, 13], [-0.24, 12.7]], -0.1, 0.07); });
      sides(oct(1.05)).forEach((g) => k.slab(DARK, g, [[-0.14, 15.2], [0.14, 15.2], [0.14, 15.6], [-0.14, 15.6]], -0.1, 0.03));
      k.turned(BROWN, x, n, [[1.02, 16.3], [1.2, 16.6], [1.24, 16.95], [1.1, 17.35], [0.75, 17.7], [0.32, 17.95], [0.1, 18.15], [0.04, 18.9]], 20); }
    k.turn(turn);
    return save(k, "auwal-mosque", "Auwal Mosque", "w885400249", at, "The outline is from OpenStreetMap. No published height was found, so the stepped wall of about 9 m, the minaret of about 18 m to the top of its dome, windows and colors are estimated from photos on Wikimedia Commons. The sides away from Dorp Street are simpler, because no open photo shows them.");
  },
};
for (const [name, go] of Object.entries(draw)) if (!only || only === name) await go();
