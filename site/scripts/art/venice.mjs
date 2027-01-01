// Draws Venice's landmarks: St Mark's Campanile and Basilica, the Doge's Palace, the Rialto Bridge and Santa Maria della Salute.
//   node site/scripts/art/venice.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as rialto, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Outlines, gutters and tops are measured in the region's own map (Database Geotopografico, IODL 2.0). Windows, columns and ornaments are estimated from openly licensed photos, which LESSONS.md of the place lists. Every wall and pattern is drawn in code.
import fs from "node:fs";
import sharp from "sharp";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { DBGT } from "../../../packages/opencities/src/builder/veneto.mjs";
import { gothic, ngon } from "./gothic.mjs";
import { box, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/it/venice", import.meta.url).pathname, { PI, cos, sin, max, min, abs, hypot, sqrt, round } = Math;
const WHITE = "stone #e4ded0", PALE = "stone #d6cfbf", SHADE = "stone #b9b1a0", DEEP = "stone #57504a", BRICK = "brick #8c5b49", TILE = "tiles #a8623f", LEAD = "lead #a9b0b3", COPPER = "copper #6b9a7c", GOLD = "gold #d0a548", BRONZE = "metal #5c554b", GLASS = "glass #343d44", WOOD = "wood #5b4636";

/** A spot in a model's own axes, `turn` degrees counterclockwise from east, as [latitude, longitude]. */
const spotOf = ([lat, lon], turn) => (x, y) => { const a = (turn * PI) / 180, e = x * cos(a) - y * sin(a), n = x * sin(a) + y * cos(a); return [round((lat + n / 110940) * 1e6) / 1e6, round((lon + e / (111320 * cos((lat * PI) / 180))) * 1e6) / 1e6]; };
async function save(k, id, name, building, at, turn, notes, more = {}) {
  k.turn(turn);
  notes = `Drawn in code by site/scripts/art/venice.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`;
  fs.writeFileSync(file, k.save());
  let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
  console.log(`${id}: ${round(n)} plain triangles, ${k.s.sets.size} colors, ${high.toFixed(1)} m tall, ${round(fs.statSync(file).size / 1024)} KB`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, name, building, at, by: "trxphxle", credit: `OpenCities, drawn from OpenStreetMap and measurements of ${DBGT.name.replace(", edited by OpenCities", "")} (${DBGT.license})`, source: DBGT.url, license: "ODbL-1.0", ...more, notes }, console.log);
}
/** The wall between two spots, seen from outside when the building lies to the left on the way from a to b. */
const side = (a, b) => sides([a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]), (a[1] + b[1]) / 2 + (b[0] - a[0])]])[0];
/** Spots in a row with an even distance: the middle of each of n parts between two ends. */
const spread = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);
/** A plain statue, only as large as the real one. */
const statue = (k, m, [x, y], z, t) => k.turned(m, x, y, [[t * 0.17, z], [t * 0.19, z + t * 0.12], [t * 0.12, z + t * 0.45], [t * 0.17, z + t * 0.7], [t * 0.06, z + t * 0.82], [t * 0.085, z + t * 0.9], [t * 0.02, z + t]], 7);
const column = (k, m, [x, y], r, z0, z1, n = 8) => k.turned(m, x, y, [[r * 1.45, z0], [r * 1.45, z0 + r * 0.6], [r, z0 + r], [r * 0.86, z1 - r * 2], [r * 1.1, z1 - r * 1.9], [r * 1.55, z1 - r * 0.4], [r * 1.55, z1]], n);
/** A dome of lead with ribs, from its foot at [r, z0] up to `z1`, open at the top for a lantern as wide as `eye`. */
function dome(k, m, c, r, z0, z1, eye, n = 32, rib) {
  const steps = [], N = 10; for (let i = 0; i <= N; i++) { const a = (i / N) * (PI / 2 - Math.asin(min(1, eye / r)) * 0.98); steps.push([r * cos(a), z0 + ((z1 - z0) * sin(a)) / sin(PI / 2 - Math.asin(min(1, eye / r)) * 0.98)]); }
  k.lathe(m, c, n, steps, 0, false);
  if (rib) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * PI, t = 0.09, w = [-sin(a) * t, cos(a) * t]; for (let j = 0; j < N; j++) { const [p, q] = [steps[j], steps[j + 1]].map(([q, z]) => [(q / cos(PI / n)) + 0.09, z]), at = ([q, z], e) => k.xyz([c[0] + cos(a) * q + w[0] * e, c[1] + sin(a) * q + w[1] * e], z + 0.03); k.s.quad(rib, at(p, -1), at(p, 1), at(q, 1), at(q, -1)); } }
}
/** Balusters between two rails along a side. */
function railing(k, f, u0, u1, y, d, { high = 1.1, pitch = 0.55, stone = WHITE } = {}) {
  k.block(stone, f, u0, u1, y, y + 0.16, d - 0.14, d + 0.14); k.block(stone, f, u0, u1, y + high - 0.16, y + high, d - 0.16, d + 0.16);
  k.row(stone, f, u0, u1, pitch, pitch * 0.42, y + 0.16, y + high - 0.16, d - 0.09, d + 0.09);
}

const draw = {
  // x runs along the south side, y north. The middle is the tower's.
  async campanile() {
    const k = gothic(), { s } = k, H = 5.92, O = [0, 0], S = sides(box(-H, H, -H, H));
    k.lathe(PALE, O, 4, [[H + 1.1, 0], [H + 1.1, 0.27], [H + 0.8, 0.27], [H + 0.8, 0.54], [H + 0.5, 0.54], [H + 0.5, 0.8], [H + 0.25, 0.8], [H + 0.25, 1.7], [H, 1.9]], 0, false);
    // The brick shaft: four tall niches on each side, with small windows for the ramp inside.
    const W = 1.72, U = spread(-3.94, 3.94, 4).map((u) => u * 1.235);
    for (const f of S) {
      k.wall(BRICK, f, -H, H, 1.9, 50.2, 0, U.map((u) => ({ u0: u - W / 2, u1: u + W / 2, y0: 3.2, y1: 50.2, deep: 0.4, fill: (h, e) => k.pane("brick #805140", f, h.u0, h.u1, h.y0, h.y1, e) })));
      k.wall(WHITE, f, -H, H, 50.2, 52.8, 0, U.map((u) => ({ u0: u - W / 2, u1: u + W / 2, y0: 50.2, y1: 51.9, deep: 0.4, arch: true, open: true, fill: (h, e) => { k.pane("brick #805140", f, h.u0, h.u1, h.y0, h.y1, e); k.face(PALE, f, k.arched(u, W * 0.92, 50.9, 51.85, W * 0.46), e + 0.1); } })));
      for (let i = 0; i < 7; i++) { const u = U[0], y = 7 + i * 6.1; k.block(WHITE, f, u - 0.42, u + 0.42, y - 0.2, y + 1.75, -0.4, -0.25); k.pane(DEEP, f, u - 0.24, u + 0.24, y, y + 1.5, -0.24); }
    }
    k.ledge(WHITE, box(-H, H, -H, H), [[0, 52.8], [0.2, 52.9], [0.2, 53.4], [0, 53.5], [0, 53.8], [0.35, 54], [0.85, 54.5], [0.85, 54.9], [0, 55.2]]);
    // The bell chamber: four open arches on columns on each side, and darkness behind them.
    k.lathe(DEEP, O, 4, [[H - 1.6, 55.2], [H - 1.6, 61.2]]);
    for (const f of S) {
      k.wall(WHITE, f, -H, H, 55.2, 62.2, 0, spread(-4.06, 4.06, 4).map((u) => ({ u0: u - 0.78, u1: u + 0.78, y0: 56.1, y1: 60.3, deep: 1, arch: true, fill: (h, e) => { k.pane(SHADE, f, h.u0, h.u1, 56.1, 57, e + 0.1); } })));
      for (const u of [-4.06, -2.03, 0, 2.03, 4.06]) { const [x, , z] = f.at(u, 0, -0.12); column(k, WHITE, [x, -z], 0.2, 56.1, 59.55, 8); }
      for (const u of [-5.0, 5.0]) k.block(WHITE, f, u - 0.75, u + 0.75, 55.9, 60.4, 0, 0.12);
      railing(k, f, -5.6, 5.6, 64.1, -0.15, { high: 1.5, pitch: 0.62 });
      k.row(SHADE, f, -H, H, 0.7, 0.32, 63, 63.35, 0, 0.5);
    }
    k.ledge(WHITE, box(-H, H, -H, H), [[0, 60.7], [0.22, 60.8], [0.35, 61.2], [0, 61.3], [0, 62.2], [0.2, 62.3], [0.2, 63], [0.5, 63.35], [1.05, 63.7], [1.05, 64.1], [-0.9, 64.1]]);
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.square(WHITE, i * 5.65, j * 5.65, [[0.5, 64.1], [0.5, 65.75]]);
    // The attic. Its reliefs of lions and Justice are left out, and only their panels are drawn.
    const A = 5.1;
    for (const f of sides(box(-A, A, -A, A))) k.wall(WHITE, f, -A, A, 64.1, 73, 0, [{ u0: -A + 0.45, u1: A - 0.45, y0: 66.3, y1: 72.2, deep: 0.12, fill: (h, e) => { k.pane(BRICK, f, h.u0, h.u1, h.y0, h.y1, e); const [a, b, c, g] = [h.u0 + 0.55, h.u1 - 0.55, h.y0 + 0.5, h.y1 - 0.55], t = 0.17; for (const q of [[a, b, c, c + t], [a, b, g - t, g], [a, a + t, c, g], [b - t, b, c, g]]) k.block(WHITE, f, ...q, e, e + 0.08); } }]);
    k.ledge(WHITE, box(-A, A, -A, A), [[0, 72.7], [0.15, 72.8], [0.3, 73.1], [0.8, 73.4], [0.8, 73.7], [-0.3, 73.75]]);
    // The spire of green copper between ribs of stone, up to the top that the survey measured.
    const B = 4.87, T = 0.72, z0 = 73.7, z1 = 93.5;
    k.lathe(COPPER, O, 4, [[B, z0], [T, z1]]);
    for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (const e of [-1, 1]) {
      const at = (r, w, z, o) => k.xyz([x * (r + o) - y * e * w, y * (r + o) + x * e * w], z), rib = "stone #dccbbd";
      const [a, b, c, d] = [at(B, B + 0.12, z0, 0.12), at(B, B - 0.85, z0, 0.12), at(T, T - 0.3, z1, 0.12), at(T, T + 0.12, z1, 0.12)], q = [a, b, c, d];
      s.quad(rib, ...(e > 0 ? q.reverse() : q)); const g = [at(B, B - 0.85, z0, 0.12), at(B, B - 0.85, z0, 0), at(T, T - 0.3, z1, 0), at(T, T - 0.3, z1, 0.12)]; s.quad(rib, ...(e > 0 ? g.reverse() : g));
    }
    // The bronze base and the gilded angel stand above that top.
    k.turned(BRONZE, 0, 0, [[0.85, 93.3], [1.02, 93.6], [1.02, 93.85], [0.7, 94], [0.62, 94.5], [0.8, 94.65], [0.45, 95], [0.3, 95.45]], 12);
    statue(k, GOLD, O, 95.4, 3);
    for (const e of [-1, 1]) for (const d of [-0.05, 0.05]) { const p = [[0.12 * e, 97.6], [0.75 * e, 98.6], [0.85 * e, 97.2], [0.5 * e, 95.7]].map(([x, z]) => k.xyz([x, 0.28 + d], z)); s.quad(GOLD, ...(e * d > 0 ? p.reverse() : p)); }
    // The Loggetta at its foot: three arches between columns, of white and red stone, with a terrace before it.
    const L = box(H, 11.85, -5.9, 6.75), red = "stone #a9705c";
    for (const [i, f] of sides(L).entries()) {
      const w = f.long / 2;
      if (i !== 1) { if (i !== 3) k.pane(WHITE, f, -w, w, 0, 8.5, 0); continue; }
      k.wall(red, f, -w, w, 0.8, 5.6, 0, [-4.05, 0, 4.05].map((u) => ({ u0: u - 1.15, u1: u + 1.15, y0: 0.8, y1: 4.9, deep: 0.8, arch: true, fill: (h, e) => k.pane(DEEP, f, h.u0, h.u1, h.y0, h.y1, e) })));
      for (const u of [-5.8, -4.05 + 1.65, -4.05 - 1.65 + 0.2, -1.65, 1.65, 4.05 - 1.65, 4.05 + 1.45, 5.8]) { const [x, , z] = f.at(u, 0, 0.35); column(k, WHITE, [x, -z], 0.17, 1.5, 5.2, 8); k.block(WHITE, f, u - 0.3, u + 0.3, 0.8, 1.5, 0, 0.65); }
      k.block(WHITE, f, -w, w, 5.2, 5.75, 0, 0.7); k.pane(WHITE, f, -w, w, 5.6, 8.1, 0);
      for (const u of spread(-w + 0.3, w - 0.3, 5)) { k.block(red, f, u - 0.9, u + 0.9, 6.1, 7.7, 0, 0.08); }
      const g = side([16.6, -5.9], [16.6, 6.75]); railing(k, g, -w, w, 0.8, 0, { high: 1, pitch: 0.5 });
    }
    k.lid(PALE, box(11.85, 16.9, -6.1, 6.95), 0.8); for (const f of sides(box(H, 16.9, -6.1, 6.95)).slice(0, 3)) k.pane(PALE, f, -f.long / 2, f.long / 2, 0, 0.8, 0);
    k.ledge(WHITE, L, [[0, 8.0], [0.3, 8.25], [0.3, 8.5], [-0.2, 8.5]]); k.lid(LEAD, L, 8.5); for (const f of sides(L).slice(0, 3)) railing(k, f, -f.long / 2, f.long / 2, 8.5, -0.15, { high: 0.75, pitch: 0.5 });
    return save(k, "st-mark-s-campanile", "St Mark's Campanile", "w252637693", [45.43403, 12.339041], 18.7, "The outline, the gutter at 73.7 m and the top of the stone spire at 93.5 m are from the region's survey. The bronze base and the angel reach the published 98.6 m (basilicasanmarco.it/en/campanile, read December 30, 2026). Their share, about 5 m, was measured in an openly licensed photo, and agrees. Openings and ledges are estimated from photos. The reliefs on the attic are left out.", { replaces: ["w252637694"] });
  },

  // x runs east along the Molo from the southwest corner, y north along the Piazzetta.
  async palazzo() {
    const k = gothic(), { s } = k, X = 73.9, N = 70.5, G = 25.5, PINK = "#d9b9a4";
    // Lozenges of pink and white stone. One picture is a bay as wide as four of them.
    const w = 4.35, h = 4.35, cell = 0.27, n = round(w / cell), out = [`<rect width="${n}" height="${n}" fill="#e6d9c8"/>`];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = (i + j) % 8, b = (i - j + 64) % 8; if (a < 1 || b < 1) out.push(`<rect x="${i}" y="${j}" width="1" height="1" fill="#c78d77"/>`); else if (a === 4 && b === 4) out.push(`<rect x="${i}" y="${j}" width="1" height="1" fill="#8b8279"/>`); else if (a < 3 || b < 3) out.push(`<rect x="${i}" y="${j}" width="1" height="1" fill="${PINK}"/>`); }
    const brick = k.addPicture(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n * 12}" height="${n * 12}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">${out.join("")}</svg>`)).png({ palette: true, colours: 16 }).toBuffer(), "stone", false);
    /** Hangs the pattern on a part of a side. */
    const hang = (f, u0, u1, y0, y1, d) => { const c = [(u0 + u1) / 2, (y0 + y1) / 2], a = (u1 - u0) / 2, b = (y1 - y0) / 2; k.picture(brick, f, c, d, [[-a, -b], [a, -b], [a, b], [-a, b]], [w, h]); };
    const Y1 = 6.4, Y2 = 12.6;
    /** One of the two fronts: an arcade, a gallery with twice as many arches under pierced circles, and the great wall with its windows. */
    const front = (f, bays, windows, eyes) => {
      const L = f.long / 2, P = spread(-L + 0.5, L - 0.5, bays), t = (f.long - 1) / bays;
      k.wall(WHITE, f, -L, L, 0, Y1 - 0.5, 0, P.map((u) => ({ u0: u - t / 2 + 0.52, u1: u + t / 2 - 0.52, y0: 0, y1: 5.35, deep: 1, arch: true, rise: t * 0.47, open: true })));
      for (const u of [...P.map((u) => u - t / 2), L - 0.5]) { const [x, , z] = f.at(u, 0, -0.5); column(k, WHITE, [x, -z], 0.52, 0, 3.4, 10); }
      k.mould(WHITE, f, -L, L, [[0, Y1 - 0.5], [0.3, Y1 - 0.3], [0.3, Y1], [-1, Y1]]);
      const Q = spread(-L + 0.5, L - 0.5, bays * 2), q = t / 2;
      k.wall(WHITE, f, -L, L, Y1, Y2, 0, Q.map((u) => ({ u0: u - q / 2 + 0.24, u1: u + q / 2 - 0.24, y0: Y1, y1: 10.5, deep: 0.55, arch: true, rise: q * 0.62, open: true })));
      for (const u of [...Q.map((u) => u - q / 2), L - 0.5]) {
        const [x, , z] = f.at(u, 0, -0.28); column(k, WHITE, [x, -z], 0.21, Y1 + 0.1, 9.3, 8);
        // Four small holes in a circle, over each column.
        if (abs(u) < L - 1) for (const [a, b] of [[0.33, 0], [-0.33, 0], [0, 0.33], [0, -0.33]]) k.face(DEEP, f, Array.from({ length: 8 }, (_, i) => [u + a + 0.27 * cos((i / 8) * 2 * PI), 11.25 + b + 0.27 * sin((i / 8) * 2 * PI)]), 0.02);
        if (abs(u) < L - 1) k.hoop(WHITE, f, [u, 11.25], [[0.82, 0], [0.78, 0.12], [0.68, 0.12], [0.66, 0]], 14);
      }
      railing(k, f, -L, L, Y1, -0.2, { high: 1.05, pitch: 0.44 });
      k.mould(WHITE, f, -L, L, [[0, Y2 - 0.45], [0.28, Y2 - 0.25], [0.28, Y2], [0, Y2 + 0.1]]);
      // The great wall, cut around its windows.
      const holes = [...windows.map(([u, y, r, e]) => ({ u, y0: y, y1: y + r, w: e })), { u: 0, y0: 14.6, y1: 20.4, w: 3 }].sort((a, b) => a.u - b.u);
      let from = -L;
      for (const o of holes) { hang(f, from, o.u - o.w / 2 - 0.3, Y2, G, 0); hang(f, o.u - o.w / 2 - 0.3, o.u + o.w / 2 + 0.3, Y2, o.y0, 0); hang(f, o.u - o.w / 2 - 0.3, o.u + o.w / 2 + 0.3, o.y1 + 0.35, G, 0); from = o.u + o.w / 2 + 0.3; }
      hang(f, from, L, Y2, G, 0);
      for (const o of holes) {
        const a = { u: o.u, w: o.w, y0: o.y0, y1: o.y1, rise: o.w * 0.62 }, z = o.w / 2 + 0.3;
        k.wall(WHITE, f, o.u - z, o.u + z, o.y0, o.y1 + 0.35, 0, [k.hole(f, a, 0.5, (g, e) => k.glazing(f, g, e, { lights: o.w > 2.8 && o.u > 10 ? 3 : 2, bar: WHITE, cross: 0 }))]);
        k.block(WHITE, f, o.u - z, o.u + z, o.y0 - 0.25, o.y0, 0, 0.2);
      }
      for (const u of eyes) { k.hoop(WHITE, f, [u, 23.1], [[0.95, 0], [0.9, 0.14], [0.68, 0.14], [0.66, 0]], 16); k.face(GLASS, f, Array.from({ length: 12 }, (_, i) => [u + 0.7 * cos((i / 12) * 2 * PI), 23.1 + 0.7 * sin((i / 12) * 2 * PI)]), 0.03); }
      // The balcony in the middle, in its tall frame of white stone that ends above the roof edge.
      k.block(WHITE, f, -2.6, 2.6, 13.9, 14.3, 0, 1.3); railing(k, f, -2.6, 2.6, 14.3, 1.15, { high: 1, pitch: 0.4 });
      for (const e of [-1, 1]) { k.block(WHITE, f, e * 2.5 - 0.5, e * 2.5 + 0.5, 13.9, 26.4, 0, 0.55); const [x, , z] = f.at(e * 2.5, 0, 0.25); k.pinnacle(WHITE, [x, -z], 0.42, 26.4, 3.4); }
      k.slab(WHITE, f, [[-2.4, 20.6], [2.4, 20.6], [1.6, 23], [0, 26.6], [-1.6, 23]], 0, 0.3); k.slab(WHITE, f, [[-1.7, G], [1.7, G], [1.7, 27.6], [0, 29.4], [-1.7, 27.6]], -0.3, 0.3); { const [x, , z] = f.at(0, 0, 0); statue(k, WHITE, [x, -z], 29.3, 2.4); }
      // The white crest along the roof.
      k.mould(WHITE, f, -L, L, [[0, G - 0.5], [0.3, G - 0.3], [0.3, G], [-0.5, G]]);
      const m = round(f.long / 1.25), v = f.long / m;
      for (let i = 0; i < m; i++) { const u = -L + v * (i + 0.5); if (abs(u) > 2.9) k.slab(WHITE, f, i % 2 ? [[u - 0.3, G], [u + 0.3, G], [u + 0.12, G + 0.9], [u, G + 1.9], [u - 0.12, G + 0.9]] : [[u - 0.42, G], [u + 0.42, G], [u + 0.42, G + 0.55], [u, G + 1.05], [u - 0.42, G + 0.55]], -0.22, 0); }
      for (const e of [-1, 1]) k.block(WHITE, f, e > 0 ? L - 0.45 : -L, e > 0 ? L : -L + 0.45, 0, G, 0, 0.12);
      // What lies behind the arches, in the shade.
      k.pane(SHADE, f, -L + 0.1, L - 0.1, 0, Y1, -5.6); k.pane(SHADE, f, -L + 0.1, L - 0.1, Y1, Y2, -5.2);
      for (const u of P) { k.pane(DEEP, f, u - 0.8, u + 0.8, 0, 3.4, -5.55); k.pane(DEEP, f, u - 0.7, u + 0.7, Y1, 9.2, -5.15); }
      s.quad(PALE, f.at(-L, Y1, -5.6), f.at(L, Y1, -5.6), f.at(L, Y1, -1), f.at(-L, Y1, -1)); s.quad(DEEP, f.at(-L, Y1 - 0.5, -1), f.at(L, Y1 - 0.5, -1), f.at(L, Y1 - 0.5, -5.6), f.at(-L, Y1 - 0.5, -5.6)); s.quad(DEEP, f.at(-L, Y2, -0.5), f.at(L, Y2, -0.5), f.at(L, Y2, -5.2), f.at(-L, Y2, -5.2));
    };
    // Where the windows are, counted from the middle of each side in meters. The two in the southeast sit lower and have tracery.
    const at = (list) => list.map(([p, y, r]) => [(p - 0.5) * X, y, r, 3.2]);
    front(side([0, 0], [X, 0]), 17, at([[0.103, 16.2, 4.7], [0.241, 16.2, 4.7], [0.389, 16.2, 4.7], [0.625, 16.2, 4.7], [0.768, 14.4, 4.7], [0.919, 14.4, 4.7]]), [0.062, 0.198, 0.336, 0.56, 0.668, 0.946].map((p) => (p - 0.5) * X));
    front(side([0, N], [0, 0]), 18, [-28.5, -19, -9.5, 9.5, 19, 28.5].map((u) => [u, 16.2, 4.7, 3.2]), [-32.5, -23.7, -14.2, -5.4, 5.4, 14.2, 23.7, 32.5]);
    // The canal side: brick at the corner, then pale stone, with rows of windows.
    const EN = 103, canal = side([X, 0], [X + 2.5, EN]), CL = canal.long / 2, rows = (f, u0, u1, step, list, m, frame = WHITE) => { for (const u of spread(u0, u1, max(1, round((u1 - u0) / step)))) for (const [y0, y1, w] of list) { k.block(frame, f, u - w / 2 - 0.22, u + w / 2 + 0.22, y0 - 0.25, y1 + 0.3, 0, 0.14); k.pane(m, f, u - w / 2, u + w / 2, y0, y1, 0.16); } };
    k.pane("brick #956452", canal, -CL, -CL + 14, 0, G - 1.6, 0); k.pane("stone #d8d1c3", canal, -CL + 14, CL, 0, G - 1.6, 0); k.block(WHITE, canal, -CL, CL, 0, 1.8, 0, 0.25);
    rows(canal, -CL + 2, -CL + 13, 5, [[3, 5.4, 1.4], [8.2, 11, 1.5], [15, 19, 2]], GLASS); rows(canal, -CL + 15, CL - 1, 4.2, [[2.6, 4.6, 1.3], [7.4, 10.4, 1.5], [12.6, 15.8, 1.6], [18, 20.8, 1.6]], GLASS); for (const y of [6, 11.6, 17]) k.block(WHITE, canal, -CL + 14, CL, y, y + 0.4, 0, 0.3); k.mould(WHITE, canal, -CL, CL, [[0, G - 1.9], [0.45, G - 1.5], [0.45, G - 1.2], [-1, G - 1.2]]);
    // Around the courtyard: arcades below, and brick or pale stone above.
    const court = [[[18.2, 27.8], [52.9, 27.8], BRICK], [[52.9, 27.8], [52.9, 76.7], "stone #d9d2c4"], [[18.6, N], [18.2, 27.8], BRICK]];
    for (const [a, b, m] of court) {
      const f = side(b, a), L = f.long / 2, P = spread(-L + 0.4, L - 0.4, round(f.long / 3.9)), t = (f.long - 0.8) / P.length;
      k.wall(WHITE, f, -L, L, 0, 6, 0, P.map((u) => ({ u0: u - t / 2 + 0.45, u1: u + t / 2 - 0.45, y0: 0, y1: 5, deep: 0.8, arch: true, open: true, fill: (h, e) => k.pane(DEEP, f, h.u0, h.u1, h.y0, h.y1, e - 2.5) })));
      k.wall(WHITE, f, -L, L, 6, 12, 0, P.map((u) => ({ u0: u - t / 2 + 0.45, u1: u + t / 2 - 0.45, y0: 6.9, y1: 11, deep: 0.8, arch: true, rise: t * 0.42, fill: (h, e) => k.pane(DEEP, f, h.u0, h.u1, h.y0, h.y1, e - 2) })));
      k.pane(m, f, -L, L, 12, G, 0); rows(f, -L + 1, L - 1, m === BRICK ? 7 : 3.9, [[14.5, 18.6, m === BRICK ? 2.4 : 1.5], ...(m === BRICK ? [] : [[20.4, 23, 1.4]])], GLASS);
      for (const y of [6, 12, G - 0.5]) k.block(WHITE, f, -L, L, y - 0.15, y + 0.35, 0, 0.35);
    }
    for (const [a, b] of [[[18.6, N], [0, N]], [[X + 2.5, EN], [53.2, EN]], [[53.2, EN], [52.9, 76.7]]]) { const f = side(a, b), L = f.long / 2; k.pane(BRICK, f, -L, L, 0, G, 0); if (a[0] > 20) { rows(f, -L + 1.5, L - 1.5, 5, [[3, 5.2, 1.3], [8, 10.6, 1.5], [14.5, 18, 1.7]], GLASS); for (const y of [6.4, 12]) k.block(WHITE, f, -L, L, y, y + 0.35, 0, 0.25); k.block(WHITE, f, -L, L, G - 0.6, G, 0, 0.35); } }
    // Low roofs of lead over the three wings, highest 5 m above the gutter, and tiles at the far end of the canal wing.
    const R = 30.6, roof = (m, ...p) => { const q = p.map(([x, y, z]) => k.xyz([x, y], z)); if (q.length === 4) s.quad(m, ...q); else s.tri(m, ...q); }, z = G + 0.05, g = [[9.3, 13.9], [63.5, 13.9]], E1 = 76, xe = (y) => X + (2.5 * y) / EN;
    roof(LEAD, [0.2, 0.2, z], [X, 0.2, z], [...g[1], R], [...g[0], R]); roof(LEAD, [0.2, N, z], [0.2, 0.2, z], [...g[0], R], [9.3, N, R]); roof(LEAD, [18.2, 27.8, z], [18.6, N, z], [9.3, N, R], [...g[0], R]); roof(LEAD, [52.9, 27.8, z], [18.2, 27.8, z], [...g[0], R], [...g[1], R]);
    roof(LEAD, [X, 0.2, z - 1.2], [xe(E1), E1, z - 1.2], [64.5, E1, R], [...g[1], R]); roof(LEAD, [52.9, E1, z], [52.9, 27.8, z], [...g[1], R], [64.5, E1, R]); roof(TILE, [xe(E1), E1, z - 1.2], [X + 2.5, EN, z - 1.2], [64.8, EN - 9, R - 1], [64.5, E1, R - 1]); roof(TILE, [53.2, EN, z - 0.3], [52.9, E1, z - 0.3], [64.5, E1, R - 1], [64.8, EN - 9, R - 1]); roof(TILE, [X + 2.5, EN, z - 1.2], [53.2, EN, z - 0.3], [64.8, EN - 9, R - 1]);
    roof(BRICK, [18.6, N, G], [0, N, G], [9.3, N, R]); roof(BRICK, [xe(E1), E1, z - 1.2], [52.9, E1, z], [64.5, E1, R]);
    for (const y of [36, 58]) k.square("brick #8c5b49", 60, y, [[0.6, 27], [0.6, 32], [0.9, 32.2], [0.9, 32.6]]);
    return save(k, "doge-s-palace", "Doge's Palace", "w138803915", [45.433491, 12.34001], 15.55, "The outline, the courtyard, the gutter at 25.5 m and the ridge at 30.6 m are from the region's survey. The 17 arches on the water and the 18 on the Piazzetta are counted on it.wikipedia (read December 30, 2026). Windows, tracery and the crest are estimated from openly licensed photos. The courtyard's walls are simplified, and the carvings are plain stand-ins.");
  },

  // x runs along the nave toward the altar, y to the north. The front is in the west.
  async basilica() {
    const k = gothic(), MARBLE = "stone #d8cdb9", WARM = "stone #c6b296", MOSAIC = "gold #a98d4c", BLUE = "paint #33496f", DARK = "stone #3b3733";
    const mass = (m, x0, x1, y0, y1, z, roof = 0, along = true) => {
      const b = box(x0, x1, y0, y1); for (const f of sides(b)) { k.pane(m, f, -f.long / 2, f.long / 2, 0, z, 0); k.block(WHITE, f, -f.long / 2, f.long / 2, z - 0.5, z, 0, 0.3); }
      if (!roof) return k.lid(LEAD, b, z);
      // A round roof of lead, like the vault under it.
      const N = 8, [c, w, a, e] = along ? [(y0 + y1) / 2, (y1 - y0) / 2, x0, x1] : [(x0 + x1) / 2, (x1 - x0) / 2, y0, y1], at = (i, l) => { const t = (i / N) * PI, o = c - w * cos(t), h = z + roof * sin(t); return along ? k.xyz([l, o], h) : k.xyz([o, l], h); }, mid = (l) => (along ? k.xyz([l, c], z) : k.xyz([c, l], z));
      for (let i = 0; i < N; i++) {
        const q = [at(i, a), at(i, e), at(i + 1, e), at(i + 1, a)], g = [at(i, a), at(i + 1, a), mid(a)], h = [at(i, e), at(i + 1, e), mid(e)];
        k.s.quad(LEAD, ...(along ? q : q.reverse())); k.s.tri(m, ...(along ? g : g.reverse())); k.s.tri(m, ...(along ? h.reverse() : h));
      }
    };
    /** A curve that swings up to a point, as a row of [u, z]. */
    const ogee = (u, w, z, tip) => { const half = [[-w, z], [-w * 0.94, z + w * 0.38], [-w * 0.74, z + w * 0.72], [-w * 0.45, z + w * 0.98], [-w * 0.2, z + w * 1.16 + (tip - z - w * 1.2) * 0.35], [0, tip]]; return [...half, ...half.slice(0, -1).toReversed().map(([a, b]) => [-a, b])].map(([a, b]) => [a + u, b]); };
    const bow = (u, r, z, n = 14) => Array.from({ length: n + 1 }, (_, i) => [u + r * cos((i / n) * PI), z + r * sin((i / n) * PI)]);
    const spot = (f, u, d) => { const [x, , z] = f.at(u, 0, d); return [x, -z]; };
    /** One side with deep portals below, a terrace over them, and gables above that stand back by `back`. */
    const front = (f, g, bays, high) => {
      const L = f.long / 2;
      k.wall(MARBLE, f, -L, L, 0, 12.3, 0, bays.map(({ u, w, main }) => ({ u0: u - w, u1: u + w, y0: 0, y1: main ? 12 : 9.9, deep: 2.6, arch: true, rise: w, fill: (h, e) => {
        k.pane(MARBLE, f, h.u0, h.u1, 0, h.y1, e); const spring = h.y1 - w; k.face(MOSAIC, f, bow(u, w * 0.94, spring), e + 0.06); k.block(WHITE, f, h.u0, h.u1, spring - 0.35, spring, e, e + 0.35);
        k.face(DARK, f, k.arched(u, w * (main ? 0.85 : 0.6), 0, spring - 0.9, w * 0.3), e + 0.12); k.hoop(WHITE, f, [u, spring - 0.9 - w * 0.3], [[w * (main ? 0.6 : 0.46), 0.05 + e], [w * (main ? 0.6 : 0.46), 0.3 + e], [w * (main ? 0.44 : 0.32), 0.3 + e]], 14);
      } })));
      for (const { u, w, main } of bays) {
        k.slab(WHITE, f, [...bow(u, w + 0.75, (main ? 12 : 9.9) - w), ...bow(u, w, (main ? 12 : 9.9) - w).toReversed()], 0, 0.3);
        // Columns of colored marble in two rows, on both sides of every portal.
        for (const e of [-1, 1]) for (const [d, o] of [[-0.35, 0.35], [-1.2, 0.05], [0.35, 0.8]]) for (const [z0, z1] of [[0.4, 3.9], [4.3, 7]]) column(k, z0 > 1 ? "stone #a59a90" : "stone #8e8378", spot(f, u + e * (w - 0.3 + o), d), 0.24, z0, z1, 7);
      }
      k.block(WHITE, f, -L, L, 12, 12.4, -0.3, 0.45); railing(k, f, -L, L, 12.4, 0.2, { high: 1.05, pitch: 0.5 });
      // The upper front.
      const M = g.long / 2; k.pane(MARBLE, g, -M, M, 12.3, 17.6, 0);
      for (const { u, w, main } of bays) {
        const r = w + (main ? 0.2 : 0.25), z = main ? 16.3 : 15.6, tip = main ? high : 21.4;
        k.slab(main ? BLUE : WHITE, g, ogee(u, r + 0.55, z, tip), -0.8, 0.25); k.slab(WHITE, g, [...bow(u, r + 0.25, z), ...bow(u, r - 0.3, z).toReversed()], 0.25, 0.5);
        k.face(main ? GLASS : MOSAIC, g, bow(u, r - 0.3, z), 0.3); if (main) { k.pane(GLASS, g, u - r + 0.3, u + r - 0.3, 13, z, 0.3); for (const v of [-0.33, 0.33]) k.block(WHITE, g, u + v * r - 0.12, u + v * r + 0.12, 13, z + r * 0.85, 0.3, 0.45); } else { k.face(DARK, g, k.arched(u, 1.3, 12.7, 15, 0.65), 0.05); k.block(WHITE, g, u - r, u + r, z - 0.3, z, 0, 0.45); }
        // Leaves of white stone climb along the gable, up to a statue.
        const line = ogee(u, r + 0.6, z, tip); for (const [a, b] of line) k.square(WHITE, ...spot(g, a, -0.1), [[0.2, b - 0.1], [0.26, b + 0.35], [0.03, b + 0.85]]);
        statue(k, WHITE, spot(g, u, -0.2), tip, main ? 3 : 2);
      }
      // Between the gables stand small towers with a statue inside and a spire.
      const ends = [-M + 0.6, ...bays.slice(1).map((b, i) => (bays[i].u + bays[i].w + b.u - b.w) / 2), M - 0.6];
      for (const u of ends) { const c = spot(g, u, 0.1); k.square(WHITE, ...c, [[0.62, 12.4], [0.62, 18.4], [0.8, 18.6], [0.8, 18.9]]); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.turned(WHITE, c[0] + i * 0.5, c[1] + j * 0.5, [[0.12, 18.9], [0.12, 21]], 6); statue(k, WHITE, c, 18.9, 1.7); k.square(WHITE, ...c, [[0.72, 21], [0.72, 21.4]]); k.turned("stone #b9b3a6", ...c, [[0.6, 21.4], [0.04, 24.8]], 8); }
    };
    // The masses, each as high as its surveyed gutter: the west end, the arms of the cross, and the lower rooms around them.
    mass(WARM, -25.4, -10, -24.6, 23, 17.4); mass(WARM, -20, 5, -11.9, 12.5, 19.1, 4.2); mass(WARM, -11, 3.5, -18.2, 22.6, 15.6); mass(WARM, 2.4, 28.4, -34.4, 28.8, 18.4, 4, false); mass(WARM, 23.5, 46.5, -19, 11.2, 18.1, 4.3); mass(WARM, 28, 55.5, -2.7, 8.6, 9.5); mass(WARM, -10, 20, -33.8, -17.6, 10.6);
    for (const f of [side([28.4, 28.8], [2.4, 28.8]), side([2.4, -34.4], [28.4, -34.4])]) for (const u of [-7.5, 0, 7.5]) { k.face(DARK, f, k.arched(u, 2.2, 11.5, 16.4, 1.1), 0.05); k.hoop(WHITE, f, [u, 15.3], [[1.5, 0], [1.5, 0.2], [1.15, 0.2]], 14); }
    front(side([-30.3, 23.5], [-30.3, -24.6]), side([-26, 23.2], [-26, -24.3]), [[18, 3.3], [10, 3.1], [-0.6, 4.9, true], [-11.3, 3.1], [-19.1, 3.1]].map(([y, w, main]) => ({ u: -0.55 - y, w, main })), 24.6);
    front(side([-30.3, -25], [-9.9, -25]), side([-29.5, -23.6], [-10, -23.6]), [[-8, 1.7], [-1.9, 3.3], [6.1, 3.1]].map(([u, w]) => ({ u, w })), 21.4);
    front(side([1.6, 24], [-30.3, 24]), side([1, 22.9], [-29.5, 22.9]), [-11.4, -4, 3.6, 11.2].map((u) => ({ u, w: 2.7 })), 21.4);
    k.lid(LEAD, box(-30.2, -20, -25, 24), 12.35); for (const [a, b] of [[[-30.3, -24.6], [-30.3, -25]], [[-30.3, 24], [-30.3, 23.5]]]) { const f = side(a, b); k.pane(MARBLE, f, -f.long / 2, f.long / 2, 0, 12.3, 0); }
    // Five domes. The survey gives the middle, the width, the foot and the top of each.
    for (const [x, y, r, foot, top] of [[-3.5, -2.6, 7.1, 25.4, 39.1], [15.2, -3.4, 7.4, 25.1, 42.3], [15.9, 16.4, 6.6, 24, 36.5], [14.6, -23.6, 6.6, 23.9, 36.3], [33.4, -3.8, 7.3, 23.9, 37.3]]) {
      const c = [x, y], tall = r * 0.66, high = top - tall, drum = high - r * 1.06;
      for (const f of sides(box(x - r - 0.6, x + r + 0.6, y - r - 0.6, y + r + 0.6))) k.pane(WARM, f, -r - 0.6, r + 0.6, 15, foot - 0.6, 0); k.lid(LEAD, box(x - r - 0.6, x + r + 0.6, y - r - 0.6, y + r + 0.6), foot - 0.6);
      k.lathe(WARM, c, 24, [[r - 0.15, foot - 0.6], [r - 0.15, max(drum, foot + 0.4)]], 0, false); k.lathe(WHITE, c, 24, [[r - 0.15, max(drum, foot + 0.4) - 0.3], [r + 0.2, max(drum, foot + 0.4)], [r, max(drum, foot + 0.4) + 0.15]], 0, false);
      for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI, d = [cos(a), sin(a)], q = r - 0.12, f = side([x + d[0] * q + d[1], y + d[1] * q - d[0]], [x + d[0] * q - d[1], y + d[1] * q + d[0]]); if (drum - foot > 1.6) k.face(DARK, f, k.arched(0, 0.9, foot, drum - 0.6, 0.45), 0.08); }
      dome(k, LEAD, c, r, max(drum, foot + 0.4), high, 1, 24, "lead #899094");
      // A small onion of lead on eight columns, and a gilded cross.
      const z = high - 0.15, b = r * 0.17; k.lathe(LEAD, c, 12, [[b * 1.25, z], [b * 1.25, z + 0.35]]); k.lathe(DEEP, c, 8, [[b * 0.62, z + 0.3], [b * 0.62, z + tall * 0.4]]); for (let i = 0; i < 8; i++) k.turned(WHITE, x + b * cos((i / 4) * PI), y + b * sin((i / 4) * PI), [[0.1, z + 0.3], [0.1, z + tall * 0.4]], 6);
      k.lathe(LEAD, c, 12, [[b * 1.1, z + tall * 0.4], [b * 1.5, z + tall * 0.55], [b * 1.35, z + tall * 0.7], [b * 0.6, z + tall * 0.86], [0.08, top]]); k.square(GOLD, x, y, [[0.07, top - 0.1], [0.05, top + 2.6]]); for (const h of [1.1, 1.8]) k.square(GOLD, x, y, [[0.55 - h * 0.12, top + h], [0.55 - h * 0.12, top + h + 0.12]]);
    }
    return save(k, "st-mark-s-basilica", "St Mark's Basilica", "w138800932", [45.434545, 12.339705], 18.7, "The outline, the gutters and the middle, the width and the top of each dome are from the region's survey: 42.3 m for the one in the middle. Portals, gables, small towers and lanterns are estimated from openly licensed photos, and so are the crosses, which the survey doesn't show. The mosaics are plain gold, and the statues are plain stand-ins.");
  },

  // x runs along the bridge toward the southeast, y to its left.
  async rialto() {
    const k = gothic(), { s } = k, L = 23.8, W = 11.45, TOP = 6.79, FLAT = 3.7, FOOT = 23.8, slope = (x) => max(0, TOP * (1 - max(0, abs(x) - FLAT) / (FOOT - FLAT)));
    const R = 14, RISE = 5.9;
    // A flat round arch, 28 m wide. Its real curve is a part of a circle.
    const rad = (R * R + RISE * RISE) / (2 * RISE), under = (x) => (abs(x) < R ? sqrt(rad * rad - x * x) - (rad - RISE) : 0);
    const xs = [...new Set([-L, ...Array.from({ length: 29 }, (_, i) => -R + i), -FLAT, FLAT, L])].sort((a, b) => a - b);
    for (const e of [-1, 1]) {
      const f = e < 0 ? side([-L, -W], [L, -W]) : side([L, W], [-L, W]), u = (x) => -e * x;
      for (let i = 0; i + 1 < xs.length; i++) {
        const [a, b] = [xs[i], xs[i + 1]], q = [[a, under(a)], [b, under(b)], [b, slope(b) + 0.1], [a, slope(a) + 0.1]], p = q.map(([x, y]) => f.at(u(x), y, 0));
        s.quad(WHITE, ...(e < 0 ? p : p.reverse()));
        // The ring of the arch stands out a little, and so does the ledge under the rail.
        if (abs(a) <= R && abs(b) <= R) { const r = [[a, under(a)], [b, under(b)], [b * 1.075, under(b) + 0.95], [a * 1.075, under(a) + 0.95]].map(([x, y]) => f.at(u(x), y, 0.14)); s.quad(PALE, ...(e < 0 ? r : r.reverse())); }
        const g = [[a, slope(a) - 0.25], [b, slope(b) - 0.25], [b, slope(b) + 0.15], [a, slope(a) + 0.15]], o = (d) => g.map(([x, y]) => f.at(u(x), y, d)), out = o(0.45), back = o(0);
        s.quad(WHITE, ...(e < 0 ? out : [...out].reverse())); const lid = [out[3], out[2], back[2], back[3]], low = [back[0], back[1], out[1], out[0]]; s.quad(WHITE, ...(e < 0 ? lid : lid.reverse())); s.quad(WHITE, ...(e < 0 ? low : low.reverse()));
      }
      // The outer rail climbs with the stairs.
      const N = 86; for (let i = 0; i < N; i++) { const x = -L + ((i + 0.5) * 2 * L) / N, y = slope(x) + 0.1; k.block(WHITE, f, u(x) - 0.09, u(x) + 0.09, y, y + 0.95, -0.12, 0.1); if (i % 9 === 4) k.block(WHITE, f, u(x) - 0.22, u(x) + 0.22, y, y + 1.2, -0.2, 0.2); }
      for (const [a, b] of [[-L, -FLAT], [-FLAT, FLAT], [FLAT, L]]) { const y = (x) => slope(x) + 1; k.slab(WHITE, f, e < 0 ? [[a, y(a)], [b, y(b)], [b, y(b) + 0.2], [a, y(a) + 0.2]] : [[-b, y(b)], [-a, y(a)], [-a, y(a) + 0.2], [-b, y(b) + 0.2]], -0.2, 0.2); }
    }
    for (let i = 0; i + 1 < xs.length; i++) if (abs(xs[i]) <= R && abs(xs[i + 1]) <= R) { const [a, b] = [xs[i], xs[i + 1]]; s.quad(SHADE, k.xyz([a, -W], under(a)), k.xyz([a, W], under(a)), k.xyz([b, W], under(b)), k.xyz([b, -W], under(b))); }
    // Steps of gray stone with white edges, as wide as the bridge.
    const STEP = "stone #a1978a";
    const n = 24, run = (FOOT - FLAT) / n, up = TOP / n;
    for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const a = FOOT - run * i, b = a - run, y = up * (i + 1), q = (x, v, z) => k.xyz([e * x, v], z), t = [q(a, -W, y), q(a, W, y), q(b, W, y), q(b, -W, y)], r = [q(a, -W, y - up), q(a, W, y - up), q(a, W, y), q(a, -W, y)]; s.quad(STEP, ...(e > 0 ? t : t.reverse())); s.quad(WHITE, ...(e > 0 ? r : r.reverse())); }
    s.quad(STEP, k.xyz([-FLAT, -W], TOP), k.xyz([FLAT, -W], TOP), k.xyz([FLAT, W], TOP), k.xyz([-FLAT, W], TOP));
    // Two rows of shops with arches on both sides, each a step higher than the one before. Their cornice climbs in one line, under a round roof of lead.
    const bay = (23.8 - 3.6) / 6, ROOF = "lead #c0c5c6";
    for (const v of [[2.5, 8], [-9, -3.5]]) for (const e of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const a = 3.6 + bay * i, b = a + bay, c = (a + b) / 2, lo = slope(b), y = slope(c) + 0.1, top = slope(b) + 4, tall = slope(a) + 4, plan = box(min(e * a, e * b), max(e * a, e * b), v[0], v[1]);
        for (const [j, f] of sides(plan).entries()) {
          const w = f.long / 2;
          if (j % 2) { k.pane(WHITE, f, -w, w, lo - 0.2, j === (e > 0 ? 3 : 1) ? tall : top, 0); continue; }
          k.wall(WHITE, f, -w, w, lo - 0.2, top, 0, [{ u0: -1.12, u1: 1.12, y0: y, y1: y + 3.05, deep: 0.45, arch: true, fill: (h, d) => { k.pane(i % 2 ? WOOD : "wood #4c5a50", f, h.u0, h.u1, h.y0, h.y1 - 1.1, d); k.pane(DEEP, f, h.u0, h.u1, h.y1 - 1.1, h.y1, d); } }]);
          for (const g of [-1, 1]) k.block(WHITE, f, g * (w - 0.15) - 0.15, g * (w - 0.15) + 0.15, y, top, 0, 0.12);
          // The side toward the middle of the bridge is the higher one.
          const h = (j ? 1 : -1) * e, line = (z) => (h < 0 ? [[-w, tall - z], [w, top - z]] : [[-w, top - z], [w, tall - z]]), wedge = h < 0 ? [[-w, top], [w, top], [-w, tall]] : [[-w, top], [w, top], [w, tall]];
          s.tri(WHITE, ...wedge.map(([u, z]) => f.at(u, z, 0))); const [p, q] = line(0.35), [n, m] = line(0); k.slab(WHITE, f, [p, q, m, n], 0, 0.3);
        }
      }
      // One roof climbs over the six shops, round like a barrel.
      const low = slope(23.8) + 4, high = slope(3.6) + 4, mid = (v[0] + v[1]) / 2, wide = (v[1] - v[0]) / 2 + 0.35, N = 8, q = (x, i, z) => k.xyz([e * x, mid - wide * cos((i / N) * PI)], z + 1.35 * sin((i / N) * PI));
      for (let i = 0; i < N; i++) { const p = [q(23.9, i, low), q(23.9, i + 1, low), q(3.6, i + 1, high), q(3.6, i, high)], g = [q(23.9, i, low), q(23.9, i + 1, low), k.xyz([e * 23.9, mid], low)]; s.quad(ROOF, ...(e > 0 ? p : p.reverse())); s.tri(WHITE, ...(e > 0 ? g : g.reverse())); }
    }
    // The two high arches in the middle, open on both sides, with a pediment over each.
    for (const v of [[2.1, 8.4], [-9.3, -3.1]]) {
      const plan = box(-3.7, 3.7, v[0], v[1]), y = TOP, top = 14.6;
      for (const [j, f] of sides(plan).entries()) {
        const w = f.long / 2;
        if (j % 2) { k.wall(WHITE, f, -w, w, y, top, 0, [{ u0: -1.1, u1: 1.1, y0: y, y1: y + 3.4, deep: 0.6, arch: true, open: true }]); continue; }
        k.wall(WHITE, f, -w, w, y, top, 0, [{ u0: -2.1, u1: 2.1, y0: y, y1: y + 6.2, deep: 0.8, arch: true, open: true }]);
        for (const e of [-1, 1]) { k.block(WHITE, f, e * 2.95 - 0.35, e * 2.95 + 0.35, y, top - 0.7, 0, 0.28); k.block(PALE, f, e * 2.95 - 0.45, e * 2.95 + 0.45, y, y + 1, 0, 0.36); }
        k.block(WHITE, f, -w - 0.3, w + 0.3, top - 0.7, top, 0, 0.5); k.slab(WHITE, f, [[-w - 0.3, top], [w + 0.3, top], [0, 16.9]], -0.4, 0.4); k.slab(PALE, f, [[-w + 0.6, top + 0.25], [w - 0.6, top + 0.25], [0, 16.35]], 0.4, 0.46);
      }
      const q = (x, w, z) => k.xyz([x, w], z), [a, b] = [v[0] - 0.3, v[1] + 0.3]; s.quad(ROOF, q(-4, b, top), q(-4, a, top), q(0, a, 16.9), q(0, b, 16.9)); s.quad(ROOF, q(4, a, top), q(4, b, top), q(0, b, 16.9), q(0, a, 16.9));
      k.lid(SHADE, plan, top - 0.6, true);
    }
    const at = [45.438053, 12.335931], turn = -39.7, spot = spotOf(at, turn), along = [-23.8, -18, -12, -FLAT, 0, FLAT, 12, 18, 23.8].map((x) => [...spot(x, 0), max(0.05, round(slope(x) * 100) / 100)]);
    // A bridge's model is counted from its road, which the builder puts 0.2 m lower. So its steps lie just above the path that people walk on.
    for (const p of s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] -= TOP - 0.25;
    return save(k, "rialto-bridge", "Rialto Bridge", "w1287188470", at, turn, "The outline, the rows of shops, the deck 6.8 m above the street and the tops of the roofs are from the region's survey. The arch is 28 m wide, as published (it.wikipedia, read December 30, 2026). The published rise of 7.5 m counts from the water, which this map draws level with the street, so the arch is 5.9 m high here. Steps, shop fronts and the two high arches are estimated from openly licensed photos.", { road: { height: TOP, width: 4.6, across: 4.6, ends: [spot(-23.8, 0), spot(23.8, 0)], along } });
  },

  // The middle of the great dome, with y toward the Grand Canal.
  async salute() {
    const k = gothic(), { s } = k, O = [0, 0], T8 = Math.tan(PI / 8), A = 19.2, dir = (deg) => { const a = (deg * PI) / 180; return [cos(a), sin(a)]; }, along = ([c, e], r, w) => [c * r - e * w, e * r + c * w], block = (d, r0, r1, w0, w1) => [along(d, r0, w0), along(d, r1, w0), along(d, r1, w1), along(d, r0, w1)];
    const cream = "stone #ded5c1";
    k.lathe(PALE, O, 8, [[A + 0.4, 0], [A + 0.4, 2.2], [A, 2.4]], 0, false); k.lathe(cream, O, 8, [[A, 2.4], [A, 16.4]], 0, false); k.lathe(WHITE, O, 8, [[A, 15.8], [A + 0.6, 16.4], [A + 0.6, 16.9], [A - 0.2, 17]], 0, false); k.lathe(LEAD, O, 8, [[A, 17], [13.9, 19.5]], 0, false);
    // Tall windows between the chapels.
    for (let i = 0; i < 8; i++) { const f = sides(ngon(O, A, 8))[i], w = f.long / 2; for (const e of [-1, 1]) { const o = { u: e * (w - 1.05), w: 1.5, y0: 5, y1: 10.6, rise: 0.75 }; k.frame(WHITE, f, o, 0.25, 0.15, { teeth: 0, sill: 0.1 }); k.face(GLASS, f, k.arched(o.u, o.w, o.y0, o.y1, o.rise), 0.06); } }
    /** A chapel that stands out from the octagon: a pediment over a half-round window, on tall pilasters. */
    const chapel = (deg, w = 5.2, far = 23.5) => {
      const d = dir(deg), plan = block(d, A - 1.5, far, -w, w), S = sides(plan), f = S[1];
      for (const g of [S[0], S[2]]) { k.pane(cream, g, -g.long / 2, g.long / 2, 0, 17, 0); k.block(WHITE, g, -g.long / 2, g.long / 2, 16.2, 17, 0, 0.4); k.block(WHITE, g, -g.long / 2, g.long / 2, 9.9, 10.6, 0, 0.3); }
      k.wall(WHITE, f, -w, w, 0, 17, 0, [{ u0: -3.4, u1: 3.4, y0: 11.1, y1: 14.7, deep: 0.5, arch: true, rise: 3.4, fill: (h, e) => { k.face(GLASS, f, k.arched(0, 6.8, h.y0, h.y1, 3.4), e); for (const u of [-1.15, 1.15]) k.block(WHITE, f, u - 0.2, u + 0.2, h.y0, h.y1 - 0.3, e, e + 0.3); } }]);
      k.block(PALE, f, -w - 0.2, w + 0.2, 0, 2.4, 0, 0.35);
      for (const u of [-4.55, -2.1, 2.1, 4.55]) { k.block(WHITE, f, u - 0.45, u + 0.45, 2.4, 9.2, 0, 0.3); k.block(PALE, f, u - 0.6, u + 0.6, 8.5, 9.2, 0, 0.45); }
      for (const [u, h] of [[-3.3, 6.4], [0, 7.6], [3.3, 6.4]]) k.face(SHADE, f, k.arched(u, u ? 1.1 : 1.8, 4.4, h, u ? 0.55 : 0.9), 0.05);
      k.block(WHITE, f, -w - 0.3, w + 0.3, 9.2, 10.2, 0, 0.55); k.block(WHITE, f, -w - 0.3, w + 0.3, 10.2, 10.6, 0, 0.8); for (const e of [-1, 1]) k.block(WHITE, f, e * 4.4 - 0.65, e * 4.4 + 0.65, 10.6, 16.2, 0, 0.25);
      k.block(WHITE, f, -w - 0.4, w + 0.4, 16.2, 17, 0, 0.75); k.slab(WHITE, f, [[-w - 0.4, 17], [w + 0.4, 17], [0, 20.4]], -0.3, 0.75); k.slab(PALE, f, [[-w + 0.9, 17.3], [w - 0.9, 17.3], [0, 19.7]], 0.75, 0.8); k.hoop(SHADE, f, [0, 18.2], [[0.75, 0.86], [0.02, 0.86]], 14);
      const q = (r, v, z) => k.xyz(along(d, r, v), z); s.quad(LEAD, q(13.5, w + 0.3, 17), q(13.5, 0, 20.4), q(far, 0, 20.4), q(far, w + 0.3, 17)); s.quad(LEAD, q(far, -w - 0.3, 17), q(far, 0, 20.4), q(13.5, 0, 20.4), q(13.5, -w - 0.3, 17));
      for (const [u, z] of [[-w, 17], [w, 17], [0, 20.4]]) { const c = along(d, far - 0.1, u); k.square(WHITE, ...c, [[0.4, z], [0.4, z + 0.8]], deg); statue(k, WHITE, c, z + 0.8, 2.6); }
    };
    for (const deg of [0, 45, 135, 180, 225, 315]) chapel(deg);
    // The front on the canal: an arch as high as the wall between columns, over a flight of steps.
    {
      const w = 9.55, far = 23.7, f = side([w, far], [-w, far]), y0 = 2.6;
      for (const e of [-1, 1]) { const g = e > 0 ? side([w, 14], [w, far]) : side([-w, far], [-w, 14]); k.pane(WHITE, g, -g.long / 2, g.long / 2, 0, 17.6, 0); k.block(WHITE, g, -g.long / 2, g.long / 2, 16.6, 17.6, 0, 0.5); }
      k.wall(WHITE, f, -w, w, y0, 17.6, 0, [{ u0: -3.1, u1: 3.1, y0, y1: 14.6, deep: 1.6, arch: true, fill: (h, e) => { k.pane(PALE, f, h.u0, h.u1, h.y0, h.y1, e); k.face("wood #3e4a46", f, k.arched(0, 4, y0, 11.4, 2), e + 0.1); } }, ...[-6.3, 6.3].flatMap((u) => [{ u0: u - 0.9, u1: u + 0.9, y0: 5, y1: 8.6, deep: 0.6, arch: true, fill: (h, e) => k.pane(SHADE, f, h.u0, h.u1, h.y0, h.y1, e) }, { u0: u - 0.9, u1: u + 0.9, y0: 10.6, y1: 14, deep: 0.6, arch: true, fill: (h, e) => k.pane(SHADE, f, h.u0, h.u1, h.y0, h.y1, e) }])]);
      for (const u of [-8.3, -4.3, 4.3, 8.3]) { k.block(WHITE, f, u - 0.95, u + 0.95, y0, 5.2, 0, 1.6); const [x, , z] = f.at(u, 0, 0.75); column(k, WHITE, [x, -z], 0.62, 5.2, 15, 14); k.block(WHITE, f, u - 0.85, u + 0.85, 15, 16.6, 0, 1.45); }
      for (const u of [-6.3, 6.3]) for (const y of [5, 10.6]) { const [x, , z] = f.at(u, 0, -0.3); statue(k, WHITE, [x, -z], y, 2.4); }
      k.block(WHITE, f, -w - 0.3, w + 0.3, 16.6, 17.6, 0, 1.7); k.slab(WHITE, f, [[-5.6, 17.6], [5.6, 17.6], [0, 21.4]], -0.4, 1.5); k.slab(PALE, f, [[-4.3, 17.9], [4.3, 17.9], [0, 20.7]], 1.5, 1.55); k.block(WHITE, f, -w, w, 17.6, 18.8, -0.8, 0.3);
      k.lid(LEAD, box(-w, w, 13, far), 17.7);
      for (const [u, z] of [[-9, 18.8], [-6, 18.8], [6, 18.8], [9, 18.8], [0, 21.4]]) { const [x, , v] = f.at(u, 0, 0); k.square(WHITE, x, -v, [[0.5, z], [0.5, z + 1]]); statue(k, WHITE, [x, -v], z + 1, u ? 2.8 : 3.4); }
      const n = 13, step = y0 / n; for (let i = 0; i < n; i++) { const r = (n - i) * 0.42 + 2, y = step * (i + 1), p = [[-w - r, 17], [w + r, 17], [w + r, 23.7 + r * 0.55], [w + r * 0.45, 23.7 + r], [-w - r * 0.45, 23.7 + r], [-w - r, 23.7 + r * 0.55]]; k.lid(PALE, p, y); for (const [j, g] of sides(p).entries()) if (j) k.pane(SHADE, g, -g.long / 2, g.long / 2, y - step, y, 0); }
    }
    // The drum: eight sides with pairs of arched windows, held by great scrolls.
    const D = 13.6; k.lathe(cream, O, 8, [[D, 17], [D, 29]], 0, false);
    for (const f of sides(ngon(O, D, 8))) {
      const w = f.long / 2;
      for (const u of [-1.85, 1.85]) { const o = { u, w: 2.1, y0: 21.4, y1: 27.2, rise: 1.05 }; k.face(GLASS, f, k.arched(u, o.w, o.y0, o.y1, o.rise), 0.05); k.frame(WHITE, f, o, 0.35, 0.2, { teeth: 0, sill: 0.15 }); }
      for (const u of [-w + 0.55, 0, w - 0.55]) { k.block(WHITE, f, u - 0.42, u + 0.42, 20.4, 28.4, 0, 0.35); k.block(PALE, f, u - 0.55, u + 0.55, 27.7, 28.4, 0, 0.45); }
      k.row(WHITE, f, -w, w, 0.95, 0.4, 29.6, 30.1, 0, 0.75); railing(k, f, -w, w, 30.9, 0.35, { high: 1.3, pitch: 0.6 });
    }
    k.ledge(WHITE, ngon(O, D, 8), [[0, 28.4], [0.5, 28.6], [0.5, 29.6], [0.8, 30.1], [1.1, 30.5], [1.1, 30.9], [-1.5, 30.9]]);
    for (let i = 0; i < 8; i++) for (const e of [-1, 1]) {
      const d = dir(i * 45), v = e * (A * T8 - 1.2), at = (r, y, t) => k.xyz(along(d, r, v + t), y), t = 0.62;
      // A disc at the foot and a curve up to the drum.
      const shape = [[13.4, 18], [19.6, 18], [19.7, 20.4], [19.2, 21.9], [17.9, 22.8], [16.6, 23], [15.7, 23.8], [15.1, 25.2], [14.7, 27.4], [13.4, 27.8]];
      for (const q of [-1, 1]) for (let j = 1; j + 1 < shape.length; j++) { const p = [shape[0], shape[j], shape[j + 1]].map(([r, y]) => at(r, y, q * t)); s.tri(WHITE, ...(q > 0 ? p.reverse() : p)); }
      shape.forEach((a, j) => { const b = shape[(j + 1) % shape.length]; s.quad(WHITE, at(...a, t), at(...a, -t), at(...b, -t), at(...b, t)); });
      for (const q of [-1, 1]) for (const [r0, r1] of [[1.95, 1.65], [1.2, 0.95], [0.5, 0.02]]) for (let j = 0; j < 14; j++) { const p = [[r0, j], [r0, j + 1], [r1, j + 1], [r1, j]].map(([r, n]) => at(17.5 + r * cos((n / 14) * 2 * PI), 20.4 + r * sin((n / 14) * 2 * PI), q * (t + 0.05))); s.quad(SHADE, ...(q > 0 ? p.reverse() : p)); }
      statue(k, WHITE, along(d, 18.3, v), 22.7, 2.8);
    }
    // The great dome of lead with its lantern.
    k.lathe(cream, O, 32, [[12.3, 30.9], [12.3, 35.4]], 0, false); k.lathe(WHITE, O, 32, [[12.3, 35.2], [12.75, 35.6], [13.1, 36.1], [13.1, 36.5], [12.6, 36.6]], 0, false); dome(k, LEAD, O, 12.65, 36.6, 49.2, 2.9, 40, "lead #8f979b");
    const lantern = (c, z, r, tall) => {
      k.lathe(WHITE, c, 16, [[r * 1.35, z - 0.3], [r * 1.35, z + tall * 0.1], [r, z + tall * 0.12]]); k.lathe(DEEP, c, 8, [[r * 0.62, z + tall * 0.1], [r * 0.62, z + tall * 0.62]]);
      for (let i = 0; i < 8; i++) { const d = dir(22.5 + i * 45), p = [c[0] + d[0] * r * 0.85, c[1] + d[1] * r * 0.85]; column(k, WHITE, p, r * 0.13, z + tall * 0.12, z + tall * 0.58, 8); k.turned(WHITE, c[0] + d[0] * r * 1.25, c[1] + d[1] * r * 1.25, [[r * 0.13, z + tall * 0.1], [r * 0.1, z + tall * 0.2], [0.02, z + tall * 0.42]], 6); }
      k.lathe(WHITE, c, 8, [[r * 0.9, z + tall * 0.58], [r * 1.12, z + tall * 0.66], [r * 1.12, z + tall * 0.7], [r * 0.85, z + tall * 0.72]]); dome(k, LEAD, c, r * 0.86, z + tall * 0.71, z + tall, 0.12, 16);
    };
    lantern(O, 49.2, 2.5, 8); statue(k, BRONZE, O, 57.1, 3.1); k.turned(BRONZE, 0, 0, [[0.05, 60], [0.02, 60.6]], 4);
    // The choir: a second dome between two round apses and two bell towers.
    const c = [0.7, -25.1], F = 8.3;
    for (const e of [-1, 1]) {
      const a = [c[0] + e * 8.1, c[1]]; k.lathe(PALE, a, 24, [[7.5, 0], [7.5, 2.4]], 0, false); k.lathe(cream, a, 24, [[7.2, 2.4], [7.2, 24.2]], 0, false); k.lathe(WHITE, a, 24, [[7.2, 23.7], [7.7, 24.3], [7.7, 24.9], [7.1, 25]], 0, false); k.lathe(WHITE, a, 24, [[7.2, 12.4], [7.5, 12.6], [7.5, 13.1], [7.2, 13.2]], 0, false); k.lathe(LEAD, a, 24, [[7.5, 25], [0.05, 28.4]]);
      for (const deg of [-50, 0, 50]) { const d = dir((e > 0 ? 0 : 180) + deg), g = side([a[0] + d[0] * 7.12 + d[1] * 1.2, a[1] + d[1] * 7.12 - d[0] * 1.2], [a[0] + d[0] * 7.12 - d[1] * 1.2, a[1] + d[1] * 7.12 + d[0] * 1.2]); for (const [y0, y1, w] of [[6, 10, 1.5], [15.4, 18, 1.4], [19.6, 21.6, 1.3]]) { k.block(WHITE, g, -w / 2 - 0.25, w / 2 + 0.25, y0 - 0.25, y1 + 0.3, 0, 0.18); k.face(GLASS, g, k.arched(0, w, y0, y1, w / 2), 0.21); } }
    }
    for (const f of sides(box(c[0] - 9, c[0] + 9, -36.2, -14))) { k.pane(cream, f, -f.long / 2, f.long / 2, 0, 25, 0); k.block(WHITE, f, -f.long / 2, f.long / 2, 24.2, 25, 0, 0.4); } k.lid(LEAD, box(c[0] - 9, c[0] + 9, -36.2, -14), 25.05);
    k.lathe(cream, c, 24, [[F, 25], [F, 30.4]], 0, false); k.lathe(WHITE, c, 24, [[F, 30], [F + 0.5, 30.6], [F + 0.5, 31.1], [F, 31.2]], 0, false); dome(k, "lead #8d9294", c, F, 31.2, 40.4, 1.7, 32, "lead #767d80"); lantern(c, 40.4, 1.5, 5.6); statue(k, BRONZE, c, 45.9, 2.7); k.turned(BRONZE, ...c, [[0.04, 48.4], [0.02, 49.2]], 4);
    for (const t of [[9, -33.6], [-7.6, -33.8]]) {
      const h = 2.45, S = sides(box(t[0] - h, t[0] + h, t[1] - h, t[1] + h)); k.lathe(cream, t, 4, [[h, 0], [h, 32.4]], 0, false);
      k.ledge(WHITE, box(t[0] - h, t[0] + h, t[1] - h, t[1] + h), [[0, 32], [0.45, 32.5], [0.45, 32.9], [0, 33]]);
      for (const f of S) { k.wall(WHITE, f, -h, h, 33, 39.4, 0, [-0.95, 0.95].map((u) => ({ u0: u - 0.62, u1: u + 0.62, y0: 34, y1: 38, deep: 0.5, arch: true, fill: (o, e) => k.pane(DEEP, f, o.u0, o.u1, o.y0, o.y1, e) }))); k.hoop(WHITE, f, [0, 29.6], [[1.15, 0], [1.1, 0.12], [0.9, 0.12]], 18); k.face("stone #efece2", f, Array.from({ length: 16 }, (_, i) => [0.95 * cos((i / 16) * 2 * PI), 29.6 + 0.95 * sin((i / 16) * 2 * PI)]), 0.08); }
      k.ledge(WHITE, box(t[0] - h, t[0] + h, t[1] - h, t[1] + h), [[0, 39.2], [0.5, 39.8], [0.5, 40.2], [-0.4, 40.2]]); k.lid(WHITE, box(t[0] - h, t[0] + h, t[1] - h, t[1] + h), 40.2);
      k.lathe(WHITE, t, 16, [[1.75, 40.2], [1.75, 41.8], [2, 42], [2, 42.2]]); dome(k, LEAD, t, 1.85, 42.2, 45, 0.3, 16); k.lathe(WHITE, t, 8, [[0.36, 44.9], [0.36, 45.8], [0.05, 46.4]]); k.turned(BRONZE, ...t, [[0.04, 46.2], [0.03, 46.7]], 4);
    }
    return save(k, "santa-maria-della-salute", "Santa Maria della Salute", "w138801509", [45.430669, 12.334716], 2, "The outline, the octagon, both domes, the bell towers and their heights are from the region's survey: 60.6 m to the top of the great dome's statue, 49.2 m for the smaller dome and 46.7 m for the bell towers. The statues are plain stand-ins. Columns, windows, scrolls and the lanterns are estimated from openly licensed photos.");
  },
};

for (const [id, make] of Object.entries(draw)) if (!only || only === id) await make();
