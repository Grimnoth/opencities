// Draws Brussels' landmarks: the Town Hall, the Cathedral of St. Michael and St. Gudula, and the Cinquantenaire Arcade.
//   node site/scripts/art/brussels.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as hall, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Outlines and roofs are measured: brussels.json holds the roof planes of UrbIS 3D Constructions (Paradigm, CC0), in meters from `at` and turned so that x runs along each building. Windows, ornaments and colors are estimated from openly licensed photos, which LESSONS.md of the place lists.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { gothic, ngon, square } from "./gothic.mjs";
import { roofs } from "./lod2.mjs";
import { box, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/be/brussels", import.meta.url).pathname, { PI, cos, sin, max, min, abs, hypot, round } = Math;
const SURVEY = JSON.parse(fs.readFileSync(new URL("./brussels.json", import.meta.url), "utf8"));
const URBIS = "https://geobru-geonetwork.irisnet.be/geonetwork/srv/api/records/e9ec2aa4-cffd-11ee-bccc-00090ffe0001";
const GLASS = "glass #39424a", GOLD = "gold #d1a63f", DARK = "stone #3b362f";

async function save(k, id, name, building, { at, turn }, notes, more = {}) {
  k.turn(turn);
  notes = `Drawn in code by site/scripts/art/brussels.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`;
  fs.writeFileSync(file, k.save());
  let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
  console.log(`${id}: ${round(n)} triangles, ${k.s.sets.size} colors, ${high.toFixed(1)} m tall`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, name, building, at, by: "trxphxle", credit: "UrbIS (Paradigm), 3D Constructions", source: URBIS, license: "CC0-1.0", ...more, notes }, console.log);
}
/** The measured planes of a building. The survey counts heights from the lowest ground at its walls, and a model from the ground at its spot, which lies `up` meters higher. */
const planesOf = (which, up, keep = () => true) => SURVEY[which].houses.flatMap((h) => h.planes).filter((p) => keep(p, max(...p.map((q) => q[2])))).map((p) => p.map(([x, y, h]) => [x, y, h - up]));
/** The wall between two spots, seen from outside when the building is on the left of the way from a to b, with `at(u, y, d)` as in masonry.mjs. */
const side = (a, b) => sides([a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]), (a[1] + b[1]) / 2 + (b[0] - a[0])]])[0];
const spread = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);
/** A plain window in front of a wall: glass, a stone frame and thin bars. */
function sash(k, f, u, w, y0, y1, { trim, across = 2, down = 3, d = 0.03, frame = 0.18 }) {
  k.pane(GLASS, f, u - w / 2, u + w / 2, y0, y1, d);
  for (let i = 1; i < across; i++) { const v = u - w / 2 + (w * i) / across; k.pane(trim, f, v - 0.05, v + 0.05, y0, y1, d + 0.04); }
  for (let j = 1; j < down; j++) { const y = y0 + ((y1 - y0) * j) / down; k.pane(trim, f, u - w / 2, u + w / 2, y - 0.05, y + 0.05, d + 0.04); }
  for (const e of [-1, 1]) { const a = u + (e * w) / 2; k.block(trim, f, min(a, a + e * frame), max(a, a + e * frame), y0, y1, 0, 0.12); }
  k.block(trim, f, u - w / 2 - frame, u + w / 2 + frame, y1, y1 + frame * 1.3, 0, 0.18); k.block(trim, f, u - w / 2 - frame, u + w / 2 + frame, y0 - 0.2, y0, 0, 0.2);
}
/** A pointed window in front of a wall. */
const lancet = (k, f, h, { trim, wide = 0.28, d = 0.22, off = 0.03, ...o }) => { k.glazing(f, { rise: h.w * 0.9, ...h }, off, { bar: trim, ...o }); k.frame(trim, f, { rise: h.w * 0.9, ...h }, wide, d, { teeth: 0, sill: 0.1 }); };
/** A pierced stone railing: posts between two rails. */
function parapet(k, m, f, u0, u1, y0, y1, d = 0.1, step = 0.62) {
  const t = 0.2; k.block(m, f, u0, u1, y0, y0 + 0.22, d - t, d); k.block(m, f, u0, u1, y1 - 0.2, y1, d - t, d + 0.05);
  const n = max(1, round((u1 - u0) / step)); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n, w = i % 4 ? 0.09 : 0.17; k.block(m, f, max(u0, u - w), min(u1, u + w), y0 + 0.22, i % 4 ? y1 - 0.2 : y1 + 0.25, d - t, d - 0.02); }
}
/** The same around a shape with n sides. */
const ringOf = (k, m, c, r, n, y0, y1, turn = 0, step = 0.7) => { for (const f of sides(ngon(c, r, n, turn))) parapet(k, m, f, -f.long / 2, f.long / 2, y0, y1, 0.02, step); };
/** A small pointed stone cap with knobs on its edges, and a gold rod. */
function spirelet(k, m, c, r, y0, y1, tip) {
  k.lathe(m, c, 8, [[r, y0], [r * 0.12, y1]]);
  for (let j = 1; j < 5; j++) { const t = j / 5, q = r * (1 - t * 0.9); k.lathe(m, c, 8, [[q, y0 + (y1 - y0) * t - 0.12], [q * 1.3 + 0.04, y0 + (y1 - y0) * t], [q, y0 + (y1 - y0) * t + 0.12]], 0, false); }
  if (tip) { k.turned(GOLD, ...c, [[0.09, y1 - 0.2], [0.05, tip]], 5); for (const t of [0.35, 0.65]) k.turned(GOLD, ...c, [[0.02, y1 + (tip - y1) * t - 0.16], [0.2, y1 + (tip - y1) * t], [0.02, y1 + (tip - y1) * t + 0.16]], 6); }
}

/** A plain standing figure of height t. */
const figure = (k, m, [x, y], h, t) => k.turned(m, x, y, [[t * 0.16, h], [t * 0.19, h + t * 0.1], [t * 0.13, h + t * 0.45], [t * 0.17, h + t * 0.72], [t * 0.06, h + t * 0.82], [t * 0.085, h + t * 0.9], [t * 0.02, h + t]], 8);

const draw = {
  // Seen from the square: x runs to the right along the front, and y into the building. The spire's foot is near the middle of the grid.
  async hall() {
    const k = gothic(), { s } = k, WALL = "stone #d2c7b0", TRIM = "stone #e2d9c6", CARVED = "stone #b3a78f", SLATE = "slate #5d6064", LEAD = "metal #7f8589", T = [0.2, 0.3], FRONT = -2.8, OUT = -5.2;
    for (const { floor } of SURVEY.hall.houses) for (const r of floor) r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], long = hypot(b[0] - a[0], b[1] - a[1]); if (long < 6 || (a[1] < 0 && b[1] < 0)) return;
      const ccw = r.reduce((t, [x, y], j) => { const [q, z] = r[(j + 1) % r.length]; return t + x * z - q * y; }, 0) > 0, f = ccw ? side(a, b) : side(b, a), old = (a[1] + b[1]) / 2 < 12, n = max(2, round(long / 3.7));
      for (const u of spread(-long / 2, long / 2, n)) for (const [y0, y1] of old ? [[2, 5], [8.2, 11.8], [16.2, 20.4]] : [[1.4, 4.4], [6.4, 9.4], [11.2, 13.6]]) sash(k, f, u, 1.5, y0, y1, { trim: TRIM, down: 3 });
      k.block(TRIM, f, -long / 2, long / 2, old ? 23 : 14.9, old ? 23.4 : 15.3, 0, 0.3);
    });
    // The two wings of the front: a gallery of pointed arches, two rows of tall windows, rows of statues and a railing in front of the roof.
    for (const [x0, x1, arches, windows, left] of [[-31.1, -5.2, 10, 10, true], [5.6, 23.2, 6, 8, false]]) {
      const f = side([x0, FRONT], [x1, FRONT]), g = side([x0 - (left ? 3 : 0), OUT], [x1 + (left ? 0 : 3.6), OUT]), L = f.long / 2, G = g.long / 2, n = arches + (left ? 1 : 0);
      const pitch = (2 * G) / n, holes = spread(-G, G, n).map((u, i) => (left && !i ? k.hole(g, { u, w: 1.3, y0: 0, y1: 3.2, rise: 1 }, 0.4, (h, d) => k.pane(DARK, g, h.u - h.w / 2, h.u + h.w / 2, h.y0, h.y1 - 0.02, d)) : { ...k.hole(g, { u, w: pitch - 0.62, y0: 0, y1: 4.95, rise: (pitch - 0.62) * 0.62 }, 0.7, () => {}), open: true }));
      k.wall(WALL, g, -G, G, -0.5, 6.3, 0, holes);
      for (const [i, h] of holes.entries()) if (!(left && !i)) k.frame(TRIM, g, { u: (h.u0 + h.u1) / 2, w: h.u1 - h.u0, y0: 0.2, y1: h.y1, rise: h.rise }, 0.16, 0.12, { teeth: 0, sill: 0 });
      for (let i = 0; i <= n; i++) { const u = max(-G + 0.2, min(G - 0.2, -G + i * pitch)); k.block(TRIM, g, u - 0.2, u + 0.2, 3.2, 6.2, 0, 0.3); k.turned(CARVED, ...[g.at(u, 0, 0.45)].map(([a, , b]) => [a, -b])[0], [[0.16, 3.6], [0.22, 3.9], [0.16, 4.7], [0.09, 5], [0.12, 5.2], [0.02, 5.4]], 6); }
      s.quad("paving #9c968a", g.at(-G, 6.3, 0), g.at(G, 6.3, 0), g.at(G, 6.3, OUT - FRONT), g.at(-G, 6.3, OUT - FRONT)); s.quad(WALL, g.at(-G, 5.6, -2.4), g.at(G, 5.6, -2.4), g.at(G, 5.6, 0), g.at(-G, 5.6, 0));
      k.mould(TRIM, g, -G, G, [[0, 5.9], [0.3, 6.15], [0.3, 6.4], [0, 6.45]]); parapet(k, TRIM, g, -G, G, 6.4, 7.75, 0.12, 0.5);
      k.pane(WALL, f, -L, L, -0.5, 24, 0);
      for (const u of spread(-L, L, arches)) { k.pane("wood #6d4529", f, u - 0.75, u + 0.75, 0.1, 3.3, 0.05); for (const v of [-0.38, 0.38]) k.pane(GLASS, f, u + v - 0.28, u + v + 0.28, 1.3, 3, 0.08); k.block(TRIM, f, u - 0.95, u + 0.95, 3.3, 3.6, 0, 0.12); }
      const bay = (2 * L) / windows;
      for (const [i, u] of spread(-L, L, windows).entries()) {
        const w = bay * (left ? 0.58 : 0.55);
        if (left) sash(k, f, u, w, 8.3, 11.7, { trim: TRIM, down: 2, frame: 0.14 }); else lancet(k, f, { u, w, y0: 8.3, y1: 13.4 }, { trim: TRIM, wide: 0.16, cross: 0 });
        lancet(k, f, { u, w, y0: 16.3, y1: 22.4 }, { trim: TRIM, wide: 0.16, cross: 0, ring: !left }); if (left) k.pane(WALL, f, u - w / 2, u + w / 2, 20.4, 21.1, 0.17);
        // Statues under canopies, between the floors.
        for (const v of spread(-bay / 2, bay / 2, 3)) if (left) { const [a, , b] = f.at(u + v, 0, 0.2); k.turned("stone #d9cfbb", a, -b, [[0.15, 12.7], [0.2, 13], [0.17, 13.8], [0.08, 14.15], [0.11, 14.3], [0.02, 14.5]], 6); k.block(CARVED, f, u + v - 0.17, u + v + 0.17, 12.35, 12.7, 0, 0.36); s.tri(CARVED, f.at(u + v - 0.32, 14.65, 0.35), f.at(u + v + 0.32, 14.65, 0.35), f.at(u + v, 16, 0.12)); }
        for (const e of i ? [0] : [0, 1]) { const v = e ? -L + 0.15 : u + bay / 2 - (i === windows - 1 ? 0.15 : 0); k.block(TRIM, f, v - 0.15, v + 0.15, 7.8, 23.6, 0, 0.42); for (const y of [9.6, 17.6]) { const [a, , b] = f.at(v, 0, 0.6); k.turned("stone #d9cfbb", a, -b, [[0.18, y], [0.22, y + 0.35], [0.17, y + 1.3], [0.08, y + 1.6], [0.12, y + 1.8], [0.02, y + 2]], 6); k.block(CARVED, f, v - 0.24, v + 0.24, y - 0.35, y, 0.3, 0.8); k.lathe(CARVED, [a, -b], 4, [[0.3, y + 2.3], [0.26, y + 2.8], [0.02, y + 4.2]]); } }
      }
      k.block(CARVED, f, -L, L, 12.2, 12.36, 0, 0.4); k.block(TRIM, f, -L, L, 15.4, 15.7, 0, 0.2); k.row(CARVED, f, -L, L, 0.55, 0.36, 22.75, 23.35, 0, 0.14);
      k.mould(TRIM, f, -L, L, [[0, 23.3], [0.45, 23.7], [0.45, 24.05], [0, 24.1]]); s.quad(LEAD, f.at(-L, 24.05, 0.45), f.at(L, 24.05, 0.45), f.at(L, 24.05, -1), f.at(-L, 24.05, -1)); parapet(k, TRIM, f, -L, L, 24.05, 25.9, 0.36, 0.44);
      for (let i = 0; i <= windows; i += 2) { const [a, , b] = f.at(max(-L + 0.2, min(L - 0.2, -L + i * bay)), 0, 0.3); k.lathe(TRIM, [a, -b], 4, [[0.24, 24], [0.24, 26.2], [0.3, 26.3], [0.04, 27.3]]); }
      // Four rows of small windows in the roof.
      const slope = (h) => FRONT + ((h - 23.9) / (37.3 - 23.9)) * 7.2; for (const [j, h] of [26.4, 28.9, 31.2, 33.3].entries()) for (const u of spread(-L + 0.9, L - 0.9, left ? 10 : 7)) {
        const v = f.mid[0] + u + (j % 2 ? 0.6 : -0.6), y = slope(h), q = [0.52, 0.48, 0.44, 0.4][j], t = 1.25 - j * 0.12, r = side([v - q, y - 0.15], [v + q, y - 0.15]);
        k.pane("wood #77716a", r, -q, q, h, h + t, 0); k.pane(GLASS, r, -q * 0.7, q * 0.7, h + 0.15, h + t - 0.15, 0.02); for (const e of [-1, 1]) { const a = r.at(e * q, h, 0), b = r.at(e * q, h + t, 0), c = r.at(e * q, h + t, -t * 0.62); s.tri(SLATE, ...(e > 0 ? [a, c, b] : [a, b, c])); }
        const top = r.at(0, h + t + 0.75, -0.45), a = r.at(-q - 0.12, h + t, 0.14), b = r.at(q + 0.12, h + t, 0.14), c = r.at(q + 0.12, h + t + 0.2, -t * 0.75), d = r.at(-q - 0.12, h + t + 0.2, -t * 0.75); s.tri("slate #55585c", a, b, top); s.tri("slate #55585c", b, c, top); s.tri("slate #55585c", d, a, top);
      }
    }
    // Chimneys on the two gables, and the ridge.
    for (const [x, y, h] of [[-32.2, 2.4, 39.4], [-32.4, 5.4, 38.4], [27.6, 2.6, 39.2], [27.8, 5.6, 38.2]]) { k.lathe(WALL, [x, y], 4, [[0.62, 26], [0.62, h - 0.5], [0.8, h - 0.4], [0.8, h]]); }
    s.bar(LEAD, [-26, 37.35, -4.35], [28, 37.35, -4.75], 0.3);
    // A turret with three galleries at each end of the front.
    for (const [x, y] of [[-32.9, -3.6], [25, -3.2]]) {
      const c = [x, y]; k.lathe(WALL, c, 8, [[1.95, -0.5], [1.95, 23.4], [2.35, 24.1], [2.35, 24.3]]); ringOf(k, TRIM, c, 2.3, 8, 24.3, 26.6);
      k.lathe(WALL, c, 8, [[1.55, 24.3], [1.55, 31.2], [1.95, 31.9], [1.95, 32.1]]); ringOf(k, TRIM, c, 1.9, 8, 32.1, 33.9); k.lathe(WALL, c, 8, [[1.3, 32.1], [1.3, 37.9], [1.7, 38.6], [1.7, 38.8]]); ringOf(k, TRIM, c, 1.65, 8, 38.8, 40.4);
      spirelet(k, "stone #a49a88", c, 0.95, 38.8, 44.3, 48.4);
      for (const f of sides(ngon(c, 1.95, 8))) for (const y of [9, 14, 19]) if (f.out[1] < -0.9) k.pane(DARK, f, -0.22, 0.22, y, y + 1.2, 0.03); for (const f of sides(ngon(c, 1.55, 8))) if (abs(f.out[0]) > 0.6 || f.out[1] < -0.9) k.pane(DARK, f, -0.18, 0.18, 28, 29, 0.03); for (const f of sides(ngon(c, 1.3, 8))) if (f.out[1] < -0.6) k.pane(DARK, f, -0.16, 0.16, 35, 36, 0.03);
      for (const f of sides(ngon(c, 1.95, 8))) { k.block(TRIM, f, -f.long / 2, f.long / 2, 6.3, 6.6, 0, 0.15); k.block(TRIM, f, -f.long / 2, f.long / 2, 15.4, 15.7, 0, 0.15); }
    }
    { const f = sides(ngon([-32.9, -3.6], 1.95, 8)).find((q) => q.out[1] < -0.95); k.hoop(GOLD, f, [0, 16.9], [[0.98, 0.05], [0.98, 0.2], [0.86, 0.2]], 24); k.hoop("paint #1f2a3a", f, [0, 16.9], [[0.88, 0.16], [0.01, 0.16]], 24); for (const [a, l] of [[150, 0.5], [30, 0.75]]) s.bar(GOLD, f.at(0, 16.9, 0.22), f.at(cos((a * PI) / 180) * l, 16.9 + sin((a * PI) / 180) * l, 0.22), 0.09, 0.04); }

    // The square tower. Its corners are round-looking turrets with eight sides, which grow out of the wall over the portal.
    const H = 4.75;
    for (const [i, f] of sides(square(T, H)).entries()) {
      const front = !i, pair = (y0, y1, w = 1.45) => [-1.62, 1.62].map((u) => k.hole(f, { u, w, y0, y1, rise: 1.3 }, 0.55, (h, d) => k.glazing(f, h, d, { bar: TRIM, cross: 0, glass: y0 > 24 ? DARK : GLASS })));
      const portal = { u: 0, w: 3.5, y0: 0, y1: 6.3, rise: 2.9 };
      k.wall(WALL, f, -H, H, -0.5, 43.2, 0, [...(front ? [k.hole(f, portal, 1.6, (h, d) => { k.pane(DARK, f, -h.w / 2, h.w / 2, 0, 3.4, d); k.pane(CARVED, f, -h.w / 2, h.w / 2, 3.4, h.y1 - 0.02, d + 0.1); k.block(TRIM, f, -h.w / 2, h.w / 2, 3.3, 3.6, d, d + 0.5); }), ...pair(8.4, 11.9), ...pair(16.6, 21.6), ...pair(25, 31.6)] : []), ...pair(i === 2 ? 36.8 : 34, 40.6)]);
      if (front) { k.frame(TRIM, f, portal, 0.7, 0.5, { teeth: 0, sill: 0 }); s.tri(TRIM, f.at(-1.4, 6.6, 0.5), f.at(1.4, 6.6, 0.5), f.at(0, 8.2, 0.3)); for (const y of [12.4, 22.6]) k.row(CARVED, f, -H + 1, H - 1, 0.5, 0.32, y, y + 1.5, 0, 0.18); for (const u of [-1.62, 1.62]) for (const [y0, y1] of [[8.4, 11.9], [16.6, 21.6], [25, 31.6]]) k.frame(TRIM, f, { u, w: 1.45, y0, y1, rise: 1.3 }, 0.18, 0.14, { teeth: 0 }); }
      for (const u of [-1.62, 1.62]) k.frame(TRIM, f, { u, w: 1.45, y0: i === 2 ? 36.8 : 34, y1: 40.6, rise: 1.3 }, 0.18, 0.14, { teeth: 0 });
      for (const y of [6.6, 15.4, 23.8, 32.6]) if (front || y > 32) k.block(TRIM, f, -H, H, y, y + 0.3, 0, 0.22);
      k.block(TRIM, f, -0.22, 0.22, front ? 8.4 : 35, 43, 0, 0.35); k.mould(TRIM, f, -H, H, [[0, 42.4], [0.6, 43.1], [0.6, 43.4]]); parapet(k, TRIM, f, -H, H, 43.4, 44.9, 0.6, 0.55);
    }
    k.lid(LEAD, square(T, H + 0.6), 43.4);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const c = [T[0] + a * 4.55, T[1] + b * 4.55], low = b < 0 ? 10.6 : 30;
      k.lathe(WALL, c, 8, [[0.3, low], [1.12, low + 2], [1.12, 42.4], [1.55, 43.1], [1.55, 43.4]]); ringOf(k, TRIM, c, 1.5, 8, 43.4, 44.9, 0, 0.6);
      for (const y of [15.4, 23.8, 32.6]) if (y > low + 2) k.lathe(TRIM, c, 8, [[1.12, y], [1.3, y + 0.08], [1.3, y + 0.26], [1.12, y + 0.34]], 0, false);
      if (b < 0) { k.lathe("stone #c8bca4", [c[0], c[1] + 0.1], 4, [[1.0, -0.5], [1.0, 9.2], [0.7, 10.8]], 45); }
      // The four turrets beside the lowest lantern, tied to it by small flying arches.
      k.lathe(WALL, c, 8, [[0.92, 43.4], [0.92, 47.8], [1.2, 48.2]]); k.lathe(WALL, c, 8, [[0.8, 48], [0.8, 52.3], [1.15, 52.8]]); ringOf(k, TRIM, c, 1.16, 8, 48.2, 49.3, 0, 0.5); ringOf(k, TRIM, c, 1.12, 8, 52.8, 53.9, 0, 0.5); spirelet(k, "stone #a49a88", c, 0.72, 52.8, 56, 57.7);
      for (const y of [46.6, 51.2]) s.bar(TRIM, [c[0], y, -c[1]], [T[0] + a * 2.9, y + 1, -(T[1] + b * 2.9)], 0.3, 0.45);
    }
    // Three lanterns with eight sides, each smaller than the one below it.
    const lantern = (r, y0, y1, w, a, b, gallery) => {
      k.lathe(WALL, T, 8, [[r + 0.15, y0], [r + 0.15, y0 + 0.4]], 22.5, false);
      for (const f of sides(ngon(T, r, 8, 22.5))) { const L = f.long / 2, h = { u: 0, w, y0: a, y1: b, rise: w * 0.95 }; k.wall(WALL, f, -L, L, y0, y1, 0, [k.hole(f, h, 0.4, (q, d) => k.glazing(f, q, d, { bar: TRIM, glass: DARK, cross: 2.4, thick: 0.13 }))]); k.frame(TRIM, f, h, 0.2, 0.16, { teeth: 0 }); s.tri(TRIM, f.at(-w * 0.6, b - 0.2, 0.2), f.at(w * 0.6, b - 0.2, 0.2), f.at(0, b + 1.5, 0.1)); k.row(CARVED, f, -L + 0.1, L - 0.1, 0.5, 0.3, b + 0.5, min(y1 - 0.3, b + 1.7), 0, 0.12); }
      for (const [x, y] of ngon(T, r + 0.05, 8, 22.5)) k.lathe(TRIM, [x, y], 4, [[0.24, y0], [0.24, y1]], 45);
      if (gallery) { k.lathe(TRIM, T, 8, [[r, y1 - 0.5], [r + 0.55, y1], [r + 0.55, y1 + 0.2]], 22.5); ringOf(k, TRIM, T, r + 0.5, 8, y1 + 0.2, y1 + 1.6, 22.5, 0.5); }
    };
    lantern(3.65, 43.4, 55.7, 1.35, 46.5, 53.5, true); lantern(3.25, 55.9, 67.1, 1.25, 58.4, 64.8, true); lantern(2.95, 67.3, 75.4, 1.05, 70, 74, false);
    // Slender turrets in front of four sides, past the first gallery.
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, c = [T[0] + cos(a) * 4.6, T[1] + sin(a) * 4.6]; k.lathe(WALL, c, 8, [[0.6, 43.4], [0.6, 60.9], [0.85, 61.3]]); for (const y of [50.4, 55.8]) k.lathe(TRIM, c, 8, [[0.6, y - 0.4], [0.86, y], [0.86, y + 1.1], [0.6, y + 1.1]], 0, false); ringOf(k, TRIM, c, 0.84, 8, 61.3, 62.3, 0, 0.45); spirelet(k, "stone #a49a88", c, 0.55, 61.3, 64.2, 66.4); for (const y of [54.6, 60]) s.bar(TRIM, [c[0], y, -c[1]], [T[0] + cos(a) * 3.2, y + 0.9, -(T[1] + sin(a) * 3.2)], 0.26, 0.4); }
    for (const [x, y] of ngon(T, 3.6, 8, 22.5)) k.pinnacle(TRIM, [x, y], 0.2, 68.6, 3.2); for (const [x, y] of ngon(T, 3.05, 8, 22.5)) k.pinnacle(TRIM, [x, y], 0.2, 74.6, 2.6);
    k.lathe(TRIM, T, 8, [[2.95, 75], [3.15, 75.4], [2.5, 75.8]], 22.5);
    // The openwork spire: eight ribs around a dark inside, with gold knobs.
    const R = (y) => 2.4 + ((0.42 - 2.4) * (y - 75.6)) / (90.3 - 75.6); k.lathe("stone #6f675a", T, 8, [[R(75.6) - 0.22, 75.6], [R(90.3) - 0.12, 90.3]], 22.5);
    for (let i = 0; i < 8; i++) {
      const a = ((i * 45 + 0) * PI) / 180, p = (y, q = 0) => [T[0] + cos(a) * (R(y) / cos(PI / 8) + q), y, -(T[1] + sin(a) * (R(y) / cos(PI / 8) + q))]; s.bar(TRIM, p(75.6), p(90.3), 0.42, 0.36);
      for (const y of [78.3, 80.3, 82.3, 84.5, 86.6, 88.6]) { const [x, , z] = p(y, 0.22); k.turned(GOLD, x, -z, [[0.02, y - 0.17], [0.19, y], [0.02, y + 0.19]], 5); }
      const b = a + PI / 8, m = (y, q) => [T[0] + cos(b) * (R(y) + q), y, -(T[1] + sin(b) * (R(y) + q))]; s.bar(TRIM, m(82.4, -0.06), m(90, -0.02), 0.5 , 0.12); s.bar(TRIM, m(75.8, -0.06), m(80.6, -0.06), 0.12); for (const y of [79.2, 81.2]) s.bar(TRIM, p(y, -0.1), [T[0] + cos(a + PI / 4) * (R(y) / cos(PI / 8) - 0.1), y, -(T[1] + sin(a + PI / 4) * (R(y) / cos(PI / 8) - 0.1))], 0.16);
    }
    // Saint Michael, with his wings and his sword raised, stands on a gold plate over the dragon. The top of the sword is the published height.
    k.turned(LEAD, ...T, [[0.42, 90.1], [0.42, 90.5]], 8); k.turned(GOLD, ...T, [[0.5, 90.5], [0.8, 90.8], [0.8, 90.95], [0.3, 91.05], [0.32, 91.3], [0.18, 91.6], [0.3, 91.85], [0.1, 92.1]], 10);
    const [x, y] = T, at = (a, h, b) => [x + a, h, -(y + b)]; s.bar(GOLD, at(-0.55, 92.2, 0), at(0.6, 92.25, 0), 0.22); for (const e of [-1, 1]) { s.bar(GOLD, at(e * 0.18, 92.2, 0), at(e * 0.1, 93.2, 0), 0.22); }
    k.turned(GOLD, x, y, [[0.3, 92.95], [0.24, 93.4], [0.32, 94], [0.12, 94.2], [0.18, 94.4], [0.16, 94.6], [0.02, 94.75]], 8); s.bar(GOLD, at(0.26, 93.9, 0), at(0.62, 94.5, -0.1), 0.15); s.bar(GOLD, at(0.6, 94.4, -0.1), at(0.72, 96, -0.1), 0.07); s.bar(GOLD, at(-0.26, 93.9, 0), at(-0.55, 93.3, -0.2), 0.15);
    for (const e of [-1, 1]) { const a = at(e * 0.15, 93.9, 0.2), b = at(e * 0.95, 94.4, 0.45), c = at(e * 0.7, 92.8, 0.4); s.tri(GOLD, a, b, c); s.tri(GOLD, a, c, b); }
    // Stages were read from a photo, whose lower part is stretched. The survey has the gutter at 22.1 m, so everything up to there gets a little lower, and the tower catches up below its first gallery.
    for (const list of s.sets.values()) for (let i = 0; i < list.length; i += 3) { const h = list[i + 1], tower = abs(list[i] - T[0]) < 6.6 && abs(-list[i + 2] - T[1]) < 6.6; list[i + 1] = !tower || h < 26 ? h * 0.92 : h < 43.4 ? 23.92 + ((h - 26) * (43.4 - 23.92)) / 17.4 : h; }
    // Everything behind the front comes from the survey. The tower, its feet and the corner turrets are drawn above.
    const planes = planesOf("hall", 2, (p, top) => top < 90 && !(p.every(([x, y]) => abs(x) < 7 && y < 7) || (p.length < 9 && p.every(([x, y]) => y < -2.4))));
    roofs(planes).draw(s, { roof: () => SLATE, wall: (mid, p, [ox, oy]) => (oy < -0.9 && mid[1] < -1 ? null : WALL), foot: -2.5, eave: (mid) => (mid[1] < 0 ? 0 : 0.35), trim: TRIM });
    await save(k, "brussels-town-hall", "Brussels Town Hall", ID.hall, SURVEY.hall, "Outlines and roofs follow the UrbIS roof planes, and 96 m to the top of the sword is the published height of the tower (en.wikipedia.org/wiki/Brussels_Town_Hall, checked December 28, 2026). The heights of the tower's stages are measured in openly licensed photos and fit the laser scan of 2021. Windows, statues, dormers and colors are estimated from the same photos: the statues are plain figures, and the back wings have even rows of windows.", { replaces: ["w23770973", "w1284891363"] });
  },
  // x runs from the front to the choir, about east, and y to the north. The two towers stand at the west end.
  async cathedral() {
    const k = gothic(), { s } = k, WALL = "stone #d3c9b2", TRIM = "stone #e0d8c5", CARVED = "stone #b8ad97", SLATE = "slate #5b5f64", LEAD = "metal #7f8589", OAK = "wood #4a3a2c", UP = 2.9, W = -61.2, E = -50.7, AXIS = -0.15;
    const planes = planesOf("cathedral", UP, (p, top) => top < 47 && !p.every(([x]) => x < -50 && top > 50) && !p.every(([x, y]) => x > 39 && abs(y - 0.6) < 6.3));
    roofs(planes).draw(s, { roof: () => SLATE, wall: (mid, p, [ox]) => (ox < -0.9 && mid[0] < W + 0.5 ? null : WALL), foot: -4, eave: (mid, p) => (p.length > 3 && mid[2] > 20 ? 0.3 : 0), trim: TRIM });
    const win = (a, b, w, y0, y1, o = {}) => { const f = side(a, b); lancet(k, f, { u: 0, w, y0, y1, rise: w * 0.85 }, { trim: TRIM, wide: 0.3, off: 0.12, d: 0.3, lights: w > 3 ? 4 : w > 2 ? 3 : 2, cross: 1.6, ...o }); return f; };
    const gablet = (f, u, w, y, tall) => { for (const e of [-1, 1]) s.bar(TRIM, f.at(u + (e * w) / 2, y, 0.25), f.at(u, y + tall, 0.25), 0.3, 0.3); k.turned(TRIM, f.at(u, 0, 0.25)[0], -f.at(u, 0, 0.25)[2], [[0.1, y + tall], [0.26, y + tall + 0.5], [0.05, y + tall + 0.9]], 5); };

    // The wide stairs up from the square, which lies about 5 m lower. What is under the ground doesn't show.
    { const f = side([W, AXIS + 5.4], [W, AXIS - 5.4]), STEPS = 30, RISE = 0.17, RUN = 0.42; k.block(TRIM, f, -14, 14, -7, 0, -0.5, 4); for (let i = 1; i <= STEPS; i++) k.block(TRIM, f, -14, 14, -7, -i * RISE, 4 + (i - 1) * RUN, 4 + i * RUN); }
    // The front between the towers: a double door, the great window, and an open gallery under the gable.
    { const f = side([W, AXIS + 5.4], [W, AXIS - 5.4]), door = { u: 0, w: 5.4, y0: 0, y1: 9.4, rise: 4.3 }, great = { u: 0, w: 7.3, y0: 11.6, y1: 24.6, rise: 5.6 };
      k.wall(WALL, f, -5.4, 5.4, -4, 28.3, 0, [
        k.hole(f, door, 1.6, (h, d) => { k.pane(CARVED, f, -2.7, 2.7, 4.6, h.y1 - 0.02, d); for (const e of [-1, 1]) k.pane(OAK, f, e * 1.35 - 1.1, e * 1.35 + 1.1, 0.2, 4.5, d + 0.05); k.block(TRIM, f, -0.25, 0.25, 0, 5, d, d + 0.5); k.block(TRIM, f, -2.7, 2.7, 4.5, 4.8, d, d + 0.3); for (const u of spread(-2.2, 2.2, 7)) k.block(TRIM, f, u - 0.16, u + 0.16, 5, 6.6 - abs(u) * 0.15, d, d + 0.25); }),
        k.hole(f, great, 1.1, (h, d) => k.glazing(f, h, d, { bar: TRIM, lights: 6, cross: 2.1 })),
      ]);
      k.frame(TRIM, f, door, 0.7, 0.5, { teeth: 0, sill: 0 }); k.frame(TRIM, f, great, 0.6, 0.3, { teeth: 0 }); gablet(f, 0, 6.6, 7.4, 7); parapet(k, TRIM, f, -5.4, -2.6, 9, 11, 0.5); parapet(k, TRIM, f, 2.6, 5.4, 9, 11, 0.5);
      k.row(CARVED, f, -5.2, -3.6, 0.55, 0.36, 5, 7.6, 0, 0.3); k.row(CARVED, f, 3.6, 5.2, 0.55, 0.36, 5, 7.6, 0, 0.3); k.mould(TRIM, f, -5.4, 5.4, [[0, 27.6], [0.5, 28.1], [0.5, 28.4], [0, 28.5]]);
      k.wall(WALL, f, -5.4, 5.4, 28.3, 32, -0.3, [-2.7, 2.7].map((u) => k.hole(f, { u, w: 3.4, y0: 29, y1: 31.6, rise: 1.2 }, 0.8, (h, d) => { k.pane(DARK, f, u - 1.7, u + 1.7, 29, h.y1 - 0.02, d); for (const v of [-0.57, 0.57]) k.block(TRIM, f, u + v - 0.12, u + v + 0.12, 29, 31.4, d, d + 0.4); })));
      s.tri(WALL, f.at(-5.4, 32, -0.3), f.at(5.4, 32, -0.3), f.at(0, 39.9, -0.3)); for (const u of [-1.7, 0, 1.7]) { const h = { u, w: 1.2, y0: 32.6, y1: u ? 35.2 : 36.8, rise: 1 }; k.face(CARVED, f, k.arched(u, h.w, h.y0, h.y1, h.rise), -0.26); k.frame(TRIM, f, h, 0.15, -0.1, { teeth: 0 }); }
      for (const e of [-1, 1]) { s.bar(TRIM, f.at(e * 5.5, 31.9, -0.2), f.at(0, 40, -0.2), 0.5, 0.6); k.pinnacle(TRIM, [W + 0.3, AXIS + e * 2.9], 0.32, 35, 6); k.pinnacle(TRIM, [W + 0.3, AXIS + e * 4.7], 0.34, 32, 6.6); }
      k.lathe(TRIM, [W + 0.3, AXIS], 8, [[0.75, 38.5], [0.75, 42.6], [0.95, 42.8], [0.6, 43]]); spirelet(k, TRIM, [W + 0.3, AXIS], 0.7, 42.8, 47.6, 48.6);
    }
    // Both towers, one the mirror of the other. `t` counts from the middle of the front.
    for (const m of [1, -1]) {
      const p = (x, t) => [x, AXIS + m * t], S = (a, b) => (m > 0 ? side(p(...a), p(...b)) : side(p(...b), p(...a))), IN = 5.35, OUT = 17.25, west = S([W, OUT], [W, IN]), outer = S([E, OUT], [W, OUT]), east = S([E, IN], [E, OUT]), inner = S([W, IN], [E, IN]);
      const at = (t) => m * ((OUT + IN) / 2 - t), BAY = at(9.75), pair = (f, u, y0, y1, w, open) => [-1.35, 1.35].map((v) => ({ h: { u: u + v, w, y0, y1, rise: w * 0.95 }, hole: k.hole(f, { u: u + v, w, y0, y1, rise: w * 0.95 }, open ? 0.9 : 0.5, (h, d) => { k.glazing(f, h, d, { bar: TRIM, glass: open ? DARK : "stone #a89d88", cross: 0 }); for (const y of open ? [y0 + 2.6, y0 + 5.4] : [(y0 + y1) / 2]) k.block(open ? "metal #4a4d50" : TRIM, f, h.u - w / 2, h.u + w / 2, y - 0.12, y + 0.12, d, d + (open ? 1.1 : 0.3)); }) }));
      for (const [f, u, kind] of [[west, BAY, 2], [outer, 0, 1], [east, 0, 0], [inner, 0, 0]]) {
        const L = f.long / 2, top = pair(f, u, 42.6, 51.4, 1.6, true), mid = kind ? pair(f, u, 28.9, 38, 1.5) : [], low = { u, w: 2.3, y0: 15.9, y1: 25.2, rise: 2 }, door = { u, w: 2.9, y0: 0, y1: 7.7, rise: 2.5 };
        k.wall(WALL, f, -L, L, -4, 56, 0, [...top.map((q) => q.hole), ...mid.map((q) => q.hole), ...(kind ? [k.hole(f, low, 0.7, (h, d) => k.glazing(f, h, d, { bar: TRIM, lights: 3, cross: 1.9 }))] : []), ...(kind === 2 ? [k.hole(f, door, 1.2, (h, d) => { k.pane(CARVED, f, u - 1.45, u + 1.45, 4.6, h.y1 - 0.02, d); k.pane(OAK, f, u - 1.1, u + 1.1, 0.2, 4.5, d + 0.05); k.block(TRIM, f, u - 1.45, u + 1.45, 4.5, 4.75, d, d + 0.3); })] : [])]);
        for (const { h } of [...top, ...mid]) k.frame(TRIM, f, h, 0.22, 0.2, { teeth: 0 }); if (kind) k.frame(TRIM, f, low, 0.35, 0.25, { teeth: 0 });
        for (const { h } of top) gablet(f, h.u, 2.2, 50.6, 3.2); parapet(k, TRIM, f, u - 2.3, u + 2.3, 41.2, 42.5, 0.45);
        for (const y of kind ? [15, 28.2, 40.8] : [40.8]) k.mould(TRIM, f, -L, L, [[0, y - 0.4], [0.32, y - 0.05], [0.32, y + 0.2], [0, y + 0.35]]);
        if (kind === 2) { k.frame(TRIM, f, door, 0.45, 0.35, { teeth: 0, sill: 0 }); gablet(f, u, 3.8, 6, 5); const arch = { u, w: 3.7, y0: 8.4, y1: 13.6, rise: 3 }; k.face(CARVED, f, k.arched(u, 3.7, 10.7, 13.6, 2.7), 0.04); k.frame(TRIM, f, arch, 0.3, 0.3, { teeth: 0, sill: 0 }); parapet(k, TRIM, f, u - 2.1, u + 2.1, 8.7, 10.7, 0.4); }
        k.mould(TRIM, f, -L, L, [[0, 55.2], [0.4, 55.7], [0.4, 56]]); parapet(k, TRIM, f, -L, L, 56, 57.6, 0.3, 0.8);
      }
      k.lid(LEAD, m > 0 ? [p(W, IN), p(E, IN), p(E, OUT), p(W, OUT)] : [p(W, OUT), p(E, OUT), p(E, IN), p(W, IN)], 56); k.lathe(SLATE, p(-56, 11.3), 8, [[4, 56], [0.1, 58]]);
      // Stepped buttresses with pinnacles, and the stair turret at the outer corner of the front.
      const steps = [[15, 1.75], [28.2, 1.45], [40.8, 1.1], [52.6, 0.7]];
      for (const [f, u, w] of [[west, at(6.45), 2.1], [outer, -m * 0 + outer.long / 2 - 1.1, 2.1], [outer, -outer.long / 2 + 1.1, 2.1], [east, east.long / 2 - 1.1, 2]]) { k.buttress(WALL, TRIM, f, u, w, -4, steps); for (const [y, d] of [[23.6, 1.7], [36, 1.35], [47, 0.95]]) for (const v of [-0.6, 0.6]) { const [a, , b] = f.at(u + v, 0, d - 0.25); k.pinnacle(TRIM, [a, -b], 0.36, y, 6.4); } }
      const c = p(W + 0.2, 14.25); k.lathe(WALL, c, 8, [[2.5, -4], [2.5, 15], [2.35, 15.6], [2.35, 28.2], [2.2, 28.8], [2.2, 40.8], [2.05, 41.4], [2.05, 60.4], [2.3, 60.8], [2.3, 61.4]]);
      for (const y of [7.6, 15, 28.2, 40.8, 52]) k.lathe(TRIM, c, 8, [[2.1, y - 0.3], [2.75 - y * 0.008, y], [2.75 - y * 0.008, y + 0.25], [2.1, y + 0.5]], 0, false);
      for (const f of sides(ngon(c, 2.35, 8))) if (f.out[0] < -0.5) for (const y of [4, 10, 18, 23, 31, 36, 44, 49, 54]) k.pane(DARK, f, -0.13, 0.13, y, y + 1.2, y < 15 ? 0.17 : 0.03);
      for (const [a, , b] of [[-1.9, 0, 1.9], [-1.9, 0, -1.9]]) for (const y of [36, 47]) k.pinnacle(TRIM, [c[0] + a, c[1] + b], 0.34, y, 6);
      for (const [x, t] of [[W + 0.5, IN + 0.6], [E - 0.5, IN + 0.6], [E - 0.5, OUT - 0.6]]) { k.lathe(WALL, p(x, t), 8, [[0.95, 54], [0.95, 58.4], [1.1, 58.6], [1.1, 58.9]]); }
    }
    // The nave: a tall window in each bay of the aisles, under its own small gable, and one above the roof of the aisles, with flying arches between.
    const bays = [-48.1, -41.9, -35.6, -29.5, -23.3, -16.9, -10.6];
    for (const e of [1, -1]) {
      const run = (x0, x1, y) => (e > 0 ? [[x1, y], [x0, y]] : [[x0, y], [x1, y]]);
      for (const x of bays) { if (e > 0 && x > -16) continue; const y = e > 0 ? 16.75 : -16.75, f = win(...run(x - 2, x + 2, y), 3.3, 3.6, 14.6); for (const q of [-1, 1]) s.bar(TRIM, f.at(q * 2.75, 14.8, 0.12), f.at(0, 20.4, 0.12), 0.34, 0.4); k.turned(TRIM, f.mid[0], y, [[0.12, 20.3], [0.3, 20.8], [0.05, 21.4]], 5); }
      for (const x of bays) if (!(x > -11)) win(...run(x - 2, x + 2, e * 7.5), 3.2, 18.8, 26.6);
      for (const x of [-45.05, -38.75, -32.5, -26.5, -20.15, -13.7]) { const y = e * 17.1; k.lathe(WALL, [x, y], 4, [[0.55, 14], [0.55, 17.4]]); k.pinnacle(TRIM, [x, y], 0.45, 17.4, 5); s.bar(WALL, [x, 18, -e * 16.6], [x, 25, -e * 7.5], 0.55, 0.8); k.block(TRIM, side(...run(x - 0.4, x + 0.4, e * 7.5)), -0.35, 0.35, 17.6, 27.4, 0, 0.5); }
      const nave = side(...run(-50.5, -8, e * 7.5)); parapet(k, TRIM, nave, -nave.long / 2, nave.long / 2, 27.6, 28.8, 0.45, 0.9);
      const aisle = side(...run(-50.5, e > 0 ? -14 : -8, e * 16.75)); k.block(TRIM, aisle, -aisle.long / 2, aisle.long / 2, 2.6, 2.9, 0, 0.22);
    }
    // The ends of the transept, with a great window over a low porch.
    for (const [y, e] of [[-20.7, -1], [22.5, 1]]) {
      const f = side(...(e < 0 ? [[-7.5, y], [7.3, y]] : [[6.8, y], [-8.2, y]])), h = { u: 0, w: 7.6, y0: 11.4, y1: 26, rise: 6 }; k.glazing(f, h, 0.04, { bar: TRIM, lights: 6, cross: 2.2 }); k.frame(TRIM, f, h, 0.55, 0.35, { teeth: 0 });
      for (const q of [-1, 1]) { s.bar(TRIM, f.at(q * 7.5, 27.6, 0.1), f.at(0, 40, 0.1), 0.45, 0.6); const [a, , b] = f.at(q * 7, 0, 0); k.lathe(WALL, [a, -b], 8, [[1.05, -4], [1.05, 29.5], [1.25, 29.8]]); spirelet(k, TRIM, [a, -b], 0.95, 29.8, 36); } k.face(CARVED, f, k.arched(0, 2.2, 29.5, 33.6, 1.8), 0.05); k.frame(TRIM, f, { u: 0, w: 2.2, y0: 29.5, y1: 33.6, rise: 1.8 }, 0.25, 0.2, { teeth: 0 });
      const g = side(...(e < 0 ? [[-2.1, -26.8], [1.1, -26.7]] : [[6.7, 28.7], [-7.5, 28.7]])), d = { u: 0, w: e < 0 ? 2.4 : 4, y0: 0, y1: 6.6, rise: 2 }; k.face(OAK, g, k.arched(0, d.w, 0, 6.6, d.rise), 0.04); k.frame(TRIM, g, d, 0.4, 0.3, { teeth: 0, sill: 0 });
      for (const x of e < 0 ? [-4.8, 4.2] : []) { const q = side([x - 1.2, -26.9], [x + 1.2, -26.9]); lancet(k, q, { u: 0, w: 1.7, y0: 2, y1: 6.4 }, { trim: TRIM }); }
      const r = side(...(e < 0 ? [[-7.4, -27], [7.4, -27]] : [[6.7, 28.75], [-8, 28.75]])); parapet(k, TRIM, r, -r.long / 2, r.long / 2, 9.1, 10.3, 0.15);
    }
    // The choir, with the two large chapels beside it.
    for (const e of [1, -1]) for (const x of [10.6, 17.4, 24.2]) win(...(e > 0 ? [[x + 2, 7.55], [x - 2, 7.55]] : [[x - 2, -7.5], [x + 2, -7.5]]), 3.2, 18.6, 26.4);
    const apse = [[27.7, -7.5], [31.9, -6.2], [33.9, -2.4], [33.7, 2.5], [31.4, 6.1], [27.6, 7.6]];
    apse.slice(1).forEach((b, i) => { win(apse[i], b, 2.4, 17, 26.2); }); for (const [x, y] of apse) { const l = hypot(x - 27.6, y), q = l ? [(x - 27.6) / l, y / l] : [0, 0]; k.lathe(WALL, [x + q[0] * 0.2, y + q[1] * 0.2], 4, [[0.42, 14], [0.42, 28]]); k.pinnacle(TRIM, [x + q[0] * 0.2, y + q[1] * 0.2], 0.36, 28, 4); const o = [x + q[0] * 6.2, y + q[1] * 6.2]; if (abs(y) < 7) { k.lathe(WALL, o, 4, [[0.55, 10], [0.55, 17.5]]); k.pinnacle(TRIM, o, 0.45, 17.5, 4); s.bar(WALL, [o[0], 17.4, -o[1]], [x + q[0] * 0.4, 23.5, -(y + q[1] * 0.4)], 0.5, 0.7); } }
    for (const [a, b, w] of [[[7.6, -26.4], [12.6, -26.2], 3.6], [[14.8, -26.1], [19.7, -25.9], 3.6], [[21.9, -25.9], [26.8, -25.7], 3.6], [[28.9, -25.6], [35.5, -22.4], 4.6], [[35.5, -22.4], [35.2, -14.6], 4.8], [[35.4, 13.7], [35.5, 22.7], 4.8], [[35.5, 22.7], [27.4, 26.8], 4.8], [[26.4, 26.8], [21, 26.8], 3.8], [[19.4, 26.8], [14.2, 26.8], 3.8], [[11.2, 26.9], [7, 26.9], 3.2]]) win(a, b, w, 11.6, 21.6);
    for (const ring of [[[7.5, -26.4], [28.9, -25.6], [35.5, -22.4], [35.2, -14.6]], [[35.4, 13.7], [35.5, 22.7], [27.4, 26.8], [6.7, 26.9]]]) { ring.slice(1).forEach((b, i) => { const f = side(ring[i], b); parapet(k, TRIM, f, -f.long / 2, f.long / 2, 24.4, 25.6, 0.35, 0.8); k.block(TRIM, f, -f.long / 2, f.long / 2, 10.4, 10.7, 0, 0.25); }); for (const c of ring) { k.lathe(WALL, c, 4, [[0.75, -4], [0.75, 25.6]]); k.pinnacle(TRIM, c, 0.6, 25.6, 5.5); } }
    for (const [x, y] of [[13.7, -26.8], [20.8, -26.6], [12.7, 27.8], [20.2, 27.3]]) k.pinnacle(TRIM, [x, y], 0.55, 24.3, 5);
    // Low rooms around the choir.
    for (const [a, b, n, y0, y1] of [[[41, -17.3], [41, -13.9], 1, 1.8, 7.8], [[36.9, -23], [40.6, -22.5], 1, 1.8, 7.8], [[27, 33.8], [20.4, 33.8], 2, 1.4, 4.6], [[40.3, 14.8], [40.3, 22.5], 2, 2.4, 6]]) { const f = side(a, b); for (const u of spread(-f.long / 2, f.long / 2, n)) lancet(k, f, { u, w: 1.9, y0, y1 }, { trim: TRIM }); }
    // The small chapel behind the choir has six sides, a rounded slate roof and a lantern.
    { const c = [44.6, 0.55], MILD = "stone #bdb096"; k.lathe(MILD, c, 6, [[5.3, -4], [5.3, 14.3], [5.8, 14.8], [5.8, 15.1]]); k.lathe(SLATE, c, 6, [[5.7, 15], [5.35, 16.4], [4.5, 17.7], [3.2, 18.6], [2.1, 18.9]]); k.lathe(MILD, c, 6, [[1.75, 18.5], [1.75, 22.4], [2.1, 22.7], [2.1, 22.9]]); k.lathe(SLATE, c, 6, [[2.1, 22.9], [1.5, 24], [0.3, 24.6], [0.12, 25]]); k.turned(GOLD, ...c, [[0.05, 24.9], [0.2, 25.3], [0.03, 26.4]], 6);
      for (const f of sides(ngon(c, 5.3, 6))) if (f.out[0] > -0.6) { const h = { u: 0, w: 2.8, y0: 4.6, y1: 11.6, rise: 1.4 }; k.glazing(f, h, 0.03, { bar: TRIM, lights: 3, cross: 1.2, ring: false }); k.frame(TRIM, f, h, 0.35, 0.2, { teeth: 0 }); for (const e of [-1, 1]) k.block(TRIM, f, e * 2.9 - 0.25, e * 2.9 + 0.25, -4, 14.3, 0, 0.22); }
      for (const f of sides(ngon(c, 1.75, 6))) { k.pane(GLASS, f, -0.5, 0.5, 19.6, 21.8, 0.03); k.block(TRIM, f, -0.7, 0.7, 21.9, 22.1, 0, 0.12); } for (const f of sides(ngon(c, 4.9, 6))) { const [u, y] = [0, 16.6]; k.hoop(TRIM, f, [u, y], [[0.85, -0.6], [0.85, 0.45], [0.6, 0.45]], 14); k.hoop(GLASS, f, [u, y], [[0.6, 0.4], [0.01, 0.4]], 14); } }
    // The thin spire where the roofs cross.
    { const c = [-0.35, 0]; k.lathe(LEAD, c, 8, [[2.3, 37], [2.3, 43.6], [2.7, 44.4], [2.7, 44.9]]); k.lathe(SLATE, c, 8, [[2.5, 44.9], [1.5, 49], [0.75, 54.5], [0.12, 60]]); k.ball(c, 59.6, 60.4, 0.2, 61.6, { flag: 0 }); for (const f of sides(ngon(c, 2.3, 8))) k.face(DARK, f, k.arched(0, 0.9, 40.8, 43.2, 0.8), 0.04); }
    await save(k, "brussels-cathedral", "Cathedral of St. Michael and St. Gudula", ID.cathedral, SURVEY.cathedral, "Outlines, roofs and the flat tops of the towers follow the UrbIS roof planes and the laser scan of 2021. The heights of windows, buttresses and pinnacles are read from openly licensed photos of the front and the choir, and fitted to those measured heights. Tracery, carvings and colors are simple and estimated; statues in the doorways are plain blocks, and the windows of the nave are the same in every bay.");
  },
  // Drawn around its own middle: x runs along the arch, and the side with the chariot and the colonnades is at +y. The survey splits it over three buildings, which are 1 m and 2 m off the middle.
  async arcade() {
    const k = gothic(), { s } = k, WALL = "stone #b5afa2", TRIM = "stone #c3bdb0", RUBBLE = "stone #938c80", CARVED = "stone #a39c8f", BRONZE = "copper #6fa990", MOSAIC = "paint #b08a4c", OX = -1, OY = -2;
    const FACE = 7.35, EDGE = 8.85, PF = 8.8, PE = 10.2, END = 29.6, span = [-15, 0, 15], hole = (f, u, deep) => ({ ...k.hole(f, { u, w: 10, y0: -1.5, y1: 20, rise: 5 }, deep, () => {}), open: true });
    // Three vaulted passages between the piers.
    const front = side([20, FACE], [-20, FACE]), back = side([-20, -FACE], [20, -FACE]);
    for (const [f, deep] of [[front, FACE * 2], [back, 0.01]]) {
      k.wall(WALL, f, -20, 20, -1.5, 22.3, 0, span.map((u) => hole(f, u, deep)));
      for (const u of span) { k.frame(TRIM, f, { u, w: 10, y0: 14.9, y1: 20, rise: 5 }, 0.9, 0.35, { teeth: 0, sill: 0 }); k.block(CARVED, f, u - 0.6, u + 0.6, 19.7, 22.3, 0, 0.8); for (const e of [-1, 1]) { k.block(TRIM, f, u + e * 5.45 - 0.55, u + e * 5.45 + 0.55, 14, 14.9, 0, 0.5); s.tri(CARVED, f.at(u + e * 2.2, 21.7, 0.1), f.at(u + e * 5.2, 21.7, 0.1), f.at(u + e * 4.9, 18.2, 0.1)); s.tri(CARVED, f.at(u + e * 5.2, 21.7, 0.1), f.at(u + e * 2.2, 21.7, 0.1), f.at(u + e * 4.9, 18.2, 0.1)); } }
      for (const u of [-7.5, 7.5]) { k.block(WALL, f, u - 2.5, u + 2.5, -1.5, 6.6, 0, 1.5); k.block(TRIM, f, u - 2.65, u + 2.65, 6.4, 7, 0, 1.7); k.block(RUBBLE, f, u - 2.7, u + 2.7, -1.5, 1.2, 0, 1.75); }
    }
    for (const u of [-10, -5, 5, 10]) { const e = abs(u) === 10 ? 1 : -1, f = side(...(u * e > 0 ? [[u, -FACE], [u, FACE]] : [[u, FACE], [u, -FACE]])); k.block(TRIM, f, -FACE, FACE, 14, 14.9, 0, 0.35); }
    // A tall column with a base and a leafy capital.
    const column = (x, y, y0, y1, r) => { k.lathe(TRIM, [x, y], 4, [[r * 1.45, y0], [r * 1.45, y0 + r * 0.5]]); k.turned(TRIM, x, y, [[r * 1.35, y0 + r * 0.5], [r * 1.35, y0 + r * 0.8], [r, y0 + r * 1.1], [r, y0 + (y1 - y0) * 0.35], [r * 0.86, y1 - r * 2.3], [r, y1 - r * 2.2], [r * 0.9, y1 - r * 2], [r * 1.25, y1 - r * 0.4]], 14); k.lathe(CARVED, [x, y], 4, [[r * 1.3, y1 - r * 0.45], [r * 1.35, y1]]); };
    for (const e of [-1, 1]) for (const x of [-21.2, -8.8, -6.2, 6.2, 8.8, 21.2]) column(x, e * 8.05, 7, 22.3, 0.86);
    // The entablature, which steps forward over the columns, and the attic with a railing of stone.
    const beam = (x0, x1, y0, y1) => { const q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; k.ledge(TRIM, q, [[-0.9, 22.3], [-0.9, 22.3], [-0.9, 24], [-0.75, 24.05], [-0.75, 24.2], [-0.95, 24.3], [-0.95, 26.3], [-0.5, 26.7], [-0.1, 27], [0, 27.2], [0, 27.8], [-1, 27.85]]); k.lid(TRIM, q.map(([x, y]) => [x - Math.sign(x) * 0.9, y - Math.sign(y) * 0.9]), 27.84); };
    beam(-20.4, 20.4, -EDGE, EDGE); for (const e of [-1, 1]) { const q = e > 0 ? [19.6, END] : [-END, -19.6]; beam(...q, -PE, PE); s.quad(WALL, [q[0], 22.3, PE - 0.9], [q[1], 22.3, PE - 0.9], [q[1], 22.3, -PE + 0.9], [q[0], 22.3, -PE + 0.9]); }
    s.quad(CARVED, [-20, 22.3, -EDGE + 0.9], [20, 22.3, -EDGE + 0.9], [20, 22.3, -FACE], [-20, 22.3, -FACE]); s.quad(CARVED, [-20, 22.3, FACE], [20, 22.3, FACE], [20, 22.3, EDGE - 0.9], [-20, 22.3, EDGE - 0.9]);
    for (const [f, u] of [[front, 0], [back, 0]]) { for (const v of [-15, -7.5, 7.5, 15]) k.row(CARVED, f, u + v - 1.6, u + v + 1.6, 0.8, 0.6, 24.6, 26, EDGE - FACE - 0.95, EDGE - FACE - 0.75); k.row(CARVED, f, -20, 20, 0.7, 0.4, 26.3, 26.65, EDGE - FACE - 0.9, EDGE - FACE - 0.55); }
    const block = (m, x0, x1, y0, y1, h0, h1) => s.skin(m, [h0, h1].map((h) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x, h, -y])), { cap: true });
    block(WALL, -20.5, 20.5, -FACE, FACE, 27.8, 32.3); for (const e of [-1, 1]) { block(TRIM, -20.5, 20.5, e * FACE - 0.35, e * FACE + 0.35, 31.9, 32.7); block(RUBBLE, -20.5, 20.5, e * FACE - 0.3, e * FACE + 0.3, 27.8, 28.8); }
    for (const f of [front, back]) for (const u of [-16.3, 16.3]) { const h = [0, 1, 2, 3, 4, 5, 6].map((i) => [u - 2.8 + (i * 5.6) / 6, 31.4 - sin((i / 6) * PI) * 1]); for (let i = 0; i < 6; i++) s.bar(CARVED, f.at(...h[i], 0.15), f.at(...h[i + 1], 0.15), 0.4, 0.4); }
    // The end pylons, each with four free columns, an urn block on top and a statue group at the foot.
    for (const e of [-1, 1]) {
      const x0 = e > 0 ? 20 : -END + 0.6, x1 = e > 0 ? END - 0.6 : -20; block(WALL, x0, x1, -PF, PF, -1.5, 22.3); block(RUBBLE, min(e * 22, e * END) - 0.05, max(e * 22, e * END) + 0.05, -PE, PE, -1.5, 1.2); block(WALL, min(e * 22, e * (END - 0.1)), max(e * 22, e * (END - 0.1)), -PE + 0.05, PE - 0.05, 1.2, 6.6); block(TRIM, min(e * 21.9, e * END), max(e * 21.9, e * END), -PE - 0.05, PE + 0.05, 6.4, 7);
      block(WALL, min(e * 20.3, e * 22.2), max(e * 20.3, e * 22.2), -8.95, 8.95, -1.5, 7);
      for (const q of [-1, 1]) for (const x of [23.9, 28.1]) column(e * x, q * 9.15, 7, 22.3, 0.86);
      for (const q of [-1, 1]) { const f = q > 0 ? side([x1, PF], [x0, PF]) : side([x0, -PF], [x1, -PF]); k.face(CARVED, f, k.arched(q * -e * 1.5, 2.2, 9, 14.5, 1.1), 0.06); k.block(CARVED, f, q * -e * 1.5 - 1.2, q * -e * 1.5 + 1.2, 16.5, 19.5, 0, 0.15); }
      block(WALL, x0 + (e > 0 ? 1.5 : 0), x1 - (e > 0 ? 0 : 1.5), -PF, PF, 27.8, 32.4); block(TRIM, x0 + (e > 0 ? 1.3 : -0.2), x1 + (e > 0 ? 0.2 : -1.3), -PF - 0.2, PF + 0.2, 31.9, 32.7);
      for (const q of [-1, 1]) { const c = [e * 26.3, q * 6.3]; k.lathe(WALL, c, 4, [[2.1, 32.7], [1.75, 33.2], [1.6, 34.8], [2, 35.1], [2, 35.4], [1.2, 35.6], [0.9, 36.3]]); for (const f of sides(square(c, 1.65))) k.hoop(CARVED, f, [0, 34], [[0.55, -0.1], [0.55, 0.12], [0.3, 0.12]], 10); }
    }
    // Low round stands with bronze groups in front of the piers.
    for (const x of [-25, -7.5, 7.5, 25]) for (const q of [-1, 1]) { const y = q * (abs(x) > 20 ? 10.6 : 9.2); k.turned(TRIM, x, y, [[2.45, -1.5], [2.45, 0.5], [2.05, 0.8], [2.05, 2.3], [2.3, 2.5], [2.3, 2.8]], 20); for (const [a, b, h, t] of [[-0.8, 0.5, 2.8, 2.6], [0.75, 0.4, 2.8, 2.2], [0, 0.1, 2.8, 3.5]]) figure(k, BRONZE, [x + a, y + q * b], h, t); }
    // The stepped base of the chariot, with its coat of arms.
    s.skin(TRIM, [[11.4, 7.35, 32.7], [11.4, 7.35, 33.3], [10.2, 6.6, 33.5], [9.1, 6, 34.1], [8.2, 5.6, 35], [7.6, 5.3, 36.1], [7.3, 5.1, 37], [7.6, 5.4, 37.1], [7.6, 5.4, 37.4], [6.6, 4.1, 37.5], [6.6, 4.1, 38]].map(([a, b, h]) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => [x, h, -y])), { cap: true });
    for (const q of [-1, 1]) { const f = q > 0 ? side([10, 7.5], [-10, 7.5]) : side([-10, -7.5], [10, -7.5]); k.hoop(GOLD, f, [0, 34], [[1.05, -1.4], [1.05, 0.6], [0.8, 0.6]], 18); k.hoop("paint #3c3a35", f, [0, 34], [[0.85, 0.5], [0.01, 0.6]], 18); k.turned(GOLD, 0, q * 8, [[0.7, 35.1], [0.85, 35.5], [0.4, 36], [0.1, 36.3]], 8); for (const e of [-1, 1]) { for (const [a, b, h] of [[2, 1.9, 33.2], [2.8, 1.5, 34.4], [1.5, 1.2, 32]]) s.bar(BRONZE, f.at(e * a, h, 0.5), f.at(e * (a - 0.9), h + b * 0.6, 0.5), 0.8, 0.7); for (const u of [6.2, 8.7]) { block(TRIM, e * u - 0.6, e * u + 0.6, q * 8.05 - 0.6, q * 8.05 + 0.6, 27.8, 31.3); figure(k, BRONZE, [e * u, q * 8.05], 31.3, 3); } } }
    // Four horses, a chariot, and a standing woman who holds a flag.
    const P = (x, y, h) => [x, h, -y]; for (const [x, turn] of [[-4.6, -0.3], [-1.6, -0.1], [1.6, 0.1], [4.6, 0.3]]) {
      const q = (a, l, h) => P(x + turn * l + a, 0.6 + l, h); s.bar(BRONZE, q(0, -1.4, 40.2), q(0, 1.1, 40.6), 1, 1.05); s.bar(BRONZE, q(0, 0.9, 40.7), q(0, 1.7, 42.1), 0.62, 0.8); s.bar(BRONZE, q(0, 1.5, 42.2), q(0, 2.4, 41.7), 0.42, 0.5); for (const e of [-0.3, 0.3]) { s.bar(BRONZE, q(e, -1.2, 40.1), q(e, -1.6, 38), 0.3, 0.34); s.bar(BRONZE, q(e, 0.9, 40.3), q(e, 1.6, 39.4 + e), 0.27, 0.3); s.bar(BRONZE, q(e, 1.6, 39.4 + e), q(e, 1.35, 38.2 + e), 0.22, 0.24); } s.bar(BRONZE, q(0, -1.5, 40.5), q(0, -2.1, 39.2), 0.25, 0.3);
    }
    s.skin(BRONZE, [[1.1, 38], [1.6, 38.6], [1.75, 40], [1.9, 40.1], [1.9, 40.3]].map(([r, h]) => ngon([0, -2.4], r, 12).map(([x, y]) => P(x, y, h))), { cap: true }); for (const e of [-1, 1]) { const f = side(...(e > 0 ? [[1.9, -3.4], [1.9, -1.4]] : [[-1.9, -1.4], [-1.9, -3.4]])); k.hoop(BRONZE, f, [0, 38.9], [[0.9, -0.1], [0.9, 0.15], [0.7, 0.15]], 14); }
    figure(k, BRONZE, [0.1, -2.2], 40, 3.9); s.bar(BRONZE, P(0.1, -2.2, 42.8), P(-1.2, -1.9, 42.6), 0.24); s.bar(BRONZE, P(-1.2, -1.9, 40.2), P(-1.3, -1.9, 45), 0.14); for (const w of [0, 1]) { const a = [P(-1.3, -1.9, 45), P(-1.25, -1.9, 41.4), P(-2.1, -2.5, 41.8), P(-2.2, -2.4, 44.4)]; s.quad(BRONZE, ...(w ? a : [...a].reverse())); } figure(k, BRONZE, [1.3, -1.7], 40, 2.7);
    // The curved colonnades that belong to the museums on both sides: a high foot, columns before a gold mosaic, and a railing on top.
    for (const [e, path] of [[1, [[29.8, 3.3], [35.7, 4.7], [40.9, 6.8], [44.4, 8.7], [48.8, 11.8], [53.3, 16], [56.5, 20.1], [59.4, 24.8], [62.1, 32.3], [63.3, 39.4], [63.4, 49.9]]], [-1, [[-30.7, 4.2], [-34.4, 5], [-38.1, 6.1], [-41.7, 7.6], [-45, 9.5], [-48.2, 11.6], [-51.2, 14.1], [-53.9, 16.8], [-56.3, 19.8], [-58.4, 23.1], [-60.2, 26.5], [-61.6, 30], [-62.7, 33.7], [-63.5, 37.5], [-63.8, 41.3], [-64.1, 50.7]]]]) {
      const pts = path.map(([x, y]) => [x - OX, y - OY]), far = [0]; pts.slice(1).forEach((b, i) => far.push(far[i] + hypot(b[0] - pts[i][0], b[1] - pts[i][1]))); const on = (d) => { let i = 1; while (i < far.length - 1 && far[i] < d) i++; const t = (d - far[i - 1]) / (far[i] - far[i - 1]); return pts[i].map((v, j) => pts[i - 1][j] + (v - pts[i - 1][j]) * t); }, n = 17, spots = Array.from({ length: n + 1 }, (_, i) => on((far.at(-1) * i) / n));
      for (let i = 0; i < n; i++) {
        const f = e > 0 ? side(spots[i + 1], spots[i]) : side(spots[i], spots[i + 1]), L = f.long / 2;
        k.block(RUBBLE, f, -L, L, -1.5, 3, 0, 1.3); k.block(WALL, f, -L, L, 3, 6.7, 0, 1.2); k.block(TRIM, f, -L, L, 6.6, 7.2, 0, 1.4); for (const u of [-L / 2, L / 2]) { k.pane(GLASS, f, u - 0.42, u + 0.42, 4, 5.9, 1.23); k.block(TRIM, f, u - 0.6, u + 0.6, 5.9, 6.15, 1.2, 1.32); }
        k.pane(MOSAIC, f, -L, L, 7.2, 13.6, 0.12); k.pane(CARVED, f, -L, L, 13.6, 15.5, 0.14); k.block(TRIM, f, -L, L, 15.4, 17.9, -0.1, 1.2); k.block(TRIM, f, -L, L, 17.5, 18.1, -0.1, 1.5); parapet(k, TRIM, f, -L, L, 18.1, 19.6, 1.15, 0.6);
        const [x, , y] = f.at(-L, 0, 0.72); column(x, -y, 7.2, 15.4, 0.44);
      }
    }
    k.place(OX, OY, 0);
    await save(k, "brussels-cinquantenaire-arcade", "Cinquantenaire Arcade", ID.arcade, SURVEY.arcade, "Outlines, the main heights and the curve of the colonnades follow UrbIS and the laser scan of 2021. With the flag it is 45 m tall, as published (en.wikipedia.org/wiki/Cinquantenaire_Arcade, checked December 28, 2026). Columns, moldings and colors are estimated from openly licensed photos. The chariot and the other bronze groups are plain shapes, the mosaics are one flat color, and the colonnades are a layer in front of the museums, where they really are open halls.");
  },
};
const ID = { hall: "w1228487152", cathedral: "w13431536", arcade: "w117837711" };
for (const [name, make] of Object.entries(draw)) if (!only || name === only) await make();
