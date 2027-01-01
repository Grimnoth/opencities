// Draws Bruges' landmarks: the Belfry with its market halls, the Provincial Court, the Church of Our Lady, St. Salvator's Cathedral, the Kruispoort and the Sint-Janshuismolen windmill.
//   node site/scripts/art/bruges.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as belfry, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Plans come from OpenStreetMap, and the heights of roofs, parapets and towers from Flanders' 1 m surface model of 2013 to 2015. Windows, ornaments and colors are estimated from openly licensed photos, which LESSONS.md of the place lists.
// Each building has axes of its own: x along one side and y a quarter turn to the left of it, in meters from `at`. It is turned into place at the end.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/be/bruges", import.meta.url).pathname, { PI, cos, sin, max, round: near } = Math;
const CREDIT = "OpenStreetMap contributors, with heights of Digitaal Hoogtemodel Vlaanderen II (Bron: Digitaal Vlaanderen)", page = (id) => `https://www.openstreetmap.org/${id[0] === "w" ? "way" : "relation"}/${id.slice(1)}`;

async function save(k, id, name, building, at, turn, notes, o = {}) {
  k.turn(turn);
  notes = `Drawn in code by site/scripts/art/bruges.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`;
  fs.writeFileSync(file, k.save());
  let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
  console.log(`${id}: ${near(n)} triangles, ${high.toFixed(1)} m tall`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, name, building, at, by: "trxphxle", credit: CREDIT, source: page(building), license: "ODbL-1.0", ...o, notes }, console.log);
}

const GLASS = "glass #353d45", DARK = "stone #2c2a28", SLATE = "slate #555b63", IRON = "metal #2f3234", LEAD = "metal #8d958f";
/** An eight-sided plan around a spot, `r` meters from its middle to each side. A side faces every way that a square's would. */
const eight = (x, y, r, turn = 22.5) => Array.from({ length: 8 }, (_, i) => { const a = ((turn + i * 45) * PI) / 180, l = r / cos(PI / 8); return [x + l * cos(a), y + l * sin(a)]; });
const circle = (x, y, r, n = 24) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [x + r * cos(a), y + r * sin(a)]; });
const hole = (u, w, y0, y1, o) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.4, ...o });
/** A Gothic window: dark glass behind stone bars, with a pointed top. */
const gothic = (k, f, u, w, y0, y1, bars = 2, color = "stone #c9bea6", o = {}) => hole(u, w, y0, y1, { arch: true, rise: w * 0.85, ...o, fill: (h, d) => {
  k.pane(o.glass ?? GLASS, f, h.u0, h.u1, h.y0, h.y1 - 0.05, d);
  for (let i = 1; i < bars; i++) { const v = h.u0 + (w * i) / bars; k.pane(color, f, v - 0.07, v + 0.07, h.y0, h.y1 - w * 0.55, d + 0.05); }
  for (let y = h.y0 + 2; y < h.y1 - w; y += 2) k.pane(color, f, h.u0, h.u1, y - 0.05, y + 0.05, d + 0.05);
} });
/** Walls around a plan. `windows(f, i)` gives the openings of each side. */
function around(k, m, plan, y0, y1, windows = () => []) { sides(plan).forEach((f, i) => k.wall(m, f, -f.long / 2, f.long / 2, y0, y1, 0, windows(f, i))); }
/** A roof along x with its ridge in the middle. `west` and `east` say how far each end slopes back, 0 for a gable, which gets a wall. */
function ridged(k, m, wall, [x0, x1, y0, y1], eaves, ridge, { west = 0, east = 0, over = 0.3 } = {}) {
  const mid = (y0 + y1) / 2, a = x0 + west, b = x1 - east, p = (x, y, h) => [x, h, -y], drop = (over * (ridge - eaves)) / (mid - y0), { s } = k;
  s.quad(m, p(x0, y0 - over, eaves - drop), p(x1, y0 - over, eaves - drop), p(b, mid, ridge), p(a, mid, ridge));
  s.quad(m, p(x1, y1 + over, eaves - drop), p(x0, y1 + over, eaves - drop), p(a, mid, ridge), p(b, mid, ridge));
  if (west) s.tri(m, p(x0, y1, eaves), p(x0, y0, eaves), p(a, mid, ridge)); else s.tri(wall, p(x0, y1, eaves), p(x0, y0, eaves), p(x0, mid, ridge));
  if (east) s.tri(m, p(x1, y0, eaves), p(x1, y1, eaves), p(b, mid, ridge)); else s.tri(wall, p(x1, y0, eaves), p(x1, y1, eaves), p(x1, mid, ridge));
}
/** A steep pointed roof over a plan. */
const point = (k, m, plan, y0, y1, [x, y] = plan.reduce(([a, b], [c, d]) => [a + c / plan.length, b + d / plan.length], [0, 0])) => plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length]; k.s.tri(m, [a[0], y0, -a[1]], [b[0], y0, -b[1]], [x, y1, -y]); });
/** Teeth along the top of a wall. */
function teeth(k, m, plan, y0, y1, pitch, wide, thick = 0.4) { for (const f of sides(plan)) if (f.long > pitch * 0.8) k.row(m, f, -f.long / 2, f.long / 2, pitch, wide, y0, y1, -thick, 0); }
/** A pinnacle: a slim shaft and a tall point with small leaves on its edges. */
function pinnacle(k, m, cap, x, y, r, y0, y1, y2, leaves = 4) {
  k.s.skin(m, [y0, y1].map((h) => lift(eight(x, y, r), h)), { cap: true });
  k.s.skin(cap, [[r * 1.25, y1], [r * 1.25, y1 + 0.25], [r * 0.95, y1 + 0.4], [0.06, y2]].map(([q, h]) => lift(eight(x, y, q), h)), { cap: true });
  for (let i = 1; i <= leaves; i++) { const t = i / (leaves + 1), h = y1 + 0.4 + (y2 - y1 - 0.4) * t, q = r * 0.95 * (1 - t) + 0.1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.s.box(cap, x + a * q, -(y + b * q), 0.2, 0.2, h, h + 0.22); }
  k.s.box(cap, x, -y, 0.34, 0.34, y2 - 0.35, y2 - 0.05);
}

const ALL = {
  // The Belfry on the Markt. x runs along its front, and the front looks along +y.
  async belfry() {
    const k = masonry(), { s } = k, BRICK = "brick #8f7663", PALE = "stone #aa9c86", STONE = "stone #b8ac96", RED = "brick #8b6250";
    // The four wings of the halls around their court. The two outlines have matching corners.
    const outer = [[-19.2, 9.6], [-23, -75.4], [-0.3, -70.2], [18.7, -65.7], [24, 9.6]], inner = [[-7.2, -9.1], [-9.1, -57.1], [-2, -55.5], [6.3, -53.7], [9.4, -9.1]], ridge = outer.map(([x, y], i) => [(x + inner[i][0]) / 2, i === 0 || i === 4 ? 1.6 : (y + inner[i][1]) / 2]);
    const E = 13.6, R = 21.4, X = 2.55, Y = 2.5;
    sides(outer).forEach((f, i) => {
      const front = i === 4, n = front ? 0 : near(f.long / 6.2), list = [];
      for (let j = 0; j < n; j++) { const u = -f.long / 2 + (f.long / n) * (j + 0.5); list.push(gothic(k, f, u, 2.4, 6.6, 11.4, 2, STONE), hole(u, 2.6, 0.3, 4.6, { arch: true, rise: 1.3, deep: 0.5, fill: (h, d) => k.pane(j % 3 ? GLASS : "wood #3b2b25", f, h.u0, h.u1, h.y0, h.y1 - 0.05, d) })); }
      // The front has six tall niches on each side of the tower.
      if (front) list.push(hole(-(X - 2.4), 3.8, 0, 5.2, { arch: true, rise: 1.9, deep: 1.4, fill: (h, d) => k.pane("wood #2e2622", f, h.u0, h.u1, h.y0, h.y1 - 0.05, d) }), gothic(k, f, -(X - 2.4), 2, 6.6, 11.8, 2, STONE), ...[-5, 5].map((u) => gothic(k, f, u - (X - 2.4), 1.7, 6.6, 11.6, 2, STONE)));
      if (front) for (const [a, b] of [[-f.long / 2, 2.4 - 9.9], [2.4 + 4.7, f.long / 2]]) { const m = near((b - a) / 2.9); for (let j = 0; j < m; j++) { const u = a + ((b - a) / m) * (j + 0.5); list.push(gothic(k, f, u, 1.7, 6.4, 11.6, 2, STONE), hole(u, 1.7, 1, 4.6, { arch: true, rise: 0.85, fill: (h, d) => { k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1 - 0.05, d); k.pane("wood #6e2a24", f, h.u0, h.u1, h.y0, h.y0 + 0.9, d + 0.06); } })); } }
      k.wall(front ? RED : BRICK, f, -f.long / 2, f.long / 2, 0, E, 0, list);
      k.block(STONE, f, -f.long / 2, f.long / 2, 5.4, 5.7, 0, 0.16);
      // A parapet with teeth hides the gutter toward the square.
      k.block(front ? RED : BRICK, f, -f.long / 2, f.long / 2, E, E + (front ? 1 : 0.5), -0.45, 0.12);
      if (front) k.row(RED, f, -f.long / 2, f.long / 2, 1.7, 0.95, E + 1, E + 1.8, -0.4, 0.12);
    });
    const up = (p, y) => [p[0], y, -p[1]];
    outer.forEach((a, i) => {
      const j = (i + 1) % 5, inset = grow(outer, -0.4);
      s.quad(SLATE, up(inset[i], E), up(inset[j], E), up(ridge[j], R), up(ridge[i], R));
      s.quad(SLATE, up(inner[j], E - 0.4), up(inner[i], E - 0.4), up(ridge[i], R), up(ridge[j], R));
      s.quad(BRICK, up(inner[j], 0), up(inner[i], 0), up(inner[i], E - 0.4), up(inner[j], E - 0.4));
    });
    // Small round towers at the ends of the front.
    for (const x of [-19, 23.8]) { s.skin(RED, [[0.4, 8], [1.15, 9.6], [1.15, 16.4]].map(([r, y]) => lift(eight(x, 9.4, r), y))); teeth(k, RED, eight(x, 9.4, 1.2), 16.4, 17.1, 0.9, 0.55); }

    // The tower. Its lower stage carries a gallery on corbels at 24 m.
    const low = box(X - 7.15, X + 7.15, Y - 7.1, Y + 7.1), G = 24.4;
    // The front of the halls runs across its foot, so its own front starts at their parapet.
    sides(low).forEach((f, i) => k.wall(BRICK, f, -f.long / 2, f.long / 2, i === 2 ? E : 0, G, 0, [hole(0, 2.4, 15.3, 17, { fill: (h, d) => k.pane("wood #8a3a2a", f, h.u0, h.u1, h.y0, h.y1, d) }), ...[-3.6, 3.6].map((u) => gothic(k, f, u, 1.5, 15.2, 17.6, 2, STONE)), gothic(k, f, 0, 1.6, 19.2, 22, 2, STONE, { glass: "wood #8a3a2a" })]));
    const gallery = grow(low, 0.85);
    for (const f of sides(low)) for (let i = 0; i < 8; i++) { const u = -7.15 + 1.79 * (i + 0.5); k.slab(STONE, f, [[u - 0.18, 23.2], [u + 0.18, 23.2], [u + 0.18, 24.6], [u - 0.18, 24.6]], 0, 0.75); }
    k.ledge(BRICK, low, [[0, G - 0.2], [0.85, G + 0.6]]);
    around(k, BRICK, gallery, G + 0.6, 28.7, (f) => Array.from({ length: 6 }, (_, i) => hole((i - 2.5) * 2.25, 1.6, 25.8, 28, { arch: true, rise: 0.8, deep: 0.55, fill: (h, d) => { k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.04, d); k.block(STONE, f, (h.u0 + h.u1) / 2 - 0.1, (h.u0 + h.u1) / 2 + 0.1, h.y0, h.y1 - 0.75, d, d + 0.3); } })));
    k.lid(LEAD, gallery, 28.7); teeth(k, BRICK, gallery, 28.7, 29.6, 1.55, 0.85);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = X + a * 7.35, y = Y + b * 7.3; s.skin(BRICK, [[0.5, 22.4], [1.45, 24.4], [1.45, 32.2]].map(([r, h]) => lift(eight(x, y, r), h))); teeth(k, BRICK, eight(x, y, 1.5), 32.2, 33, 1.1, 0.7); s.box(IRON, x, -y, 0.1, 0.1, 33, 36.4); }

    // The second stage, with a pair of tall openings on every side, up to a pierced balustrade.
    const mid = box(X - 6.05, X + 6.05, Y - 6, Y + 6), T = 47.2;
    around(k, BRICK, mid, 28.7, T, (f, i) => [gothic(k, f, -1.55, 2.3, 38.6, 45.2, 3, STONE, { glass: DARK, deep: 0.7 }), gothic(k, f, 1.55, 2.3, 38.6, 45.2, 3, STONE, { glass: DARK, deep: 0.7 }), ...(i === 2 ? [] : [-3.6, -1.2, 1.2, 3.6].map((u) => hole(u, 1.5, 31.6, 36.4, { arch: true, rise: 0.75, deep: 0.25, fill: (h, d) => k.pane(PALE, f, h.u0, h.u1, h.y0, h.y1 - 0.04, d) })))]);
    k.ledge(STONE, mid, [[0, 37.4], [0.16, 37.5], [0.16, 37.7], [0, 37.8]]);
    // A round shield over the Markt.
    { const f = sides(mid)[2]; k.hoop(STONE, f, [0, 34.4], [[1.75, 0.02], [1.7, 0.25], [1.35, 0.25], [1.3, 0.1]], 24); k.hoop("paint #4f7a6b", f, [0, 34.4], [[1.32, 0.12], [0.01, 0.12]], 24); k.hoop("gold #b28a3c", f, [0, 34.4], [[0.6, 0.18], [0.01, 0.18]], 12); }
    k.ledge(STONE, mid, [[0, T - 0.3], [0.35, T], [0.35, T + 0.3]]); k.lid(LEAD, grow(mid, 0.3), T + 0.3);
    around(k, STONE, grow(mid, 0.25), T + 0.3, 50.1, (f) => Array.from({ length: 7 }, (_, i) => hole((i - 3) * 1.38, 0.86, T + 0.9, 49.6, { arch: true, rise: 0.6, deep: 0.3, fill: (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.04, d) })));
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = X + a * 6.05, y = Y + b * 6; s.skin(BRICK, [[0.5, 43.4], [1.25, 45.4], [1.25, 54]].map(([r, h]) => lift(eight(x, y, r), h))); pinnacle(k, BRICK, STONE, x, y, 1, 54, 54.6, 62.4, 6); }

    // The eight-sided lantern. The clock hangs on four of its sides.
    const top = eight(X, Y, 5), P = 77.6, CORNER = 0;
    around(k, PALE, top, 47, P, (f) => [hole(0, 1.75, 67.2, 73.8, { arch: true, rise: 1.5, deep: 1, fill: (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.05, d) }), hole(0, 1.75, 61, 66.2, { deep: 0.4, fill: (h, d) => { k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, d); k.block(STONE, f, -0.08, 0.08, h.y0, h.y1, d, d + 0.15); k.block(STONE, f, h.u0, h.u1, 63.6, 63.8, d, d + 0.15); } })]);
    sides(top).forEach((f, i) => {
      for (const e of [-1, 1]) k.block(STONE, f, e * (f.long / 2) - 0.42 * (e > 0 ? 1 : 0), e * (f.long / 2) + 0.42 * (e < 0 ? 1 : 0), 47, P, 0, 0.28);
      k.block(STONE, f, -1.5, 1.5, 66.5, 66.8, 0, 0.22);
      if (i % 2 === CORNER) k.block(STONE, f, -0.35, 0.35, 47.4, 55, 0, 0.8);
      else { k.hoop("metal #1d2836", f, [0, 61.2], [[2.15, 0.34], [0.01, 0.34]], 32); k.hoop("gold #c9a14c", f, [0, 61.2], [[2.18, 0.3], [2.18, 0.42], [2.04, 0.42]], 32); for (let q = 0; q < 12; q++) { const a = (q * PI) / 6, u = cos(a) * 1.72, y = 61.2 + sin(a) * 1.72; k.slab("gold #c9a14c", f, [[u - 0.1, y - 0.2], [u + 0.1, y - 0.2], [u + 0.1, y + 0.2], [u - 0.1, y + 0.2]], 0.35, 0.4); } k.slab("gold #c9a14c", f, [[-0.09, 60.8], [0.09, 60.8], [0.05, 62.7], [-0.05, 62.7]], 0.35, 0.42); k.slab("gold #c9a14c", f, [[-0.3, 61.1], [1.2, 61.5], [1.18, 61.65], [-0.32, 61.28]], 0.35, 0.42); }
    });
    k.ledge(STONE, top, [[0, P - 0.5], [0.55, P], [0.55, P + 0.3]]); k.lid(LEAD, grow(top, 0.5), P + 0.3);
    around(k, STONE, grow(top, 0.45), P + 0.3, 79.7, (f) => Array.from({ length: 4 }, (_, i) => hole((i - 1.5) * 1, 0.6, P + 0.6, 79.4, { arch: true, rise: 0.3, deep: 0.25, fill: (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.03, d) })));
    teeth(k, STONE, grow(top, 0.45), 79.7, 80.4, 0.75, 0.4, 0.25);
    for (const [x, y] of grow(top, 0.35)) pinnacle(k, STONE, STONE, x, y, 0.36, P, 80.4, 83, 2);
    await save(k, "belfry", "Belfry of Bruges", "r206668", [51.2082, 3.22478], 37.6, "The outline is OpenStreetMap's. Roofs, parapets and the three stages of the tower are measured in the surface model: the gutters at 13 m, the ridge at 21 m, the galleries at 29 and 50 m, and the top at 80 to 81 m. The tips of the pinnacles bring it to the 83 m that the city's museums give. The clock, openings and colors are estimated from openly licensed photos.", { replaces: ["w182727710"] });
  },

  // The Provincial Court on the Markt. x runs along its front from left to right, and the front looks along -y.
  async "provincial-court"() {
    const k = masonry(), { s } = k, STONE = "stone #b9ae96", TRIM = "stone #c7bca4", RED = "wood #8b2f2b", BRICK = "brick #8f6a55", p = (x, y, h) => [x, h, -y];
    const A = -21.8, B = -10.4, C = 6.4, D = 21.8, MID = -2.2, LOW = 17.5, HIGH = 22.6;
    /** A window with stone bars, red frames and a small point of stone over it. */
    const lancet = (f, u, w, y0, y1) => {
      k.slab(TRIM, f, [[u - w / 2 - 0.22, y1 - 1.1], [u - w / 2, y1 - 1.1], [u, y1 + 0.12], [u + w / 2, y1 - 1.1], [u + w / 2 + 0.22, y1 - 1.1], [u, y1 + 0.75]], 0, 0.18);
      return hole(u, w, y0, y1, { arch: true, rise: w * 0.85, fill: (h, d) => { k.pane(RED, f, h.u0, h.u1, h.y0, h.y1 - w * 0.9, d); const m = (h.y0 + h.y1 - w * 0.9) / 2; for (const [a, b] of [[u - w / 2 + 0.12, u - 0.1], [u + 0.1, u + w / 2 - 0.12]]) for (const [c, e] of [[h.y0 + 0.15, m - 0.1], [m + 0.1, h.y1 - w * 0.9 - 0.1]]) k.pane(GLASS, f, a, b, c, e, d + 0.04); k.pane(GLASS, f, h.u0, h.u1, h.y1 - w * 0.9, h.y1 - 0.05, d); k.pane(TRIM, f, u - 0.06, u + 0.06, h.y0, h.y1 - 0.5, d + 0.07); k.pane(TRIM, f, h.u0, h.u1, h.y1 - w * 0.9 - 0.1, h.y1 - w * 0.9 + 0.08, d + 0.07); } });
    };
    const square = (f, u, w, y0, y1) => hole(u, w, y0, y1, { fill: (h, d) => { k.pane(RED, f, h.u0, h.u1, h.y0, h.y1, d); for (const e of [-1, 1]) for (const [c, g] of [[h.y0 + 0.12, h.y0 + (y1 - y0) * 0.6], [h.y0 + (y1 - y0) * 0.6 + 0.15, h.y1 - 0.12]]) k.pane(GLASS, f, u + e * w / 4 - w / 5, u + e * w / 4 + w / 5, c, g, d + 0.04); } });
    /** A pierced parapet: two rails with small stones between them. */
    const parapet = (f, u0, u1, y) => { k.block(TRIM, f, u0, u1, y - 0.35, y + 0.15, -0.3, 0.3); k.row(TRIM, f, u0, u1, 0.62, 0.3, y + 0.15, y + 1, -0.12, 0.12); k.block(TRIM, f, u0, u1, y + 1, y + 1.25, -0.2, 0.2); };
    /** A gable of its own above the parapet, with a window and three points. */
    const gable = (f, u, w, y0, y1, y2, d) => {
      k.slab(STONE, f, [[u - w / 2, y0], [u + w / 2, y0], [u + w / 2, y1], [u, y2], [u - w / 2, y1]], d - 0.5, d);
      s.quad(SLATE, f.at(u - w / 2, y1 - 0.1, d - 0.1), f.at(u, y2 - 0.2, d - 0.1), f.at(u, y2 - 0.2, d - 5), f.at(u - w / 2, y1 - 0.1, d - 5)); s.quad(SLATE, f.at(u, y2 - 0.2, d - 0.1), f.at(u + w / 2, y1 - 0.1, d - 0.1), f.at(u + w / 2, y1 - 0.1, d - 5), f.at(u, y2 - 0.2, d - 5));
      for (const e of [-1, 1]) s.quad(STONE, ...(e > 0 ? [f.at(u + w / 2, y0, d), f.at(u + w / 2, y0, d - 5), f.at(u + w / 2, y1, d - 5), f.at(u + w / 2, y1, d)] : [f.at(u - w / 2, y0, d - 5), f.at(u - w / 2, y0, d), f.at(u - w / 2, y1, d), f.at(u - w / 2, y1, d - 5)]));
      const [x, , z] = f.at(u, 0, d - 0.25); pinnacle(k, STONE, TRIM, x, -z, 0.16, y2 - 0.6, y2, y2 + 2, 2); for (const e of [-1, 1]) { const [a, , b] = f.at(u + e * (w / 2 + 0.15), 0, d - 0.1); pinnacle(k, STONE, TRIM, a, -b, 0.26, y0, y1 + 0.6, y1 + 3, 3); }
    };
    // The wing along the square, with the taller part in its middle and three rows of windows there.
    const [front, east, back, west] = sides(box(A, D, 0, 12.7));
    const u = (x) => x - (A + D) / 2;
    const wing = [-19.6, -16.4, -13, 8.6, 11.9], tall = [-7.6, 2.9];
    const door = hole(u(MID), 2.7, 1.2, 6.8, { arch: true, rise: 1.9, deep: 0.8, fill: (h, d) => k.pane("wood #4a2f27", front, h.u0, h.u1, h.y0, h.y1 - 0.05, d) }), gate = hole(u(17.2), 3.1, 0, 4.9, { arch: true, rise: 1.7, deep: 0.9, fill: (h, d) => k.pane("wood #3a332e", front, h.u0, h.u1, h.y0, h.y1 - 0.05, d) });
    const rows = [...wing.flatMap((x) => [square(front, u(x), 1.5, 1.8, 5.9), lancet(front, u(x), 1.7, 7.9, 13.2)]), ...[15.5, 19].map((x) => lancet(front, u(x), 1.7, 8.3, 13.4)), ...tall.flatMap((x) => [square(front, u(x), 1.6, 1.8, 6.2), lancet(front, u(x), 1.8, 8.4, 14), square(front, u(x), 1.6, 17.8, 21.4)]), door, gate, lancet(front, u(MID), 3, 8.4, 14.7), hole(u(14.4), 0.9, 0, 3, { deep: 0.5, fill: (h, d) => k.pane("wood #3a332e", front, h.u0, h.u1, h.y0, h.y1, d) })];
    k.wall(STONE, front, u(A), u(B), 0, LOW, 0, rows); k.wall(STONE, front, u(B), u(C), 0, HIGH, 0, [...rows, gothic(k, front, u(MID), 2.4, 17.4, 22.5, 3, TRIM)]); k.wall(STONE, front, u(C), u(D), 0, LOW, 0, rows);
    for (const x of [...wing, ...tall]) { k.block(TRIM, front, u(x) - 0.8, u(x) + 0.8, 6.3, 7.7, 0, 0.07); k.row(STONE, front, u(x) - 0.7, u(x) + 0.7, 0.45, 0.16, 6.5, 7.5, 0.07, 0.12); }
    for (const x of [15.5, 19]) k.block(TRIM, front, u(x) - 0.95, u(x) + 0.95, 6.4, 8.1, 0, 0.18);
    k.slab(TRIM, front, [[u(MID) - 1.75, 5], [u(MID) - 1.35, 5], [u(MID), 6.95], [u(MID) + 1.35, 5], [u(MID) + 1.75, 5], [u(MID), 7.9]], 0, 0.35); k.slab(TRIM, front, [[u(17.2) - 2, 3.2], [u(17.2) - 1.55, 3.2], [u(17.2), 5], [u(17.2) + 1.55, 3.2], [u(17.2) + 2, 3.2], [u(17.2), 6]], 0, 0.3);
    // The steps up to the door.
    for (let i = 0; i < 6; i++) k.block("stone #a9a294", front, u(MID) - 2.8 - (5 - i) * 0.3, u(MID) + 2.8 + (5 - i) * 0.3, i ? i * 0.2 : -0.3, (i + 1) * 0.2, 0, 3.4 - i * 0.35);
    k.block("stone #a9a294", front, u(A), u(MID) - 2.8, -0.3, 1.1, 0, 0.12); k.block("stone #a9a294", front, u(MID) + 2.8, u(14.4) - 0.6, -0.3, 1.1, 0, 0.12);
    for (const [a, b, y] of [[A, B, LOW], [B, C, HIGH], [C, D, LOW]]) parapet(front, u(a), u(b), y);
    for (const f of [east, west]) { k.wall(STONE, f, -f.long / 2, f.long / 2, 0, LOW, 0); k.slab(BRICK, f, [[-f.long / 2, LOW], [f.long / 2, LOW], [f === east ? -0.2 : 0.2, 26.6]], -0.4, 0); }
    k.wall(BRICK, back, -back.long / 2, back.long / 2, 0, LOW, 0, Array.from({ length: 5 }, (_, i) => square(back, -20 + i * 1.7, 1, 6, 9)));
    const EAVE = LOW + 0.1; k.lid(LEAD, box(A, D, 0, 0.7), LOW + 0.05); k.lid(LEAD, box(B, C, 0, 11.4), HIGH - 0.02); s.quad(SLATE, p(A, 0.6, EAVE), p(D, 0.6, EAVE), p(D, 6.2, 26.7), p(A, 6.2, 26.7)); s.quad(SLATE, p(D, 12.9, LOW - 0.2), p(A, 12.9, LOW - 0.2), p(A, 6.2, 26.7), p(D, 6.2, 26.7));
    // The tall middle, under a steep roof that ends in a railing.
    const foot = box(B, C, 0.6, 11.4), crown = box(-4.1, -0.3, 5.2, 6.8);
    for (const f of [sides(box(B, C, 0, 11.4))[1], sides(box(B, C, 0, 11.4))[3]]) { k.wall(STONE, f, -f.long / 2, f.long / 2, LOW - 0.3, HIGH, 0); parapet(f, -f.long / 2, f.long / 2, HIGH); }
    k.wall(STONE, sides(box(B, C, 0, 11.4))[2], -8.4, 8.4, LOW - 0.3, HIGH, 0);
    s.skin(SLATE, [lift(foot, HIGH), lift(crown, 36.4)], { cap: true }); for (const f of sides(crown)) { k.row(IRON, f, -f.long / 2, f.long / 2, 0.45, 0.09, 36.4, 37.4, -0.05, 0.05); k.block(IRON, f, -f.long / 2, f.long / 2, 37.3, 37.45, -0.05, 0.05); }
    for (const x of [-4.1, -0.3]) s.box(IRON, x, -6, 0.1, 0.1, 36.4, 40);
    // Small red windows in the slates.
    const hatch = (x, y, h, size = 1) => { const f = sides(box(x - size / 2, x + size / 2, y, y + 1))[0]; k.slab(RED, f, [[-0.5 * size, h], [0.5 * size, h], [0.5 * size, h + 1.1 * size], [0, h + 2 * size], [-0.5 * size, h + 1.1 * size]], -1.6 * size, 0); };
    const on = (y) => EAVE + ((y - 0.6) * (26.7 - EAVE)) / 5.6, up = (y) => HIGH + ((y - 0.6) * (36.4 - HIGH)) / 4.6;
    for (const x of [-19.6, -13, 8.4, 11, 17, 19.2]) hatch(x, 0.9, on(0.9), 1.1); for (const x of [-18.6, -13.8, 9.6, 14.6, 18]) hatch(x, 3.4, on(3.4) - 0.2, 0.7); for (const x of [-7.6, 3.2]) hatch(x, 1, up(1) - 0.2, 1.1); for (const [x, y] of [[-5.6, 2.4], [1.2, 2.4], [-3.4, 3.8], [-1, 3.8]]) hatch(x, y, up(y) - 0.4, 0.7);
    gable(front, u(-16.2), 2.6, LOW + 0.2, 21.2, 23.4, -0.1); gable(front, u(13.2), 3.2, LOW + 0.2, 21.6, 24.2, -0.1); gable(front, u(MID), 4, HIGH - 0.2, 24.6, 28.4, 0.12);
    for (const [x, y0, y1, w] of [[-16.2, 18.8, 21, 1.4], [13.2, 18.8, 21.4, 1.8]]) { for (const e of [-1, 1]) k.pane(GLASS, front, u(x) + e * w / 4 - w / 5, u(x) + e * w / 4 + w / 5, y0, y1, -0.06); }
    k.hoop(TRIM, front, [u(MID), 25.4], [[1.1, 0.14], [1, 0.3], [0.7, 0.3], [0.65, 0.14]], 16); k.s.box("gold #c39b45", MID, -0.1, 0.35, 0.35, 30.2, 31.6);
    // Four eight-sided turrets on brackets, each with a pierced ring and a tall point.
    for (const [x, low, ring, tip] of [[A + 0.9, 14, 21.8, 29.6], [B, 15.8, 27.2, 36.4], [C - 0.3, 15.8, 27.2, 36.4], [D - 0.9, 14, 21.8, 29.6]]) {
      s.skin(STONE, [[0.3, low], [1.2, low + 1.5], [1.2, ring - 0.4], [1.5, ring], [1.5, ring + 0.2]].map(([r, h]) => lift(eight(x, 0.1, r), h)), { cap: true });
      for (const f of sides(eight(x, 0.1, 1.45))) { k.row(TRIM, f, -f.long / 2, f.long / 2, 0.4, 0.2, ring + 0.2, ring + 1, -0.1, 0.05); k.block(TRIM, f, -f.long / 2, f.long / 2, ring + 1, ring + 1.2, -0.12, 0.08); }
      for (const f of sides(eight(x, 0.1, 1.2))) k.pane(DARK, f, -0.12, 0.12, ring - 4, ring - 2.6, 0.02);
      pinnacle(k, STONE, TRIM, x, 0.1, 0.92, ring, ring + 1.4, tip, 7);
    }
    // The long wing behind it and its lower sides.
    const BACK = 40.8;
    for (const f of sides(box(-17.2, 13, 12.7, BACK))) if (f.long > 1) k.wall(BRICK, f, -f.long / 2, f.long / 2, 0, 13.4, 0, Array.from({ length: near(f.long / 4) }, (_, i) => square(f, -f.long / 2 + 2 + i * ((f.long - 4) / (near(f.long / 4) - 1)), 1.5, 5, 9)));
    for (const [x0, x1, a, b] of [[-17.2, B, 13.4, 13.4], [C, 13, 13.4, 13.4]]) s.quad(LEAD, p(x0, 12.7, a), p(x1, 12.7, b), p(x1, BACK, b), p(x0, BACK, a));
    for (const i of [1, 3]) { const f = sides(box(B, C, 11, BACK))[i]; k.wall(BRICK, f, -f.long / 2, f.long / 2, 13.2, 20, 0, Array.from({ length: 6 }, (_, j) => square(f, -f.long / 2 + 4 + j * 4.6, 1.8, 15, 18.6))); }
    { const f = sides(box(B, C, 11, BACK))[2]; k.slab(BRICK, f, [[-8.4, 13.2], [8.4, 13.2], [8.4, 20], [0, 30.4], [-8.4, 20]], -0.4, 0); }
    s.quad(SLATE, p(B - 0.3, BACK - 0.3, 19.7), p(B - 0.3, 8, 19.7), p(-2, 8, 30.3), p(-2, BACK - 0.3, 30.3)); s.quad(SLATE, p(C + 0.3, 8, 19.7), p(C + 0.3, BACK - 0.3, 19.7), p(-2, BACK - 0.3, 30.3), p(-2, 8, 30.3));
    // The staircase tower in the corner, and the chimneys.
    const stair = [[C, 12.2], [13.4, 12.2], [15, 13.3], [15, 17.9], [13, 19.4], [C, 19.4]]; around(k, BRICK, stair, 0, 19); point(k, SLATE, grow(stair, 0.3), 18.8, 34.5, [10.4, 15.6]);
    for (const [x, y, h] of [[-21, 6.6, 32], [-10.2, 6.4, 32.6], [21, 6.4, 33]]) { s.box(BRICK, x, -y, 1.5, 1.2, 20, h - 3); s.skin(STONE, [[0.62, h - 3], [0.55, h - 2.4], [0.5, h - 0.3], [0.62, h]].map(([r, t]) => lift(eight(x, y, r), t)), { cap: true }); }
    await save(k, "provincial-court", "Provincial Court", "w221397599", [51.208891, 3.22497], -77.4, "The outline is OpenStreetMap's. The ridges at 27, 30 and 36 m, the parapets, the gables' places, the turrets and the staircase tower are measured in the surface model. The windows, ornaments, the tips of the four turrets and all colors are estimated from openly licensed photos. The sides and the back are simple guesses.");
  },

  // The Church of Our Lady. x runs along the nave to its east end, and y to its north side with the tower.
  async "our-lady"() {
    const k = masonry(), { s } = k, BRICK = "brick #a18a6e", GRAY = "stone #9d9a90", STONE = "stone #b8ad97", RED = "brick #92745a";
    const tall = (f, w, y0, y1, pitch, bars = 3, color = STONE) => { const n = max(1, near((f.long - 1) / pitch)); return f.long < w + 1.4 ? [] : Array.from({ length: n }, (_, i) => gothic(k, f, -f.long / 2 + (f.long / n) * (i + 0.5), w, y0, y1, bars, color)); };
    /** Stones that hold a wall up, between its windows. */
    const props = (f, m, pitch, y1, out = 1) => { const n = near((f.long - 1) / pitch); for (let i = 0; i <= n; i++) { const u = -f.long / 2 + (f.long / n) * i; k.block(m, f, u - 0.4, u + 0.4, 0, y1 - 2.5, 0, out); s.quad(m, f.at(u - 0.4, y1 - 2.5, out), f.at(u + 0.4, y1 - 2.5, out), f.at(u + 0.4, y1, 0), f.at(u - 0.4, y1, 0)); } };
    // The tall middle nave and choir, up to 31 m.
    const nave = [[-29.3, -13], [31.5, -13], [36, -9.6], [36, -4.6], [31.5, -1], [-29.3, -1]];
    around(k, GRAY, nave, 0, 23, (f, i) => (i === 5 ? [gothic(k, f, 0, 4.6, 8.5, 20, 4, STONE), hole(-1.1, 1.6, 0.2, 5.4, { arch: true, rise: 1.4, deep: 0.8, fill: (h, d) => k.pane("wood #4a2f27", f, h.u0, h.u1, h.y0, h.y1 - 0.05, d) }), hole(1.1, 1.6, 0.2, 5.4, { arch: true, rise: 1.4, deep: 0.8, fill: (h, d) => k.pane("wood #4a2f27", f, h.u0, h.u1, h.y0, h.y1 - 0.05, d) })] : i === 0 || i === 4 ? tall(f, 2.3, 16, 21.6, 5.2) : [gothic(k, f, 0, 2.2, 15, 21.6, 2, STONE)]));
    k.ledge(STONE, nave, [[0, 22.6], [0.35, 22.9], [0.35, 23.2], [0, 23.2]]);
    ridged(k, SLATE, GRAY, [-29.3, 31.5, -13, -1], 23.1, 31.2);
    { const p = (q, y) => [q[0], y, -q[1]], tip = [31.5, 31.2, 7]; for (const i of [1, 2, 3]) s.tri(SLATE, p(nave[i], 23.1), p(nave[i + 1], 23.1), tip); }
    // Its two round stair towers on the west front.
    for (const y of [-13.2, -0.9]) { const x = -30.2; k.turned(GRAY, x, y, [[1.75, 0], [1.75, 27.5], [1.95, 27.8], [1.95, 28.3]], 12); k.turned(SLATE, x, y, [[1.95, 28.3], [0.05, 34.2]], 12); for (const h of [8, 14.5, 21]) k.turned(STONE, x, y, [[1.75, h - 0.15], [1.9, h], [1.75, h + 0.15]], 12); }
    // The side aisles under lean-to roofs.
    for (const [y0, y1] of [[-19, -13], [-1, 5]]) { const p = (x, y, h) => [x, h, -y]; s.quad(LEAD.replace("metal", "slate"), p(-29, y0, y0 < -5 ? 12.4 : 14.2), p(29, y0, y0 < -5 ? 12.4 : 14.2), p(29, y1, y0 < -5 ? 14.2 : 12.4), p(-29, y1, y0 < -5 ? 14.2 : 12.4)); }
    // The outer aisles, each with a steep roof and a gable to the west.
    const south = box(-29.2, 17, -31, -19), north = box(-35, -3, 5, 18.7);
    around(k, GRAY, south, 0, 14.2, (f, i) => (i === 0 ? tall(f, 2.7, 4.2, 12.6, 6.5) : i === 3 ? [gothic(k, f, 0, 3.4, 5.4, 13.4, 3, STONE)] : []));
    ridged(k, SLATE, GRAY, [-29.2, 17, -31, -19], 14.2, 21.3); props(sides(south)[0], GRAY, 6.5, 12.5);
    around(k, BRICK, north, 0, 13.6, (f, i) => (i === 2 ? tall(f, 2.6, 4.4, 12.2, 6.2) : i === 3 ? [hole(0, 2.9, 0.2, 6, { arch: true, rise: 2.2, deep: 0.9, fill: (h, d) => k.pane("stone #8f8878", f, h.u0, h.u1, h.y0, h.y1 - 0.05, d) }), gothic(k, f, 0, 2.6, 8, 12.4, 2, STONE)] : []));
    ridged(k, SLATE, BRICK, [-35, -3, 5, 18.7], 13.6, 22);
    { const f = sides(north)[3]; for (const u of [-1.4, 1.4]) { k.pane("paint #96332c", f, u - 0.45, u + 0.45, 15, 17.2, 0.06); } props(sides(north)[2], BRICK, 6.2, 12); }
    // The ring of chapels around the choir, one storey high.
    const ring = [[17, -30.5], [28.7, -31], [28.8, -26.4], [34.2, -25.5], [38, -20.3], [41.8, -16.6], [43.6, -11.1], [45.8, -7], [43.3, -2.1], [41.5, 2.9], [36.6, 4.5], [32.2, 7.1], [28.6, 11.6], [12, 11.6], [12, 5], [17, 5]];
    around(k, GRAY, ring, 0, 12, (f) => tall(f, 2, 4.2, 10.6, 5.6, 2)); k.ledge(STONE, ring, [[0, 11.7], [0.3, 11.9], [0.3, 12.5], [0, 12.5]]);
    { const inner = [[17, -19], [28, -19], [29, -17], [31, -15], [33, -13], [35, -11.5], [36, -9.6], [36.2, -7], [36, -4.6], [35, -2.6], [33, -1], [31, 0], [28, 5], [12, 5], [12, 4.9], [17, 4.9]], p = (q, y) => [q[0], y, -q[1]]; ring.forEach((a, i) => { const j = (i + 1) % ring.length; s.quad(SLATE, p(a, 12.3), p(ring[j], 12.3), p(inner[j], 14.2), p(inner[i], 14.2)); }); k.lid(SLATE, box(12, 36, -19, 5), 13.9); }
    // The south chapels have small gables of their own.
    for (const x of [20, 26]) ridged(k, SLATE, GRAY, [x - 3, x + 3, -30.6, -19], 12.4, 15.8, { west: 2.9, east: 2.9 });
    // A chapel in the corner east of the tower, and the porch north of it.
    around(k, BRICK, box(9, 19.6, 11.6, 18), 0, 13.2, (f, i) => (i === 2 ? tall(f, 2, 4.4, 11.6, 5) : [])); ridged(k, SLATE, BRICK, [9, 19.6, 11.6, 18], 13.2, 19.6, { east: 3 });
    const porch = box(-3.4, 7.3, 19, 27); around(k, BRICK, porch, 0, 10.6, (f, i) => (i === 2 ? [gothic(k, f, 0, 4.4, 0.3, 8.6, 1, STONE, { glass: DARK, deep: 1.6 })] : i === 0 ? [] : [gothic(k, f, 0, 2.6, 4, 9, 2, STONE)])); k.lid(LEAD, porch, 10.6); teeth(k, BRICK, porch, 10.6, 11.6, 1.6, 0.9);
    for (const x of [-3, 6.9]) { s.skin(BRICK, [0, 13].map((h) => lift(eight(x, 26.6, 0.8), h))); s.skin(SLATE, [[0.95, 13], [0.04, 16.6]].map(([r, h]) => lift(eight(x, 26.6, r), h))); }

    // The tower: a brick shaft with stepped supports on its corners, tall niches, and a spire of brick on top.
    const X = 3.3, Y = 12.9, STEPS = [[0, 24, 6.6, 1.95], [24, 46, 6.35, 1.6], [46, 63, 6.1, 1.15], [63, 72.4, 5.85, 0.7]];
    for (const [y0, y1, r, out] of STEPS) {
      const plan = box(X - r, X + r, Y - r, Y + r);
      around(k, BRICK, plan, y0, y1 + 0.4, (f) => [-1.65, 1.65].map((u) => hole(u, 1.9, y0 + 1.5, y1 - 1.1, { arch: true, rise: 1.1, deep: 0.45, fill: (h, d) => { k.pane("brick #927b61", f, h.u0, h.u1, h.y0, h.y1 - 0.05, d); if (y0 > 60) k.pane(DARK, f, h.u0 + 0.45, h.u1 - 0.45, h.y0 + 0.6, h.y1 - 1, d + 0.03); else if (y0 > 40) k.pane(DARK, f, u - 0.35, u + 0.35, y1 - 6, y1 - 3.4, d + 0.03); } })));
      // Each corner has one support on both of its sides, with a slope where it steps in.
      for (const f of sides(plan)) for (const e of [-1, 1]) { const a = e < 0 ? -r - out * 0.35 : r - 1.7, b = e < 0 ? -r + 1.7 : r + out * 0.35, q = max(0.15, out - 0.45); k.block(BRICK, f, a, b, y0, y1 - 1.2, -0.5, out); s.quad(STONE, f.at(a, y1 - 1.2, out), f.at(b, y1 - 1.2, out), f.at(b, y1 + 0.6, q), f.at(a, y1 + 0.6, q)); for (const u of [a, b]) { const t = [f.at(u, y1 - 1.2, 0), f.at(u, y1 - 1.2, out), f.at(u, y1 + 0.6, q), f.at(u, y1 + 0.6, 0)]; s.quad(BRICK, ...(u === a ? [...t].reverse() : t)); } }
      k.ledge(STONE, plan, [[0, y1 - 0.1], [0.22, y1 + 0.1], [0, y1 + 0.4]]);
    }
    const crown = box(X - 6, X + 6, Y - 6, Y + 6); k.ledge(STONE, crown, [[-0.2, 72], [0.45, 72.8], [0.45, 73.2]]); k.lid(LEAD, grow(crown, 0.4), 73.2);
    for (const f of sides(grow(crown, 0.3))) { k.block("metal #55606b", f, -f.long / 2, f.long / 2, 74.5, 74.7, -0.12, 0); k.row("metal #55606b", f, -f.long / 2, f.long / 2, 0.5, 0.1, 73.2, 74.5, -0.1, 0); }
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pinnacle(k, RED, STONE, X + a * 5.35, Y + b * 5.35, 0.95, 72.8, 79, 85.2, 5);
    const at = (r, y) => lift(eight(X, Y, r), y), wide = (y) => 4.35 * (1 - (y - 73.2) / 43.5) + 0.1;
    s.skin(RED, [73.2, 78, 84, 90, 96, 101].map((y) => at(wide(y), y)), { cap: false });
    // Pale stone edges with leaves run up its corners, and a small crown sits near the top.
    for (let i = 0; i < 8; i++) for (let y = 74; y < 101; y += 1.8) { const [x, n] = eight(X, Y, wide(y) + 0.06)[i]; s.box(STONE, x, -n, 0.34, 0.34, y, y + 0.55); }
    for (const [i, f] of sides(eight(X, Y, wide(76))).entries()) if (i % 2 === 0) k.block(STONE, f, -0.6, 0.6, 74, 77.6, -0.3, 0.35);
    s.skin(STONE, [[wide(101) + 0.1, 101], [wide(101) + 0.65, 101.6], [wide(101) + 0.65, 102.4], [wide(102), 102.4], [0.35, 111.8], [0.5, 112.2], [0.1, 113.6]].map(([r, y]) => at(r, y)));
    for (let i = 0; i < 8; i += 2) for (let y = 103.5; y < 111; y += 1.6) { const [x, n] = eight(X, Y, wide(y) * 0.9 + 0.06)[i]; s.box(STONE, x, -n, 0.26, 0.26, y, y + 0.4); }
    s.box(IRON, X, -Y, 0.12, 0.12, 113.4, 115.5); s.bar(IRON, [X - 0.6, 114.7, -Y], [X + 0.6, 114.7, -Y], 0.12);
    await save(k, "our-lady", "Church of Our Lady", "w92235134", [51.20469, 3.22437], 23, "The outline is OpenStreetMap's. Ridges, gutters, the four steps of the tower and its corner turrets are measured in the surface model, which shows the spire up to 114 m. The cross brings it to 115.5 m, and the city's visitor page says 115 m. The windows, supports, porch and colors are estimated from openly licensed photos.", { replaces: ["w901606485"] });
  },

  // St. Salvator's Cathedral. x runs along the nave to its east end, and y to its north side.
  async salvator() {
    const k = masonry(), { s } = k, BRICK = "brick #a78d6c", STONE = "stone #b9ad95", PALE = "stone #aaa48f";
    const tall = (f, w, y0, y1, pitch, bars = 3) => { const n = max(1, near((f.long - 1) / pitch)); return f.long < w + 1.2 ? [] : Array.from({ length: n }, (_, i) => gothic(k, f, -f.long / 2 + (f.long / n) * (i + 0.5), w, y0, y1, bars, STONE)); };
    // Aisles with a roof of their own on each side, then the ring of five chapels around the choir.
    const aisles = box(-34.6, 31, -17, 17), M = -0.4; around(k, BRICK, aisles, 0, 14.6, (f, i) => (i % 2 ? [] : tall(f, 2.8, 4.6, 13, 5.6)));
    for (const e of [-1, 1]) { ridged(k, SLATE, BRICK, e < 0 ? [-34.6, 31, -17, -9] : [-34.6, 31, 9, 17], 14.6, 19); const p = (x, y, h) => [x, h, -e * y], q = [p(-34.6, 9.2, 14.7), p(31, 9.2, 14.7), p(31, 6.9, 16), p(-34.6, 6.9, 16)]; s.quad(LEAD, ...(e < 0 ? q : [...q].reverse())); const f = sides(aisles)[e < 0 ? 0 : 2]; k.block(STONE, f, -f.long / 2, f.long / 2, 14, 14.6, -0.3, 0.25); for (let i = 0; i <= 12; i++) { const u = -f.long / 2 + 0.5 + (i * (f.long - 1)) / 12; k.block(BRICK, f, u - 0.4, u + 0.4, 0, 12.6, 0, 0.9); } }
    const C = [31, M], base = Array.from({ length: 9 }, (_, i) => { const a = -PI / 2 + (i / 8) * PI; return [C[0] + 13.5 * cos(a), C[1] + 15.4 * sin(a)]; }); around(k, BRICK, base, 0, 14.8); s.skin(SLATE, [lift(base, 14.8), lift(base.map(([x, y]) => [C[0] + (x - C[0]) * 0.35, C[1] + (y - C[1]) * 0.44]), 17.4)]);
    for (const [x, y] of [[32.2, 17.3], [41.5, 10.1], [45.2, -0.6], [42.7, -12.3], [33.2, -18.6]]) { const plan = eight(x, y, 4.5, 22.5 + (Math.atan2(y - M, x - C[0]) * 180) / PI); around(k, BRICK, plan, 0, 14.6, (f) => tall(f, 1.8, 4.6, 12.6, 9, 2)); k.ledge(STONE, plan, [[0, 14.2], [0.3, 14.4], [0.3, 14.9]]); point(k, SLATE, grow(plan, 0.2), 14.8, 22.6); }
    // The tall nave, transept and choir.
    const N = 6.9, nave = [[-34.6, M - N], [28, M - N], [32, M - 4.4], [33.6, M], [32, M + 4.4], [28, M + N], [-34.6, M + N]];
    around(k, BRICK, nave, 13, 28.2, (f, i) => (i === 6 ? [] : i === 0 || i === 5 ? tall(f, 2.8, 19.4, 26.8, 5.6) : [gothic(k, f, 0, 2.2, 19.4, 26.8, 2, STONE)])); k.ledge(STONE, nave, [[0, 27.7], [0.3, 27.9], [0.3, 28.3]]);
    ridged(k, SLATE, BRICK, [-34.6, 28, M - N, M + N], 28.2, 36.8); { const p = (q, y) => [q[0], y, -q[1]], tip = [28, 36.8, -M]; for (let i = 1; i < 5; i++) s.tri(SLATE, p(nave[i], 28.2), p(nave[i + 1], 28.2), tip); }
    const cross = box(-7.2, 7.2, -25.2, 24.6); around(k, BRICK, cross, 0, 28.2, (f, i) => (i % 2 ? tall(f, 2.2, 19.4, 26.4, 6, 2) : [gothic(k, f, 0, 5.8, 10, 25, 5, STONE), hole(0, 3.2, 0.2, 6.4, { arch: true, rise: 2.4, deep: 1, fill: (h, d) => k.pane("wood #57291f", f, h.u0, h.u1, h.y0, h.y1 - 0.05, d) })]));
    { const p = (x, y, h) => [x, h, -y], [y0, y1] = [-25.2, 24.6]; s.quad(SLATE, p(7.5, y0, 27.9), p(7.5, y1, 27.9), p(0, y1, 36.8), p(0, y0, 36.8)); s.quad(SLATE, p(-7.5, y1, 27.9), p(-7.5, y0, 27.9), p(0, y0, 36.8), p(0, y1, 36.8)); s.tri(BRICK, p(-7.2, y0, 28.2), p(7.2, y0, 28.2), p(0, y0, 36.8)); s.tri(BRICK, p(7.2, y1, 28.2), p(-7.2, y1, 28.2), p(0, y1, 36.8)); for (const x of [-7, 7]) for (const y of [y0, y1]) { s.box(BRICK, x, -y, 1.9, 1.9, 0, 30); s.skin(SLATE, [[1, 30], [0.05, 33]].map(([r, h]) => lift(box(x - r, x + r, y - r, y + r), h))); } }
    // The tower at the west end: plain brick below, round arches and small turrets above.
    const X = -40.4, W = 6.1, plan = (r) => box(X - r, X + r, -r, r);
    around(k, BRICK, plan(W), 0, 41, (f, i) => [...(i === 3 ? [gothic(k, f, 0, 3.4, 9, 17, 3, STONE), hole(0, 3, 0.2, 6, { arch: true, rise: 2.2, deep: 1, fill: (h, d) => k.pane("wood #4a2f27", f, h.u0, h.u1, h.y0, h.y1 - 0.05, d) })] : []), ...[-3.1, 0, 3.1].map((u) => hole(u, 1.9, 27, 38.4, { arch: true, rise: 0.95, deep: 0.35, fill: (h, d) => k.pane("brick #977e60", f, h.u0, h.u1, h.y0, h.y1 - 0.05, d) }))]);
    for (const f of sides(plan(W))) for (const e of [-1, 1]) for (const [y1, out] of [[24, 1.7], [38, 1.1]]) { const u = e * (W - 0.75); k.block(BRICK, f, u - 0.85, u + 0.85, 0, y1, 0, out); s.quad(STONE, f.at(u - 0.85, y1, out), f.at(u + 0.85, y1, out), f.at(u + 0.85, y1 + 1.8, 0), f.at(u - 0.85, y1 + 1.8, 0)); }
    k.ledge(STONE, plan(W), [[0, 40.6], [0.3, 41], [0.3, 41.5], [-0.2, 41.7]]);
    around(k, BRICK, plan(5.9), 41, 54, (f) => [-2.3, 0, 2.3].map((u) => hole(u, 1.5, 43.4, 51.6, { arch: true, rise: 0.75, deep: 0.8, fill: (h, d) => { k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.05, d); for (let y = h.y0 + 0.8; y < h.y1 - 1; y += 1) k.block(PALE, f, h.u0, h.u1, y, y + 0.12, d, d + 0.35); } })));
    k.ledge(STONE, plan(5.9), [[0, 53.6], [0.35, 54], [0.35, 54.5], [0, 54.7]]);
    around(k, PALE, plan(5.8), 54, 58.6, (f) => Array.from({ length: 7 }, (_, i) => hole((i - 3) * 1.45, 0.95, 55.2, 57.8, { arch: true, rise: 0.48, deep: 0.5, fill: (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.04, d) }))); k.ledge(STONE, plan(5.8), [[0, 58.3], [0.3, 58.6], [0.3, 59], [-0.4, 59.1]]); k.lid(LEAD, plan(5.7), 59);
    around(k, PALE, plan(4.7), 59, 66.4, (f) => [-1.7, 0, 1.7].map((u) => hole(u, 1.15, 60.6, 64.8, { arch: true, rise: 0.58, deep: 0.6, fill: (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.04, d) }))); k.ledge(STONE, plan(4.7), [[0, 66], [0.3, 66.4], [0.3, 66.9]]);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = X + a * 4.9, y = b * 4.9; s.skin(PALE, [[1.25, 55], [1.25, 63.6]].map(([r, h]) => lift(eight(x, y, r), h))); s.skin(PALE, [[0.95, 63.6], [0.95, 69.8]].map(([r, h]) => lift(eight(X + a * 4.1, b * 4.1, r), h))); s.skin(SLATE, [[1.1, 69.8], [0.05, 73]].map(([r, h]) => lift(eight(X + a * 4.1, b * 4.1, r), h))); s.skin(SLATE, [[1.35, 63.6], [0.6, 65.4]].map(([r, h]) => lift(eight(x, y, r), h))); }
    s.skin(SLATE, [[4.4, 66.8], [0.12, 78]].map(([r, h]) => lift(plan(r), h))); s.box(IRON, X, 0, 0.12, 0.12, 77.6, 79);
    await save(k, "salvator", "St. Salvator's Cathedral", "r13261411", SALVATOR.at, SALVATOR.turn, "The outline is OpenStreetMap's. The crossed roofs with their ridge at 37 m, the chapels at 22 m and the stages of the tower are measured in the surface model. The tip of the tower follows the 79 m on OpenStreetMap. Windows, turrets and colors are estimated from openly licensed photos.", { replaces: ["w227767489"] });
  },

  // The Kruispoort. x runs through the gate and out of the city, and y to its north tower.
  async kruispoort() {
    const k = masonry(), { s } = k, STONE = "stone #c3baa3", OLD = "stone #aaa18c", RED = "paint #a5302a";
    // Two round towers on the moat's side.
    for (const y of [7.35, -7.4]) {
      const plan = circle(1.7, y, 5.6, 28); around(k, STONE, plan, -1, 11.8, (f, i) => (i % 7 === 3 ? [hole(0, 0.5, 5, 6.4, { deep: 0.4, fill: (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1, d) })] : []));
      k.ledge(STONE, plan, [[0, 11.4], [0.35, 11.8], [0.35, 12.5], [0, 12.6]]); s.skin("slate #6d6f6c", [lift(plan, 12.55), lift(circle(1.7, y, 1, 28), 13.3)]);
      k.ledge(OLD, plan, [[0.25, -1], [0.25, 1], [0, 1.3]]);
    }
    // The block between and behind them, with the passage through it.
    const x0 = -13.2, x1 = 1.4, w = 7.9, low = 2.05, body = box(x0, x1, -w, w), P = 5, gate = (f, u) => hole(u, 4.1, 0, P, { arch: true, rise: 2.3, deep: 0.01, open: true });
    sides(body).forEach((f, i) => {
      const list = i % 2 ? [gate(f, 0)] : [hole(-3, 0.7, 6, 7.6, { fill: (h, d) => k.pane(RED, f, h.u0, h.u1, h.y0, h.y1, d) }), hole(2.4, 0.7, 6, 7.6, { fill: (h, d) => k.pane(RED, f, h.u0, h.u1, h.y0, h.y1, d) })];
      // Toward the city there are two pairs of red shutters under arches, and small red doors.
      if (i === 3) for (const u of [-4.6, -2.9, 2.9, 4.6]) list.push(hole(u, 1.15, 7.1, 10.2, { arch: true, rise: 0.6, deep: 0.3, fill: (h, d) => { k.pane(RED, f, h.u0, h.u1, h.y0, 9.6, d); k.pane(STONE, f, h.u0, h.u1, 9.6, h.y1 - 0.04, d + 0.02); } }));
      if (i === 3) for (const u of [-3.4, 3.4]) list.push(hole(u, 1.1, 0.1, 2.3, { arch: true, rise: 0.5, deep: 0.3, fill: (h, d) => k.pane(RED, f, h.u0, h.u1, h.y0, h.y1 - 0.04, d) }));
      if (i === 1) for (const u of [-1.7, 1.7]) list.push(hole(u, 0.9, 7, 8.8, { fill: (h, d) => k.pane(RED, f, h.u0, h.u1, h.y0, h.y1, d) }));
      k.wall(STONE, f, -f.long / 2, f.long / 2, 0, 11.6, 0, list);
      k.block(OLD, f, -f.long / 2, f.long / 2, 11.6, 12.7, -0.5, 0.15);
    });
    k.lid("slate #6d6f6c", body, 11.9);
    // Inside the passage: two walls and a round vault.
    { const p = (x, y, h) => [x, h, -y], n = 10, arc = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * PI; return [-low * cos(t), P - 2.3 + 2.3 * sin(t)]; }), all = [[-low, 0], ...arc, [low, 0]]; for (let i = 0; i + 1 < all.length; i++) { const [a, b] = [all[i], all[i + 1]]; s.quad(OLD, p(x0, a[0], a[1]), p(x1, a[0], a[1]), p(x1, b[0], b[1]), p(x0, b[0], b[1])); } }
    // A row of corbels under the parapet between the towers.
    { const f = sides(body)[1]; k.row(OLD, f, -3, 3, 0.9, 0.45, 9.8, 10.6, 0, 0.6); k.block(STONE, f, -3.2, 3.2, 10.6, 12.8, 0, 0.7); }
    // Two eight-sided turrets on the corners toward the city.
    for (const y of [w - 0.1, -w + 0.1]) { s.skin(STONE, [[1.75, 0], [1.75, 15.4], [2, 15.7], [2, 16.2]].map(([r, h]) => lift(eight(x0 + 0.2, y, r), h))); s.skin("slate #5b5f63", [[2.1, 16.2], [0.06, 20.2]].map(([r, h]) => lift(eight(x0 + 0.2, y, r), h))); s.box(IRON, x0 + 0.2, -y, 0.12, 0.12, 20, 21); }
    await save(k, "kruispoort", "Kruispoort", "w100857109", GATE.at, GATE.turn, "The outline is OpenStreetMap's. The round towers at 13 m, the parapet and the two turrets toward the city are measured in the surface model. The passage, shutters, doors and colors are estimated from openly licensed photos.", { gates: [{ width: 4, height: 4.2, ends: [spot(GATE, x0 - 1.2, 0), spot(GATE, x1 + 1.4, 0)] }] });
  },

  // The Sint-Janshuismolen: a wooden mill that turns on a post. x runs toward its sails.
  async mill() {
    const k = masonry(), { s } = k, WOOD = "wood #6f6053", OLD = "wood #584c42", WHITE = "paint #ded9cc", RED = "paint #a8342b", BLUE = "paint #3f6fa3", BRICK = "brick #9b7a63", bar = (m, a, b, w, h) => s.bar(m, [a[0], a[2], -a[1]], [b[0], b[2], -b[1]], w, h);
    // Brick feet, crossed beams and the post that carries the house.
    for (const [x, y] of [[2.9, 0], [-2.9, 0], [0, 2.9], [0, -2.9]]) { s.box(BRICK, x, -y, 1, 1, -0.4, 0.9); bar(OLD, [x, y, 1], [x * 0.12, y * 0.12, 3.5], 0.42); }
    bar(OLD, [-3.2, 0, 1.1], [3.2, 0, 1.1], 0.4); bar(OLD, [0, -3.2, 0.9], [0, 3.2, 0.9], 0.4); s.box(OLD, 0, 0, 0.75, 0.75, 1, 4);
    const L = 2.75, D = 2.15, F = 3.3, E = 11, R = 14, p = (x, y, h) => [x, h, -y];
    s.box(WOOD, 0, 0, L * 2, D * 2, F, E);
    for (const x of [-L, L]) for (const y of [-D, D]) bar(WHITE, [x, y, F], [x, y, E], 0.2);
    // Boards, as thin lines.
    for (const f of sides(box(-L, L, -D, D))) for (let u = -f.long / 2 + 0.55; u < f.long / 2 - 0.3; u += 0.55) k.pane(OLD, f, u - 0.03, u + 0.03, F + 0.05, E - 0.05, 0.02);
    // A roof with a bend halfway, and a gable of boards on both ends.
    const line = [[-D - 0.3, E - 0.1], [-D * 0.62, E + 1.7], [0, R], [D * 0.62, E + 1.7], [D + 0.3, E - 0.1]];
    for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; s.quad("wood #7b6d5e", p(-L - 0.3, a[0], a[1]), p(L + 0.3, a[0], a[1]), p(L + 0.3, b[0], b[1]), p(-L - 0.3, b[0], b[1])); s.quad(OLD, p(-L - 0.3, b[0], b[1] - 0.08), p(L + 0.3, b[0], b[1] - 0.08), p(L + 0.3, a[0], a[1] - 0.08), p(-L - 0.3, a[0], a[1] - 0.08)); }
    for (const e of [-1, 1]) { const at = line.map(([y, h]) => p(e * L, y * 0.9, h - 0.05)); for (let i = 1; i + 1 < at.length; i++) s.tri(WOOD, ...(e > 0 ? [at[0], at[i], at[i + 1]].reverse() : [at[0], at[i], at[i + 1]])); }
    // Stairs, the tail beam and the small landing at the back.
    s.box(OLD, -L - 0.6, 0, 1.2, 2.4, F - 0.15, F); for (const y of [-0.6, 0.6]) bar(OLD, [-L - 1.1, y, F], [-L - 5, y, 0.1], 0.16, 0.24); for (let i = 1; i < 13; i++) { const t = i / 13; bar(WOOD, [-L - 1.1 - 3.9 * t, -0.6, F * (1 - t)], [-L - 1.1 - 3.9 * t, 0.6, F * (1 - t)], 0.24, 0.06); } bar(OLD, [-L, 0, 2.9], [-L - 7, 0, 1.2], 0.28);
    for (const y of [-1.15, 1.15]) bar(WHITE, [-L - 1.15, y, F], [-L - 1.15, y, F + 2.4], 0.12); s.box("wood #7b6d5e", -L - 0.65, 0, 1.4, 2.7, F + 2.4, F + 2.55);
    // Four sails, each a beam with a lattice on one side. They stand like an X, as when the mill rests.
    const H = 11.2, X = L + 1.1, LONG = 11.1, TIP = 1.35; bar(IRON, [L - 0.3, 0, H + 0.1], [X + 0.25, 0, H], 0.5);
    for (let q = 0; q < 4; q++) {
      const a = PI / 4 + (q * PI) / 2 + 0.12, u = [cos(a), sin(a)], v = [-sin(a), cos(a)], at = (r, w, d = 0) => [X + d, u[0] * r + v[0] * w, H + u[1] * r + v[1] * w];
      bar(q % 2 ? RED : "paint #b23a2f", at(-0.6, 0), at(LONG, 0), 0.24);
      bar(WHITE, at(1.8, -0.2, 0.06), at(LONG, -0.2, 0.06), 0.14, 0.06); bar(BLUE, at(1.8, -0.34, 0.05), at(LONG, -0.34, 0.05), 0.1, 0.05);
      for (const w of [0.65, TIP, 2]) bar(IRON, at(2.2, w), at(LONG, w), 0.06);
      for (let r = 2.2; r <= LONG; r += 0.74) bar(IRON, at(r, -0.3), at(r, 2), 0.06);
    }
    // A low fence around the top of the mound.
    for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * PI, b = ((i + 1) / 40) * 2 * PI, r = 8.6, g = -0.35; bar(WHITE, [r * cos(a), r * sin(a), g - 0.4], [r * cos(a), r * sin(a), g + 1.15], 0.09); for (const h of [0.55, 1.1]) bar(WHITE, [r * cos(a), r * sin(a), g + h], [r * cos(b), r * sin(b), g + h], 0.06); }
    await save(k, "sint-janshuismolen", "Sint-Janshuismolen", "w218084313", [51.215482, 3.238112], 190, "The house, its height of 14 m, the way it faces and the length of its sails are measured in the surface model. The post, stairs, boards, lattices and colors are estimated from openly licensed photos.", { open: true });
  },
};
/** Where each of these stands: its own spot and how many degrees x is turned from east. */
const SALVATOR = { at: [51.20554, 3.221535], turn: 17.8 }, GATE = { at: [51.21257, 3.24016], turn: 18.4 };
/** A spot of a building on the map, from its own axes. */
function spot({ at: [lat, lon], turn }, x, y) { const a = (turn * PI) / 180, e = x * cos(a) - y * sin(a), n = x * sin(a) + y * cos(a); return [lat + n / 111320, lon + e / (111320 * cos((lat * PI) / 180))].map((v) => near(v * 1e6) / 1e6); }

for (const [id, draw] of Object.entries(ALL)) if (!only || id === only) await draw();
