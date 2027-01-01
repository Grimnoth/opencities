// Draws Munich's landmarks: the Frauenkirche, St. Peter's, the New Town Hall, the Theatinerkirche, Nymphenburg Palace and the Chinese Tower.
//   node site/scripts/art/munich.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as dom, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Outlines and roofs are measured: munich.json holds the roof planes of Bavaria's survey office (LoD2, CC BY 4.0), in meters from `at` and turned so that x runs along each building. Windows, ornaments and colors are estimated from openly licensed photos, which LESSONS.md of the place lists.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { gothic, ngon, square } from "./gothic.mjs";
import { roofs } from "./lod2.mjs";
import { box, grow, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/de/munich", import.meta.url).pathname, { PI, cos, sin, max, min, abs, hypot, round: near, atan2 } = Math;
const SURVEY = JSON.parse(fs.readFileSync(new URL("./munich.json", import.meta.url), "utf8"));
const LDBV = "https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=lod2", CREDIT = "Bavaria's survey office (Bayerische Vermessungsverwaltung)";
const GLASS = "glass #343c44", GOLD = "gold #cfa545", IRON = "metal #3a3d40";

/** The shared tools, with bars whose faces point outward, as in amsterdam.mjs. The shared ones point inward and catch the light on the wrong side. */
function tools() {
  const k = gothic(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return k;
}
async function save(k, id, name, building, which, notes, o = {}) {
  const { at, turn } = SURVEY[which] ?? o;
  k.turn(turn);
  notes = `Drawn in code by site/scripts/art/munich.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`;
  fs.writeFileSync(file, k.save());
  let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
  console.log(`${id}: ${near(n)} triangles, ${k.s.sets.size} colors, ${high.toFixed(1)} m tall`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, name, building, at, by: "trxphxle", credit: CREDIT, source: LDBV, license: "CC-BY-4.0", ...o.more, notes }, console.log);
}
const planesOf = (which, keep = () => true) => SURVEY[which].houses.flatMap((h) => h.planes.map((p) => Object.assign(p, { house: h.id }))).filter((p) => keep(p, max(...p.map((q) => q[2]))));
/** The wall between two spots, seen from outside, with `at(u, y, d)` as in masonry.mjs. */
const side = (a, b) => sides([a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]), (a[1] + b[1]) / 2 + (b[0] - a[0])]])[0];

/** Draws roof planes, and finds the walls under every edge that stands free or above a lower roof. Pieces in one line become one wall, so its windows are spread evenly. `wall(f, low, high, about)` draws one with a level top. */
function house(k, planes, { roof, wall, plain, foot = -0.8, edge }) {
  const { list, on } = roofs(planes), runs = [];
  for (const p of list) {
    const m = roof(p), turn = p.r.reduce((t, [x, y], i) => { const [a, b] = p.r[(i + 1) % p.r.length]; return t + x * b - a * y; }, 0) > 0, ring = turn ? p.r : [...p.r].reverse();
    roofs([p.r]).draw(k.s, { roof: () => m, wall: () => null, foot });
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.12) return;
      const out = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], n = max(1, Math.ceil(l / 0.8)), at = (t) => a.map((v, q) => v + (b[q] - v) * t); let last;
      for (let j = 0; j < n; j++) {
        const c = at((j + 0.5) / n), other = on(c[0] + out[0] * 0.25, c[1] + out[1] * 0.25), low = other === null ? foot : other > c[2] - 0.35 ? null : other - 0.4;
        if (low === null) { last = null; continue; }
        if (last && abs(last.low - low) < 1.2) { last.to = (j + 1) / n; last.low = min(last.low, low); } else runs.push(last = { p, at, from: j / n, to: (j + 1) / n, low, free: other === null, out });
      }
    });
  }
  const level = (r) => abs(r.a[2] - r.b[2]) <= max(0.15, 0.03 * hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]));
  const parts = runs.map((r) => ({ ...r, a: r.at(r.from), b: r.at(r.to) }));
  // Pieces with a level top that follow each other in one line.
  for (let more = true; more;) {
    more = false;
    for (const r of parts) { if (r.gone || !level(r)) continue; const q = parts.find((t) => t !== r && !t.gone && level(t) && hypot(t.a[0] - r.b[0], t.a[1] - r.b[1]) < 0.3 && abs(t.a[2] - r.b[2]) < 0.35 && abs(t.low - r.low) < 1.2 && t.out[0] * r.out[0] + t.out[1] * r.out[1] > 0.995); if (q) { r.b = q.b; r.low = min(r.low, q.low); q.gone = more = true; } }
  }
  for (const r of parts) {
    if (r.gone) continue;
    const f = side(r.a, r.b), high = min(r.a[2], r.b[2]), about = { free: r.free, out: r.out, mid: f.mid, plane: r.p, long: f.long }, L = f.long / 2;
    if (!level(r)) { const m = plain(about); if (m) k.s.quad(m, f.at(-L, r.low), f.at(L, r.low), f.at(L, r.b[2]), f.at(-L, r.a[2])); continue; }
    wall(f, r.low, high, about);
    if (abs(r.a[2] - r.b[2]) > 0.02) k.s.quad(plain(about), f.at(-L, high), f.at(L, high), f.at(L, r.b[2]), f.at(-L, r.a[2]));
    edge?.(f, high, about);
  }
  return on;
}
const span = (u, w, y0, y1, o) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.3, ...o });
/** Glass behind pale bars: `across` panes side by side and `down` above each other. */
const sash = (k, f, across, down, color, bar = 0.09) => (h, d) => {
  const w = h.u1 - h.u0, top = h.arch ? h.y1 - (h.rise ?? w / 2) : h.y1;
  k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1 - 0.01, d);
  for (let i = 1; i < across; i++) { const u = h.u0 + (w * i) / across; k.pane(color, f, u - bar / 2, u + bar / 2, h.y0, top, d + 0.05); }
  for (let j = 1; j <= down; j++) { const y = h.y0 + ((top - h.y0) * j) / down; if (j < down || h.arch) k.pane(color, f, h.u0, h.u1, y - bar / 2, y + bar / 2, d + 0.05); }
};
/** A wall with rows of windows: { y0, y1, w, pitch or n, arch, across, down, frame }, in as many bays as fit. Rows that reach over the top or under the foot are left out. */
function facade(k, f, y0, y1, { wall, trim, bars = "paint #e9e6dc", rows = [], bands = [], edge = 0.6, u0 = -f.long / 2, u1 = f.long / 2 }) {
  const holes = [];
  for (const r of rows) {
    if (r.y1 > y1 - 0.25 || r.y0 < y0 + 0.2) continue;
    const room = u1 - u0 - edge * 2, n = r.n ?? Math.floor(room / r.pitch + 0.35); if (n < 1 || room < r.w) continue;
    for (let i = 0; i < n; i++) {
      const u = u0 + edge + (room * (i + 0.5)) / n; if (r.skip?.(u, i, n)) continue;
      const h = span(u, r.w, r.y0, r.y1, { arch: r.arch, rise: r.rise, deep: r.deep ?? 0.3, open: r.open, fill: r.fill?.(f) ?? sash(k, f, r.across ?? 2, r.down ?? 2, r.bars ?? bars) });
      if (holes.some((q) => q.u0 < h.u1 && q.u1 > h.u0 && q.y0 < h.y1 && q.y1 > h.y0)) continue;
      holes.push(h);
      const e = r.frame ?? 0.22; if (!e) continue;
      k.block(trim, f, h.u0 - e, h.u1 + e, r.y0 - 0.22, r.y0, 0, 0.14);
      if (r.arch) k.frame(trim, f, { u, w: r.w, y0: r.y0, y1: r.y1, rise: r.rise ?? r.w / 2 }, e, 0.08, { teeth: 0, sill: 0 });
      else { for (const q of [-1, 1]) { const a = u + (q * r.w) / 2; k.pane(trim, f, min(a, a + q * e), max(a, a + q * e), r.y0, r.y1, 0.05); } k.block(trim, f, h.u0 - e, h.u1 + e, r.y1, r.y1 + e * 1.3, 0, 0.12); }
      r.over?.(f, u, h);
    }
  }
  k.wall(wall, f, u0, u1, y0, y1, 0, holes);
  for (const [a, b, out = 0.1, m = trim] of bands) if (a > y0 && b <= y1 + 0.01) { let u = u0; for (const h of holes.filter((q) => q.y0 < b && q.y1 > a).sort((p, q) => p.u0 - q.u0)) { if (h.u0 - u > 0.05) k.block(m, f, u, h.u0, a, b, 0, out); u = max(u, h.u1); } if (u1 - u > 0.05) k.block(m, f, u, u1, a, b, 0, out); }
}
/** A dial with a pale ring, a dark middle and gold hands, at ten past ten. */
function clock(k, f, u, y, r, d) {
  k.hoop("paint #e8e4d8", f, [u, y], [[r, d], [r, d + 0.12], [r * 0.6, d + 0.12]], 28); k.hoop("paint #23262b", f, [u, y], [[r * 0.62, d + 0.13], [0.01, d + 0.13]], 28); k.hoop(GOLD, f, [u, y], [[r * 1.06, d], [r * 1.06, d + 0.16], [r * 0.99, d + 0.16]], 28);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, p = (q) => f.at(u + cos(a) * r * q, y + sin(a) * r * q, d + 0.15); k.s.bar("paint #23262b", p(0.66), p(0.94), r * 0.09, 0.03); }
  for (const [a, l] of [[150, 0.55], [30, 0.9]]) k.s.bar(GOLD, f.at(u, y, d + 0.19), f.at(u + cos((a * PI) / 180) * r * l, y + sin((a * PI) / 180) * r * l, d + 0.19), r * 0.1, 0.05);
}
const ball = (k, m, [x, n], y, r) => k.turned(m, x, n, [-0.98, -0.7, -0.3, 0.2, 0.6, 0.95].map((q) => [r * Math.sqrt(1 - q * q), y + q * r]), 12);
const figure = (k, m, [x, n], y, t) => k.turned(m, x, n, [[t * 0.16, y], [t * 0.19, y + t * 0.1], [t * 0.13, y + t * 0.45], [t * 0.17, y + t * 0.72], [t * 0.06, y + t * 0.82], [t * 0.085, y + t * 0.9], [t * 0.02, y + t]], 7);
/** A pointed stone spirelet, light enough to stand in long rows. */
const finial = (k, m, c, y, tall, r = 0.24) => { k.lathe(m, c, 4, [[r, y], [r, y + tall * 0.42], [r * 1.5, y + tall * 0.46], [r * 0.8, y + tall * 0.52], [0.03, y + tall]], 45); };
const spot = (f, u, d) => { const [x, , z] = f.at(u, 0, d); return [x, -z]; };

const draw = {
  // x runs from the towers in the west to the choir in the east.
  async dom() {
    const k = tools(), { s } = k, BRICK = "brick #9d7763", DARK = "brick #876552", STONE = "stone #cfc4ae", TILE = "tiles #b5553a", COPPER = "copper #6fa590", SEAM = "copper #5a8d7a";
    const TOWERS = [[-46.08, -15.95], [-46.5, 9.88]], lattice = { glass: "glass #3b444b", bar: STONE, lights: 3, cross: 1.4 };
    const planes = planesOf("dom", (p, top) => top < 56 && !(top < 18.1 && p.every(([x, y]) => y < -22 || (x < -38 && (y < -18 || y > 12)))));
    house(k, planes, {
      roof: () => TILE, plain: (a) => (a.mid[0] < -38 ? BRICK : a.free ? BRICK : STONE),
      wall(f, y0, y1, { free, out, mid, long }) {
        const L = f.long / 2, west = out[0] < -0.9 && mid[0] < -45;
        if (!free && y1 > 32 && y1 < 34 && !west) {
          // The pale band between the two roofs.
          k.pane(STONE, f, -L, L, y0, y1, 0); if (long > 3) { k.row("stone #a99d87", f, -L, L, 1.25, 0.8, y1 - 1.9, y1 - 0.7, 0.01, 0.03); k.block(STONE, f, -L, L, y1 - 0.45, y1 - 0.05, 0, 0.3); }
          return;
        }
        if (west && y1 > 30) { const h = { u: 0, w: 5.4, y0: 19.6, y1: 31.4, rise: 5 }; k.wall(BRICK, f, -L, L, y0, y1, 0, [k.hole(f, h, 0.8, (q, d) => k.glazing(f, q, d, { ...lattice, lights: 4 }))]); k.frame(STONE, f, h, 0.35, 0.1, { teeth: 0 }); return; }
        if (free && y1 > 26) {
          const n = max(1, near(long / 7.45)), holes = [], frames = [];
          for (let i = 0; i < n; i++) { const u = -L + (long * (i + 0.5)) / n; const h = { u, w: 2.7, y0: 6.2, y1: 23.4, rise: 2.6 }; if (long < 4) continue; holes.push(k.hole(f, h, 0.7, (q, d) => k.glazing(f, q, d, lattice))); frames.push(h); }
          k.wall(BRICK, f, -L, L, y0, y1, 0, holes); for (const h of frames) k.frame(BRICK, f, h, 0.3, 0.07, { teeth: 0, sill: 0.15 });
          for (let i = 0; i <= n; i++) { const u = -L + (long * i) / n; k.block(DARK, f, max(-L, u - 0.35), min(L, u + 0.35), y0, y1 - 1.3, 0, 0.22); }
          k.block(STONE, f, -L, L, 4.6, 5, 0, 0.18); k.row(STONE, f, -L, L, 0.95, 0.5, y1 - 1.5, y1 - 0.8, 0, 0.12); k.block(STONE, f, -L, L, y1 - 0.8, y1 - 0.1, 0, 0.35); return;
        }
        if (west && y1 > 15) {
          // The main door.
          const h = { u: 0.4, w: 4.4, y0: 0, y1: 10.4, rise: 4 }; k.wall(BRICK, f, -L, L, y0, y1, 0, long > 12 ? [{ ...k.hole(f, h, 1.4, (q, d) => { k.face("wood #54392a", f, k.arched(q.u, q.w, q.y0, q.y1, q.rise), d); k.block(STONE, f, q.u - q.w / 2, q.u + q.w / 2, 6, 6.4, d, d + 0.3); }), open: true, side: STONE }] : []);
          if (long > 12) k.frame(STONE, f, h, 0.7, 0.3, { teeth: 0, sill: 0 }); return;
        }
        k.pane(BRICK, f, -L, L, y0, y1, 0); if (free && y1 > 8.5 && long > 5) facade(k, f, y0 + 0.01, y1 - 0.01, { wall: BRICK, trim: STONE, rows: [{ y0: 2.6, y1: 6.6, w: 1.4, pitch: 4, arch: true, rise: 1.3 }] });
      },
    });
    // Small dormers in three rows on both slopes of the roof.
    for (const e of [-1, 1]) for (const [h, n] of [[38, 11], [44, 10], [50, 9]]) for (let i = 0; i < n; i++) { const x = -34 + (69 * i) / n + (h - 38) * 0.3, y = -2.6 + e * (16.2 * (54.36 - h)) / 21.26, w = 0.75, p = (u, v, z) => [x + u, z, -(y + e * v)], face = (m, ...q) => (e < 0 ? s.tri(m, ...q) : s.tri(m, q[0], q[2], q[1])); face("stone #4a342c", p(-w, 0.12, h - 0.05), p(w, 0.12, h - 0.05), p(0, 0.12, h + 0.85)); face(TILE, p(w, 0.14, h - 0.05), p(0, -0.8, h + 0.95), p(0, 0.14, h + 0.88)); face(TILE, p(-w, 0.14, h - 0.05), p(0, 0.14, h + 0.88), p(0, -0.8, h + 0.95)); }
    // The cross on the ridge over the choir.
    k.ball([35.8, -2.6], 54.1, 57.4, 0.35, 59.6, { flag: 0 }); s.bar(GOLD, [35.8, 58.9, 2.1], [35.8, 58.9, 3.1], 0.1);
    TOWERS.forEach((c, t) => {
      const [x, y] = c, R = 6.45, base = box(x - R, x + R, y - 6.65, y + 6.65), LEVELS = [9.2, 18.6, 28, 37.4, 46.8, 57];
      for (const f of sides(base)) {
        const L = f.long / 2, holes = [];
        LEVELS.forEach((top, i) => { if (i) holes.push({ ...span(0, 0.9, top - 5.6, top - 3.4, { arch: true, rise: 0.8, deep: 0.5, fill: (h, d) => k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1 - 0.02, d) }) }); });
        k.wall(BRICK, f, -L, L, -0.8, 57, 0, holes);
        let low = -0.8;
        for (const top of LEVELS) {
          // Pilasters with three shallow grooves on both corners of every stage.
          for (const e of [-1, 1]) { const a = e < 0 ? -L : L - 2.7; k.block(BRICK, f, a, a + 2.7, low, top - 0.9, 0, 0.42); for (const q of [0.5, 1.35, 2.2]) k.pane(DARK, f, a + q - 0.2, a + q + 0.2, low + 0.9, top - 2.2, 0.44); k.row(STONE, f, a + 0.1, a + 2.6, 0.85, 0.5, top - 2, top - 1.1, 0.42, 0.5); }
          k.row(STONE, f, -L + 2.8, L - 2.8, 0.9, 0.5, top - 1.7, top - 0.9, 0, 0.1); k.block(STONE, f, -L - 0.4, L + 0.4, top - 0.8, top - 0.2, 0, 0.6); low = top;
        }
      }
      k.ledge(STONE, base, [[0.6, 56.6], [0.6, 57], [-0.1, 57.5]]);
      // Sloping corners lead to eight sides.
      const eight = ngon(c, 6.25, 8, 0), oct = (r, y0) => ngon(c, r, 8, 0).map((p) => k.xyz(p, y0)); k.lid(BRICK, base, 57.02);
      for (const [i, j] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const p = [x + i * R, y + j * 6.6], a = [x + i * R, y + j * 2.6], b = [x + i * 2.6, y + j * 6.6], m = [x + i * 4.42, y + j * 4.42], q = i * j > 0 ? [a, p, b] : [b, p, a]; s.tri(DARK, k.xyz(q[0], 57.05), k.xyz(q[1], 57.05), k.xyz(m, 59.6)); s.tri(DARK, k.xyz(q[1], 57.05), k.xyz(q[2], 57.05), k.xyz(m, 59.6)); }
      sides(eight).forEach((f, i) => {
        const L = f.long / 2, straight = i % 2 === 0, lancet = { u: 0, w: 1.7, y0: 70.6, y1: 77.6, rise: 1.7 }, holes = [k.hole(f, lancet, 0.8, (q, d) => k.glazing(f, q, d, { ...lattice, lights: 2, cross: 0 }))];
        for (const u of [-1.15, 1.15]) holes.push(k.hole(f, { u, w: 1.15, y0: 82.6, y1: 84.7, rise: 0.62 }, 0.6, (q, d) => { k.face(GLASS, f, k.arched(q.u, q.w, q.y0, q.y1, q.rise), d); }));
        k.wall(BRICK, f, -L, L, 57, 86.6, 0, holes); k.frame(BRICK, f, lancet, 0.35, 0.12, { teeth: 0, sill: 0.2 });
        for (const e of [-1, 1]) k.block(DARK, f, e < 0 ? -L : L - 0.5, e < 0 ? -L + 0.5 : L, 57, 79.6, 0, 0.18);
        k.block(STONE, f, -L, L, 68, 68.5, 0, 0.3); k.row(STONE, f, -L, L, 0.8, 0.45, 67.1, 67.9, 0, 0.1); k.row(STONE, f, -L, L, 0.8, 0.45, 79.7, 80.5, 0, 0.1); k.block(STONE, f, -L - 0.1, L + 0.1, 80.6, 81.4, 0, 0.4); k.row(STONE, f, -L, L, 0.7, 0.4, 85.1, 85.9, 0, 0.1); k.block(STONE, f, -L - 0.1, L + 0.1, 86, 86.6, 0, 0.35);
        if (straight) clock(k, f, 0, 62.9, 2.15, 0.02);
      });
      // Domes of eight soft sides. Copper seams run up them.
      const PROFILE = [[6.3, 86.5], [6.75, 87.6], [6.98, 89], [6.95, 90.4], [6.6, 91.8], [5.95, 93], [5, 94], [3.75, 94.8], [2.2, 95.35], [0.5, 95.65]], N = 48, ring = (r, h, e = 0) => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * PI, part = PI / 4, q = ((a + part / 2) % part) - part / 2, w = (r / cos(q)) * 0.55 + r * 1.03 * 0.45 + e; return k.xyz([x + w * cos(a), y + w * sin(a)], h); });
      s.skin(COPPER, PROFILE.map(([r, h]) => ring(r, h)), { cap: true });
      const rings = PROFILE.map(([r, h]) => ring(r, h, 0.03)); for (let i = 0; i < N; i += 2) for (let j = 0; j + 1 < rings.length - 1; j++) s.bar(SEAM, rings[j][i], rings[j + 1][i], i % 6 ? 0.07 : 0.16);
      k.turned(COPPER, x, y, [[0.75, 95.4], [0.35, 96.1], [0.2, 97.2]], 8); ball(k, GOLD, c, t ? 97.95 : 97.83, 0.62);
    });
    await save(k, "frauenkirche", "Frauenkirche", "w225698612", "dom", "Outline, roofs and the widths of both towers are measured from the survey office's LoD2 roof planes. The towers are 98.57 m and 98.45 m tall (muenchen.de, checked December 27, 2026). Windows, friezes, clocks and colors are estimated from openly licensed photos.");
  },

  // x runs from the tower in the west to the choir in the east.
  async peter() {
    const k = tools(), { s } = k, WALL = "plaster #d5ccb9", TRIM = "stone #c2b8a3", TILE = "tiles #a9543c", COPPER = "copper #7ba48c", SEAM = "copper #668d78", DARK = "stone #2b2a27", BARS = "paint #dcd7ca";
    const X = [-12.75, -6.15], Y = [-3.45, 9.55], C = [-9.4, 3.1], tower = box(X[0], X[1], Y[0], Y[1]), inTower = ([x, y]) => x > X[0] - 0.35 && x < X[1] + 0.35 && y > Y[0] - 0.35 && y < Y[1] + 0.35;
    const pointed = (f, u, w, y0, y1, fill = DARK) => k.hole(f, { u, w, y0, y1, rise: w * 0.9 }, 0.5, (q, d) => k.face(fill, f, k.arched(q.u, q.w, q.y0, q.y1, q.rise), d));
    house(k, planesOf("peter", (p, top) => top < 38), {
      roof: (p) => (p.r.every(([x]) => x < -6) ? COPPER : TILE), plain: () => WALL,
      wall(f, y0, y1, { mid, free, long, out }) {
        if (inTower(mid)) return;
        const L = f.long / 2, west = mid[0] < -6 && out[0] < -0.9;
        if (long < 2.2 || y1 - y0 < 1.5) { k.pane(WALL, f, -L, L, y0, y1, 0); return; }
        if (west && y1 > 25) { k.pane(WALL, f, -L, L, y0, y1, 0); for (const y of [23.4, 27.6]) k.row(TRIM, f, -L + 0.4, L - 0.4, 0.7, 0.4, y, y + 0.7, 0, 0.1); return; }
        const tall = y1 > 22;
        facade(k, f, y0, y1, { wall: WALL, trim: TRIM, bars: BARS, edge: 0.5, rows: tall ? [{ y0: max(y0 + 0.7, 8.2), y1: 22.4, w: 1.9, pitch: 5.6, arch: true, rise: 0.95, across: 3, down: y0 > 12 ? 3 : 8 }] : free && y1 > 7 ? [{ y0: 3.2, y1: min(8, y1 - 0.9), w: 1.7, pitch: 5.6, arch: true, rise: 0.85, across: 3, down: 4 }] : [] });
        if (long > 3 && (tall || free)) k.mould(TRIM, f, -L, L, [[0, y1 - 0.7], [0.15, y1 - 0.6], [0.4, y1 - 0.15], [0.4, y1 - 0.02]]);
      },
    });
    // The tower is twice as wide as it is deep. The shoulders beside it reach 37 m.
    for (const f of sides(tower)) {
      const L = f.long / 2, wide = L > 4, west = wide && f.mid[0] < C[0], n = wide ? 3 : 2, step = wide ? 3.9 : 2.7, holes = [];
      for (let i = 0; i < n; i++) holes.push(pointed(f, (i - (n - 1) / 2) * step, 1.25, 48.9, 53));
      if (west) holes.push(pointed(f, 0.9, 1.1, 23.6, 27), pointed(f, 0.9, 1.7, 9, 12.4, GLASS), { ...span(0.9, 2.6, 0, 5.2, { arch: true, deep: 0.7, fill: (h, d) => k.pane("wood #4a3626", f, h.u0, h.u1, h.y0, h.y1 - 0.01, d) }) });
      k.wall(WALL, f, -L, L, -0.8, 56.1, 0, holes);
      if (west) { k.frame(TRIM, f, { u: 0.4, w: 7, y0: 13.6, y1: 33.2, rise: 6.2 }, 0.45, 0.14, { teeth: 0, sill: 0 }); k.hoop(DARK, f, [0.9, 17.7], [[1.25, 0.03], [0.01, 0.03]], 20); }
      k.block(TRIM, f, -L - 0.1, L + 0.1, 47.7, 48, 0, 0.16);
      for (const y of [46.7, 54.1]) k.row(TRIM, f, -L + 0.7, L - 0.7, 0.7, 0.4, y, y + 0.75, 0, 0.09);
      for (const e of [-1, 1]) k.block(WALL, f, e < 0 ? -L : L - 0.65, e < 0 ? -L + 0.65 : L, 37.6, 55.4, 0, 0.12);
      clock(k, f, west ? -2.6 : 0, 44.2, 2.2, 0.03);
    }
    // The gallery that visitors climb to, with its iron railing.
    k.ledge(TRIM, tower, [[0.12, 55.3], [0.5, 55.7], [1, 56.1], [1, 56.45], [-1.6, 56.46]]);
    for (const f of sides(grow(tower, 0.9))) { const L = f.long / 2; for (const y of [56.6, 57.75]) s.bar(IRON, f.at(-L, y), f.at(L, y), 0.07); for (let u = -L; u < L; u += 0.42) s.bar(IRON, f.at(u, 56.5), f.at(u, 57.75), 0.035); }
    const back = box(-12.2, -6.7, -2.4, 8.6);
    for (const f of sides(back)) { const L = f.long / 2, n = L > 4 ? 5 : 2; facade(k, f, 56.4, 60.6, { wall: WALL, trim: TRIM, edge: 0.4, rows: [{ y0: 57.3, y1: 59.1, w: 0.95, n, arch: true, frame: 0.1, fill: () => (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.01, d) }] }); }
    k.ledge(TRIM, back, [[0, 60.3], [0.35, 60.7], [0.5, 61], [0.5, 61.15], [-0.3, 61.2]]);
    // Copper bends inward to the lantern, as the survey measured it. A dial stands on each side.
    const level = ([a, b, c, d], h) => box(a, b, c, d).map((p) => k.xyz(p, h)), RINGS = [[[-12.3, -6.6, -2.55, 8.75], 61.18], [[-11.98, -6.92, -1.95, 8.15], 62.6], [[-11.7, -7.2, -1.4, 7.6], 64.25], [[-11.2, -7.7, -0.5, 6.7], 65.65], [[-10.9, -7.95, 0.1, 6.1], 66], [[-10.3, -8.5, 1.9, 4.3], 66.5]];
    for (let j = 0; j + 1 < RINGS.length; j++) { const a = level(...RINGS[j]), b = level(...RINGS[j + 1]); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; s.quad(COPPER, a[i], a[n], b[n], b[i]); s.bar(SEAM, a[i], b[i], 0.12); } }
    for (const f of sides(box(-12.05, -6.85, -2.3, 8.5))) { k.block(COPPER, f, -2.2, 2.2, 61.2, 64.9, -2.4, 0.12); k.slab(COPPER, f, [[-2.45, 64.9], [2.45, 64.9], [1.2, 65.7], [0, 65.95], [-1.2, 65.7]], -2.4, 0.3); clock(k, f, 0, 63.05, 1.75, 0.14); }
    // The open lantern, its hood, the needle, and the cross with three arms.
    k.lathe(COPPER, C, 8, [[1.75, 65.9], [1.75, 67], [1.5, 67.2]], 22.5); k.lathe(DARK, C, 8, [[0.55, 67], [0.55, 72.4]], 22.5);
    for (const [x, y] of ngon(C, 1.5, 8, 22.5)) k.turned(COPPER, x, y, [[0.2, 67.1], [0.2, 72.2]], 6);
    for (const f of sides(ngon(C, 1.45, 8, 22.5))) { const L = f.long / 2; k.block(COPPER, f, -L, L, 71.4, 72.4, -0.2, 0.05); k.block(COPPER, f, -L, L, 67.9, 68.05, -0.08, 0.02); }
    k.lathe(COPPER, C, 8, [[1.6, 72.2], [2.1, 72.6], [2.1, 72.95], [1.9, 73.5], [1.5, 74.1], [1.05, 74.6], [0.9, 75.3], [0.62, 77.5], [0.4, 81.5], [0.2, 86.2]], 22.5);
    ball(k, GOLD, C, 86.75, 0.55); const [cx, cy] = C; s.bar(GOLD, [cx, 87.2, -cy], [cx, 91, -cy], 0.12); for (const [y, w] of [[88.4, 0.85], [89.3, 0.65], [90.2, 0.42]]) s.bar(GOLD, [cx, y, -cy - w], [cx, y, -cy + w], 0.11);
    await save(k, "st-peter", "St. Peter", "w228534603", "peter", "Outline, roofs and the tower's stages up to 74 m are measured from the survey office's LoD2 roof planes. The church is 91 m tall to the tip of the cross (de.wikipedia.org, checked December 27, 2026), so the needle's upper part is estimated. Windows, dials, friezes and colors are estimated from an openly licensed photo.", { more: { replaces: ["r3061029"] } });
  },

  // x runs along Marienplatz from west to east, y away from the square.
  async rathaus() {
    const k = tools(), { s } = k, PALE = "ashlar #c9bfa8", STONE = "stone #d3cab5", SHADE = "stone #b5aa94", RED = "brick #97705a", SLATE = "slate #5d5753", COPPER = "copper #63917c", BARS = "stone #c4b99f";
    const T = [-23.95, -41.15], cut = ([x, y]) => x > -29.8 && x < -18.1 && y < -35.6;
    const spire = (p) => p.length < 5 && max(...p.map((q) => q[2])) > 23 && min(...p.map((q) => q[1])) < -41, rows3 = [{ y0: 7.6, y1: 10.4, w: 2.5, pitch: 4.7, across: 3, down: 2, deep: 0.45 }, { y0: 11.9, y1: 14.7, w: 2.5, pitch: 4.7, across: 3, down: 2, deep: 0.45 }, { y0: 16.1, y1: 18.6, w: 2.5, pitch: 4.7, across: 3, down: 2, deep: 0.45 }];
    const planes = planesOf("rathaus", (p, top) => top < 54 && !(p.every(cut) && top > 33) && !spire(p));
    const dark = (f) => (h, d) => { k.pane("glass #2e3338", f, h.u0, h.u1, h.y0, h.y1 - 0.01, d); k.pane(BARS, f, h.u0, h.u1, 3, 3.15, d + 0.05); k.pane(BARS, f, (h.u0 + h.u1) / 2 - 0.05, (h.u0 + h.u1) / 2 + 0.05, 0, 3, d + 0.05); };
    const crown = (f, y, pitch, tall, m = STONE, low = -f.long / 2, high = f.long / 2) => { const n = max(1, near((high - low) / pitch)); for (let i = 0; i <= n; i++) finial(k, m, spot(f, low + ((high - low) * i) / n, 0.05), y, tall, 0.26); };
    const parapet = (f, y, a = -f.long / 2, b = f.long / 2, d = 0.25) => { k.block(STONE, f, a, b, y + 1.05, y + 1.25, d - 0.2, d); k.block(STONE, f, a, b, y - 0.35, y + 0.12, 0, d + 0.12); k.row(STONE, f, a, b, 0.55, 0.2, y + 0.1, y + 1.06, d - 0.16, d - 0.04); };
    house(k, planes, {
      roof: (p) => (p.low > 5 && p.low < 15 && max(...p.r.map((q) => q[2])) < 16 ? "metal #7d8285" : SLATE),
      plain: (a) => (a.mid[0] > 1 ? RED : PALE),
      wall(f, y0, y1, { out, mid, free, long, plane }) {
        const L = f.long / 2, front = out[1] < -0.98 && mid[1] < -41, east = mid[0] > 1, wall = east ? RED : PALE;
        if (mid[0] > -30.2 && mid[0] < -17.8 && mid[1] < -35 && y1 > 33) return;
        if (abs(out[1]) > 0.9 && mid[1] < -43 && mid[0] - L > 10.5 && mid[0] + L < 31.8) return;
        if (front && y1 < 7) {
          // The arcade along the square.
          if (long < 2.4) { k.pane(STONE, f, -L, L, y0, y1, 0); return; }
          facade(k, f, y0, y1, { wall: STONE, trim: STONE, edge: 0.3, rows: [{ y0: 0, y1: 5, w: 3.5, pitch: 4.9, arch: true, rise: 2.5, deep: 1.9, open: true, frame: 0.18, fill: () => dark(f) }] }); parapet(f, y1); return;
        }
        if (long < 1.8 || y1 - y0 < 2.4) { k.pane(wall, f, -L, L, y0, y1, 0); return; }
        const tall = y1 > 17.5;
        facade(k, f, y0, y1, { wall, trim: STONE, bars: BARS, edge: 0.35, rows: tall ? [...(front ? [] : [{ y0: 1, y1: 4.9, w: 2.3, pitch: 4.7, arch: true, rise: 1.6, across: 2, down: 2, deep: 0.5 }]), ...rows3, { y0: 20.2, y1: 22, w: 1.5, pitch: 4.7, across: 2, down: 1 }] : [{ y0: y0 + 1.2, y1: y1 - 0.8, w: 1.6, pitch: 4 }], bands: tall ? [[6.3, 6.75, 0.2], [11, 11.3, 0.12], [15.3, 15.6, 0.12]] : [] });
        if (tall && free) { k.row(STONE, f, -L, L, 0.8, 0.45, y1 - 0.9, y1 - 0.4, 0, 0.16); k.block(STONE, f, -L, L, y1 - 0.4, y1 + 0.05, 0, 0.35); }
        if (tall && free && long > 4 && plane.low < 24 && (mid[0] < -52 || mid[0] > 43 || mid[1] > 39 || mid[1] < -41)) { parapet(f, y1, -L, L, 0.3); crown(f, y1, 4.7, 4.2); }
      },
    });
    // Tall slender posts with statues between the windows of the front, and the row of points above them.
    for (const [x0, x1, y, m] of [[-49, -29.8, -43.95, STONE], [-18.1, -3.9, -43.95, STONE], [1.2, 12, -43.55, STONE], [31, 44.6, -43.55, STONE]]) { const f = side([x0, y], [x1, y]), n = near((x1 - x0) / 4.75); for (let i = 0; i <= n; i++) { const u = -f.long / 2 + (f.long * i) / n; k.block(m, f, u - 0.28, u + 0.28, 6.4, 19.6, 0, 0.5); k.block(m, f, u - 0.42, u + 0.42, 14.6, 15.1, 0, 0.8); figure(k, SHADE, spot(f, u, 0.75), 11.6, 2); k.block(m, f, u - 0.4, u + 0.4, 11.2, 11.6, 0, 1); finial(k, m, spot(f, u, 0.35), 19.6, 5, 0.32); } }
    // The gable between two dark spires.
    {
      const f = side([13, -45.35], [29.4, -45.35]), L = f.long / 2, step = [];
      facade(k, f, -0.8, 19.6, { wall: RED, trim: STONE, bars: BARS, edge: 0.4, rows: [{ y0: 0, y1: 5, w: 3.4, n: 3, arch: true, rise: 2.4, deep: 0.55, open: true, fill: () => dark(f) }, { y0: 7.6, y1: 10.9, w: 3.6, n: 3, arch: true, rise: 1.8, across: 3, down: 1, deep: 0.55 }, { y0: 12, y1: 15.1, w: 3.6, n: 3, arch: true, rise: 1.8, across: 3, down: 1, deep: 0.55 }, { y0: 16, y1: 18.9, w: 3.6, n: 3, arch: true, rise: 1.9, across: 3, down: 1, deep: 0.55 }], bands: [[6.3, 6.8, 0.5, STONE], [11.2, 11.7, 0.5, STONE], [15.3, 15.7, 0.4, STONE]] });
      for (const y of [6.8, 11.7]) parapet(f, y, -L, L, 0.55);
      const N = 6, top = 34.2; for (let i = 0; i <= N; i++) { const a = L * (1 - i / (N + 0.6)), y = 19.6 + ((top - 19.6) * i) / N; if (i) step.push([a, y - 1.2]); step.push([a, y]); }
      const right = [[L, 19.4], ...step.slice(1)], points = [...right, ...[...right].reverse().map(([a, b]) => [-a, b])]; k.slab(RED, f, points, -0.9, 0.05);
      step.filter((_, i) => i % 2 === 0).forEach(([a, y], i) => { for (const e of i < N ? [-1, 1] : [-1, 1]) finial(k, STONE, spot(f, e * a, -0.3), y - 0.6, 3.4, 0.3); });
      for (const [y, w, n] of [[20.6, 12.4, 5], [24.6, 8.6, 3], [28.4, 4.2, 1]]) for (let i = 0; i < n; i++) { const u = n > 1 ? -w / 2 + (w * i) / (n - 1) : 0; k.face(GLASS, f, k.arched(u, 1.3, y, y + 2.7, 1.2, 6), 0.08); k.frame(STONE, f, { u, w: 1.3, y0: y, y1: y + 2.7, rise: 1.2 }, 0.3, 0.2, { teeth: 0 }); k.block(STONE, f, u - 0.06, u + 0.06, y, y + 2.2, 0.05, 0.15); }
      for (const y of [23.9, 27.7]) k.block(STONE, f, -L * (y < 25 ? 0.72 : 0.44), L * (y < 25 ? 0.72 : 0.44), y, y + 0.3, 0, 0.25); finial(k, STONE, spot(f, 0, -0.3), top - 0.4, 4.6, 0.4);
      for (const c of [[12.15, -44.5], [30.1, -44.5]]) { k.lathe(STONE, c, 6, [[1, -0.8], [1, 19.4], [1.25, 19.8], [1.25, 20.3], [1, 20.5], [1, 23.6], [1.3, 23.9], [1.3, 24.3]]); k.lathe(SLATE, c, 6, [[1.2, 24.3], [0.85, 26], [0.03, 35.2]]); for (const g of sides(ngon(c, 1, 6))) for (const y of [8, 12.4, 16.2, 21]) k.pane(GLASS, g, -0.3, 0.3, y, y + 1.9, 0.03); k.ball(c, 34.6, 35.6, 0.2, 36.6, { flag: 0 }); }
    }
    // The small turret where the older half meets the younger one.
    { const c = [-3.05, -45]; k.lathe(STONE, c, 6, [[0.85, -0.8], [0.85, 19.6], [1.05, 19.9], [1.05, 20.3], [0.85, 20.5], [0.85, 23], [1.05, 23.3]]); k.lathe(STONE, c, 6, [[0.9, 23.3], [0.03, 29.6]]); for (const g of sides(ngon(c, 0.85, 6))) for (const y of [8, 12.4, 16.2, 20.7]) k.pane(GLASS, g, -0.26, 0.26, y, y + 1.8, 0.03); }
    // The tower on the corner of Weinstrasse.
    {
      const c = [-51.6, -42.9]; k.lathe(PALE, c, 8, [[2, -0.8], [2, 5], [2.5, 6.4], [2.5, 26]]); for (const y of [6.4, 11.1, 15.4, 19.8, 25.6]) k.lathe(STONE, c, 8, [[2.5, y - 0.3], [2.8, y], [2.8, y + 0.35], [2.5, y + 0.5]], 0, false);
      for (const g of sides(ngon(c, 2.5, 8))) { for (const y of [7.5, 12, 16.3, 21]) { k.pane(GLASS, g, -0.6, 0.6, y, y + 2.7, 0.03); k.pane(STONE, g, -0.06, 0.06, y, y + 2.7, 0.07); k.pane(STONE, g, -0.6, 0.6, y + 1.6, y + 1.72, 0.07); } }
      k.lathe(STONE, c, 8, [[2.75, 26.1], [2, 26.4], [2, 31.4], [2.35, 31.8], [2.35, 32.2]]); for (const g of sides(ngon(c, 2, 8))) { k.face(GLASS, g, k.arched(0, 0.95, 27.2, 30.8, 0.9, 6), 0.03); finial(k, STONE, spot(g, g.long / 2, 0.45), 26.3, 3.6, 0.18); finial(k, STONE, spot(g, g.long / 2, 0.15), 32, 2.8, 0.15); }
      k.lathe(STONE, c, 8, [[1.75, 32.2], [0.9, 36.4], [0.05, 41.4]]); k.ball(c, 41, 41.9, 0.22, 43, { flag: 0 });
    }
    // The main tower: a square lower half with stair turrets on its corners, a narrower square with the clock, two rooms of eight sides, and an open spire.
    {
      const H = 5.55, low = square(T, H), mid = square(T, 4.35), pillar = (c, r, y0, y1, tip) => { k.lathe(STONE, c, 8, [[r, y0], [r, y1], [r * 1.25, y1 + 0.3], [r * 1.25, y1 + 0.7], [r * 0.85, y1 + 0.8], [0.04, tip]]); for (const g of sides(ngon(c, r, 8))) for (let y = y0 + 1.6; y < y1 - 2.6; y += 4) k.pane(SHADE, g, -r * 0.24, r * 0.24, y, y + 2.6, 0.03); };
      const arch = (f, u, w, y0, y1, o) => k.hole(f, { u, w, y0, y1, rise: w * 0.85 }, 0.8, (q, d) => k.glazing(f, q, d, { glass: GLASS, bar: STONE, lights: 2, cross: 0, thick: 0.14, ...o }));
      sides(low).forEach((f, i) => {
        const L = f.long / 2, front = i === 0, holes = front ? [{ ...k.hole(f, { u: 0, w: 3.6, y0: 0, y1: 6.4, rise: 3 }, 2.2, (q, d) => k.face("wood #33291f", f, k.arched(0, q.w, q.y0, q.y1, q.rise), d)), open: true }, arch(f, 0, 2.6, 8.4, 12), arch(f, 0, 2.6, 13.4, 16.8)] : [arch(f, 0, 2.6, 23, 28)];
        k.wall(PALE, f, -L, L, -0.8, 34.2, 0, holes.filter((h) => h.u0 > -L)); if (front) { k.frame(STONE, f, { u: 0, w: 3.6, y0: 0, y1: 6.4, rise: 3 }, 0.5, 0.3, { teeth: 0, sill: 0 }); k.slab(STONE, f, [[-2.2, 17.4], [2.2, 17.4], [0, 21.6]], 0, 0.4); }
        for (const y of front ? [7.2, 12.4, 17.2, 33] : [33]) k.block(STONE, f, -L, L, y, y + 0.45, 0, 0.35);
        k.row(SHADE, f, -L + 1.2, L - 1.2, 1.05, 0.6, 31, 32.8, 0.01, 0.05); k.block(STONE, f, -L - 0.5, L + 0.5, 33.9, 34.5, -0.3, 0.7); parapet(f, 34.5, -L - 0.3, L + 0.3, 0.6);
      });
      k.lid(PALE, low, 34.25);
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pillar([T[0] + i * H, T[1] + j * H], 1.05, j < 0 ? -0.8 : 19, 33.6, 42.6); pillar([T[0] + i * 4.2, T[1] + j * 4.2], 0.8, 34.2, 53.8, 60.8); finial(k, STONE, [T[0] + i * 3.3, T[1] + j * 4.5], 54.4, 5, 0.25); finial(k, STONE, [T[0] + i * 4.5, T[1] + j * 3.3], 54.4, 5, 0.25); }
      for (const f of sides(mid)) {
        const L = f.long / 2; k.wall(PALE, f, -L, L, 34.2, 54.4, 0, [arch(f, -1.5, 1.7, 36.4, 41.4), arch(f, 1.5, 1.7, 36.4, 41.4), arch(f, -1.7, 1.2, 50.2, 53), arch(f, 0, 1.2, 50.2, 53), arch(f, 1.7, 1.2, 50.2, 53)]); clock(k, f, 0, 46, 1.95, 0.05); k.block(STONE, f, -L, L, 42.6, 43, 0, 0.3); k.block(STONE, f, -L, L, 49, 49.4, 0, 0.3); for (const e of [-1, 1]) k.block(STONE, f, e * 2.75 - 0.25, e * 2.75 + 0.25, 34.2, 54, 0, 0.3); k.block(STONE, f, -L - 0.3, L + 0.3, 53.8, 54.5, -0.3, 0.55); parapet(f, 54.5, -L, L, 0.5);
      }
      k.lid(PALE, mid, 54.45);
      const room = (r, y0, y1, w, a, b, o = {}) => { for (const f of sides(ngon(T, r, 8))) { const L = f.long / 2; k.wall(PALE, f, -L, L, y0, y1, 0, [arch(f, 0, w, a, b, o)]); k.frame(STONE, f, { u: 0, w, y0: a, y1: b, rise: w * 0.85 }, 0.18, 0.1, { teeth: 0 }); k.block(STONE, f, -L, L, y1 - 0.4, y1 + 0.1, 0, 0.4); s.tri(STONE, f.at(-L * 0.85, y1, 0.35), f.at(L * 0.85, y1, 0.35), f.at(0, y1 + r * 0.85, 0.1)); } for (const p of ngon(T, r + 0.35, 8)) { finial(k, STONE, p, y0 + (y1 - y0) * 0.3, (y1 - y0) * 0.95, 0.26); } };
      room(2.75, 54.4, 62.6, 1.25, 56, 61.2); room(2, 62.6, 69.9, 0.95, 64, 68.8);
      // Eight ribs with open stonework between them.
      const at = (r, y, i) => { const a = ((i + 0.5) / 8) * 2 * PI; return k.xyz([T[0] + r * cos(a), T[1] + r * sin(a)], y), [T[0] + r * cos(a), y, -(T[1] + r * sin(a))]; }, wide = (y) => 1.95 * (1 - (y - 69.9) / 13.4) + 0.12;
      k.lathe(SHADE, T, 8, [[1.45, 69.9], [0.1, 82]]); for (let i = 0; i < 8; i++) { s.bar(STONE, at(wide(69.9), 69.9, i), at(wide(82.2), 82.2, i), 0.24); for (let y = 71.2; y < 82; y += 1.55) { s.bar(STONE, at(wide(y), y, i), at(wide(y), y, i + 1), 0.16); if (y < 80) s.bar(STONE, at(wide(y), y, i), at(wide(y + 1.55), y + 1.55, i + 1), 0.1); k.turned(STONE, at(wide(y), y, i)[0], -at(wide(y), y, i)[2], [[0, y - 0.25], [0.24, y], [0, y + 0.3]], 4); } }
      k.turned(STONE, ...T, [[0.2, 81.8], [0.5, 82.3], [0.35, 82.7], [0.45, 82.9]], 8); figure(k, COPPER, T, 82.9, 2.1);
      // The carillon: a copper bay of two floors with figures.
      const f = side([T[0] - 3, T[1] - H], [T[0] + 3, T[1] - H]), bay = (w, d) => [[-w, 0], [-w, d * 0.45], [-w * 0.45, d], [w * 0.45, d], [w, d * 0.45], [w, 0]].map(([u, q]) => spot(f, u, q)), slab = (w, d, a, b) => { const p = bay(w, d); s.skin(COPPER, [a, b].map((y) => p.map((q) => k.xyz(q, y))), { base: true }); };
      s.skin(COPPER, [[1.4, 0.5, 21.4], [2.4, 1.5, 22.4], [2.7, 1.9, 23.2]].map(([w, d, y]) => bay(w, d).map((q) => k.xyz(q, y))), { base: true });
      slab(2.8, 2, 23.2, 23.6); slab(2.8, 2, 26.5, 27.1); slab(2.6, 1.8, 29.9, 30.5); k.pane("copper #2f3a35", f, -2.5, 2.5, 23.6, 30, 0.08);
      for (const [a, b] of [[23.6, 26.5], [27.1, 29.9]]) for (const p of bay(2.6, 1.85)) k.turned(COPPER, ...p, [[0.17, a], [0.1, a + 0.4], [0.1, b - 0.4], [0.17, b]], 6);
      for (const [u, y, m] of [[-1.3, 23.6, "paint #a8483a"], [0, 23.6, "paint #c79a45"], [1.3, 23.6, "paint #a8483a"], [-1.4, 27.1, "paint #4f7a8c"], [-0.45, 27.6, "paint #7c5a3a"], [0.45, 27.6, "paint #a8483a"], [1.4, 27.1, "paint #4f7a8c"]]) figure(k, m, spot(f, u, 1), y, 1.7);
      s.skin(COPPER, [[2.5, 1.7, 30.5], [1.2, 0.9, 31.4], [0.9, 0.7, 32.4], [0.05, 0.1, 34]].map(([w, d, y]) => bay(w, d).map((q) => k.xyz(q, y)))); for (const p of bay(2.4, 1.7).slice(1, 5)) finial(k, COPPER, p, 30.4, 2.2, 0.16);
    }
    await save(k, "new-town-hall", "New Town Hall", "r147095", "rathaus", "Outline, wings, courtyards and roofs are measured from the survey office's LoD2 roof planes. The tower is 85 m tall (muenchen.de, checked December 27, 2026), and the front on Marienplatz is 98.5 m long there too. Windows, gables, statues, the carillon and colors are estimated from openly licensed photos, with fewer ornaments than the real front has.");
  },

  // x runs from the choir to the front on Odeonsplatz.
  async theatiner() {
    const k = tools(), { s } = k, WALL = "plaster #dcb35f", TRIM = "plaster #e6c57c", BASE = "stone #b9b2a2", ROOF = "metal #4b4f52", DOME = "copper #586a60", DARK = "metal #3d4144", GREEN = "copper #7f9c86", BARS = "paint #5b5a50";
    const C = [-9.29, 3.37], tower = (p) => p.house !== "4957156";
    const planes = planesOf("theatiner", (p, top) => top < 45 && !tower(p));
    const pilasters = (f, y0, y1, us, w = 0.9, d = 0.28) => { for (const u of us) { k.block(TRIM, f, u - w / 2, u + w / 2, y0, y1, 0, d); k.block(TRIM, f, u - w / 2 - 0.14, u + w / 2 + 0.14, y1 - 0.75, y1, 0, d + 0.14); k.block(TRIM, f, u - w / 2 - 0.12, u + w / 2 + 0.12, y0, y0 + 0.4, 0, d + 0.12); } };
    const cornice = (f, y, d = 0.6) => k.mould(TRIM, f, -f.long / 2 - d * 0.6, f.long / 2 + d * 0.6, [[0, y - 0.9], [0.2, y - 0.7], [0.2, y - 0.45], [d, y - 0.1], [d, y + 0.12], [-0.1, y + 0.3]]);
    house(k, planes, {
      roof: (p) => (p.low > 20 && p.low < 23 ? GREEN : p.low < 5 ? "metal #8a8d8c" : ROOF), plain: () => WALL,
      wall(f, y0, y1, { mid, out, long, free }) {
        const L = f.long / 2; if (mid[0] > 31.5 && out[0] > 0.3 && y1 > 14) { return; }
        if (long < 2.2) { k.pane(WALL, f, -L, L, y0, y1, 0); return; }
        if (y1 > 29) { const low = max(y0, y0 > 5 ? y0 : 0); facade(k, f, y0, y1, { wall: WALL, trim: TRIM, bars: BARS, rows: [{ y0: max(19.8, low + 1), y1: 25.6, w: 2.2, pitch: abs(out[0]) < 0.4 ? 7.6 : 5.4, arch: true, rise: 0.9, across: 4, down: 5 }], bands: [[27.4, 27.7, 0.14]] }); cornice(f, y1 - 0.1, 0.55); }
        else { facade(k, f, y0, y1, { wall: WALL, trim: TRIM, bars: BARS, rows: free && y1 > 12 ? [{ y0: 4.6, y1: 7.6, w: 1.5, pitch: 5.2, across: 2, down: 3 }, { y0: 9.4, y1: 12.2, w: 1.5, pitch: 5.2, across: 2, down: 3 }] : [] }); if (free && y1 > 12) cornice(f, y1 - 0.1, 0.35); }
      },
    });
    // The dome: a drum with eight windows between pairs of pilasters, dormers, and a lantern.
    k.lathe(WALL, C, 8, [[9.3, 30], [9.3, 36.2], [9.6, 36.5], [9.6, 37.2], [8.9, 37.5]], 22.5, false);
    for (const f of sides(ngon(C, 8.85, 8, 22.5))) {
      const L = f.long / 2; facade(k, f, 36, 48.4, { wall: WALL, trim: TRIM, bars: BARS, rows: [{ y0: 39.4, y1: 45, w: 2.1, n: 1, arch: true, rise: 0.8, across: 4, down: 5 }], bands: [[37.4, 38, 0.3]] }); pilasters(f, 38, 47.2, [-2.05, 2.05, -L + 0.55, L - 0.55], 0.75, 0.4); k.mould(TRIM, f, -L - 0.4, L + 0.4, [[0, 47.1], [0.5, 47.4], [0.5, 48], [1.1, 48.7], [1.1, 49.1]]); k.mould(GREEN, f, -L - 0.4, L + 0.4, [[1.1, 49.1], [0.1, 49.8]]);
    }
    k.lathe(DOME, C, 16, [[9.1, 49.4], [9.1, 50.2], [9.05, 52], [8.55, 54], [7.6, 55.8], [6.2, 57.1], [4.6, 57.9], [3.2, 58.3]]); for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 2 * PI, q = [[9.35, 50.2], [9.3, 52], [8.8, 54], [7.82, 55.8], [6.38, 57.1], [4.7, 57.95]].map(([r, y]) => [C[0] + r * cos(a), y, -(C[1] + r * sin(a))]); for (let j = 0; j + 1 < q.length; j++) s.bar(DARK, q[j], q[j + 1], 0.22); }
    for (const f of sides(ngon(C, 9.1, 8, 22.5))) { k.block(DARK, f, -1.3, 1.3, 50, 53.4, -1.4, 0.22); k.pane(GLASS, f, -0.85, 0.85, 50.5, 52.9, 0.25); k.pane("paint #6b6a60", f, -0.05, 0.05, 50.5, 52.9, 0.28); k.pane("paint #6b6a60", f, -0.85, 0.85, 51.7, 51.8, 0.28); k.slab(DARK, f, [[-1.6, 53.4], [1.6, 53.4], [0, 54.3]], -1.2, 0.4); }
    k.lathe(DARK, C, 8, [[3.3, 58.2], [3.3, 58.8], [2.35, 59], [2.35, 62.6], [3, 63], [3, 63.4], [2.6, 63.6]]); for (const f of sides(ngon(C, 2.35, 8))) k.face(GLASS, f, k.arched(0, 1, 59.6, 62.1, 0.5, 6), 0.04); k.lathe(DARK, C, 12, [[2.6, 63.6], [2.65, 64.4], [2.2, 65.5], [1.3, 66.3], [0.5, 66.8], [0.55, 67.3], [0.2, 67.7], [0.1, 68.3]]); ball(k, GREEN, C, 68.7, 0.5); k.turned(GOLD, ...C, [[0.05, 69], [0.05, 70.9]], 5); s.bar(GOLD, [C[0], 70.3, -C[1] - 0.4], [C[0], 70.3, -C[1] + 0.4], 0.08);
    // Both towers, with scrolls around an open room and small domes.
    for (const c of [[29.7, -16.75], [28.95, 24.1]]) {
      const [x, y] = c, R = 4.75, foot = square(c, R);
      for (const f of sides(foot)) {
        const L = f.long / 2, corners = [-L + 0.7, L - 0.7], small = { bars: BARS, wall: WALL, trim: TRIM };
        facade(k, f, -0.8, 17, { ...small, rows: [{ y0: 0, y1: 2.9, w: 1.3, n: 1, arch: true, fill: () => (h, d) => k.pane("wood #3a3128", f, h.u0, h.u1, h.y0, h.y1 - 0.01, d) }, { y0: 5.6, y1: 8, w: 1.3, n: 1, across: 2, down: 3 }, { y0: 10.4, y1: 11.9, w: 1.2, n: 1, across: 2, down: 2 }] }); k.block(BASE, f, -L, L, -0.8, 2.6, 0, 0.12);
        facade(k, f, 17, 32.6, { ...small, rows: [{ y0: 20.2, y1: 24.2, w: 1.25, n: 1, arch: true, across: 1, down: 4 }], bands: [[17.2, 19.2, 0.12]] }); facade(k, f, 32.6, 45.2, { ...small, rows: [{ y0: 34.8, y1: 38.9, w: 1.25, n: 1, arch: true, across: 1, down: 4 }], bands: [[32.8, 34, 0.12]] });
        for (const [a, b] of [[2.6, 15.9], [19.2, 31.5], [34, 44.1]]) pilasters(f, a, b, [...corners, corners[0] + 1.7, corners[1] - 1.7], 1.05, 0.3); for (const y of [16.9, 32.4, 45]) cornice(f, y, 0.75); clock(k, f, 0, 41.5, 1.35, 0.05);
        k.slab(TRIM, f, [[-L + 0.3, 45.3], [L - 0.3, 45.3], [0, 47.5]], -0.6, 0.55);
      }
      k.lid(ROOF, foot, 45.3); k.lathe(WALL, c, 8, [[3.5, 45.3], [3.5, 47], [2.75, 47.2]], 22.5);
      for (const f of sides(ngon(c, 2.75, 8, 22.5))) { const L = f.long / 2; k.wall(WALL, f, -L, L, 47, 53, 0, [k.hole(f, { u: 0, w: 1, y0: 47.8, y1: 50.4, rise: 0.5 }, 0.7, (q, d) => k.pane("stone #2b2925", f, q.u - q.w / 2, q.u + q.w / 2, q.y0, q.y1, d))]); k.hoop("stone #2b2925", f, [0, 51.6], [[0.45, 0.04], [0.01, 0.04]], 12);
        // Scrolls are flat wheels that stand on edge.
        for (const [u, h, r, d] of [[L, 48.3, 1.25, 1.1], [L, 50.9, 0.8, 0.75]]) { const [px, , pz] = f.at(u, 0, d * 0.5), dir = [px - x, -pz - y], l = hypot(...dir), o = [dir[0] / l, dir[1] / l], t = [-o[1], o[0]], N = 14, at = (a, e, q) => [px + o[0] * cos(a) * q + t[0] * e, h + sin(a) * q, pz - o[1] * cos(a) * q - t[1] * e]; for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI, b = ((i + 1) / N) * 2 * PI; s.quad(DARK, at(a, 0.35, r), at(a, -0.35, r), at(b, -0.35, r), at(b, 0.35, r)); s.tri(WALL, at(0, -0.35, 0), at(b, -0.35, r), at(a, -0.35, r)); s.tri(WALL, at(0, 0.35, 0), at(a, 0.35, r), at(b, 0.35, r)); } } }
      k.lathe(TRIM, c, 8, [[2.75, 52.8], [3.3, 53.3], [3.3, 53.7], [2.9, 53.9], [2.9, 54.6], [3.4, 55], [3.4, 55.3], [2.7, 55.5]], 22.5); k.lathe(DARK, c, 16, [[2.75, 55.4], [2.95, 56.4], [2.8, 57.6], [2.2, 58.7], [1.2, 59.5], [0.6, 59.8], [0.7, 60.2], [0.35, 60.5], [0.4, 60.9], [0.12, 61.2]]); ball(k, GREEN, c, 61.9, 0.55); k.turned(GOLD, ...c, [[0.05, 62.4], [0.05, 64.6]], 5); s.bar(GOLD, [x, 63.8, -y - 0.4], [x, 63.8, -y + 0.4], 0.09);
    }
    // The front between the towers.
    {
      const y0 = -12.4, y1 = 19.9, X = 35.2, f = side([X, y0], [X, y1]), L = f.long / 2, M = f.mid[1], mid = 3.75 - M, niche = (u, y) => { k.face("stone #a98a4b", f, k.arched(u, 1.7, y, y + 4, 0.85, 8), 0.05); figure(k, "stone #8b867b", spot(f, u, 0.62), y + 0.2, 2.9); k.frame(TRIM, f, { u, w: 1.7, y0: y, y1: y + 4, rise: 0.85 }, 0.25, 0.25, { teeth: 0, sill: 0.2 }); };
      facade(k, f, -0.8, 19.5, { wall: WALL, trim: TRIM, bars: BARS, rows: [] }); k.block(BASE, f, -L, L, -0.8, 2.6, 0, 0.15); cornice(f, 16.9, 0.75); k.block(TRIM, f, -L, L, 17.2, 19.4, 0, 0.15); k.s.quad(ROOF, f.at(-L, 19.5, 0.1), f.at(L, 19.5, 0.1), f.at(L, 19.5, -3.4), f.at(-L, 19.5, -3.4));
      const door = (u, w, h) => { k.pane("wood #2f2a25", f, u - w / 2, u + w / 2, 0, h, 0.2); k.block(TRIM, f, u - w / 2 - 0.35, u + w / 2 + 0.35, h, h + 0.5, 0, 0.4); for (const e of [-1, 1]) k.block(TRIM, f, u + (e * w) / 2 - (e < 0 ? 0.35 : 0), u + (e * w) / 2 + (e < 0 ? 0 : 0.35), 0, h, 0, 0.3); };
      door(mid, 2.9, 7.6); door(mid - 11.2, 1.7, 3.8); door(mid + 11.2, 1.7, 3.8); k.slab(TRIM, f, [[mid - 2.5, 8.3], [mid + 2.5, 8.3], [mid + 1.6, 9.5], [mid, 10], [mid - 1.6, 9.5]], 0, 0.6);
      pilasters(f, 2.6, 15.9, [-3.7, -2.6, 2.6, 3.7, -9, -7.9, 7.9, 9, -13.6, 13.6].map((u) => mid + u), 0.95, 0.4); niche(mid - 5.8, 5.6); niche(mid + 5.8, 5.6);
      const g = side([X, 3.75 - 9.3], [X, 3.75 + 9.3]), W = g.long / 2; facade(k, g, 19.4, 32.2, { wall: WALL, trim: TRIM, bars: "paint #2f3236", rows: [{ y0: 20.4, y1: 26.6, w: 2.5, n: 1, across: 3, down: 6 }] }); pilasters(g, 19.6, 30.9, [-8.6, -7.4, -3.7, -2.5, 2.5, 3.7, 7.4, 8.6].filter((u) => abs(u) > 2), 0.9, 0.4); for (const u of [-5.5, 5.5]) { k.face("stone #a98a4b", g, k.arched(u, 1.5, 22.4, 26, 0.75, 8), 0.05); figure(k, "stone #8b867b", spot(g, u, 0.6), 22.5, 2.7); } cornice(g, 32.1, 0.9);
      k.slab(WALL, g, [[-W, 32.2], [W, 32.2], [0, 37]], -2.2, 0.1); for (const e of [-1, 1]) k.slab(TRIM, g, e > 0 ? [[W + 0.8, 32.3], [W + 0.8, 32.9], [0, 37.7], [0, 37]] : [[0, 37], [0, 37.7], [-W - 0.8, 32.9], [-W - 0.8, 32.3]], -2.3, 0.8);
      k.hoop("stone #8b867b", g, [0, 33.2], [[2.3, 0.1], [1.9, 0.75], [0.01, 0.95]], 14); k.hoop(GOLD, g, [0, 30.7], [[1.7, 0.5], [1.45, 0.65], [1.2, 0.5]], 18, 0.5, 1); k.turned(GREEN, ...spot(g, 0, -0.6), [[0.6, 37.2], [0.35, 38.4], [0.1, 39.4]], 6); s.bar(GOLD, g.at(0, 39.2, -0.6), g.at(0, 41.6, -0.6), 0.14); s.bar(GOLD, g.at(-0.6, 40.8, -0.6), g.at(0.6, 40.8, -0.6), 0.14);
      for (const e of [-1, 1]) { k.slab(WALL, g, e > 0 ? [[W, 19.4], [W + 4.2, 19.4], [W + 2.2, 20.4], [W + 0.9, 22.4], [W, 25]] : [[-W, 25], [-W - 0.9, 22.4], [-W - 2.2, 20.4], [-W - 4.2, 19.4], [-W, 19.4]], -0.8, 0.1); for (const [u, y, t] of [[W - 0.4, 33, 2.6], [W + 4, 19.5, 2.6]]) figure(k, "stone #6f6d66", spot(g, e * u, -0.3), y, t); }
      // Solid behind the upper front, where it stands higher than the roof of the nave.
      for (const e of [-1, 1]) { const h = side(e > 0 ? spot(g, W, 0) : spot(g, -W, -3.4), e > 0 ? spot(g, W, -3.4) : spot(g, -W, 0)); k.pane(WALL, h, -h.long / 2, h.long / 2, 19.4, 32.2, 0); }
    }
    await save(k, "theatinerkirche", "Theatinerkirche", "w25514390", "theatiner", "Outline, roofs, dome and towers are measured from the survey office's LoD2 roof planes, which give 71.3 m for the dome. The towers' 64.6 m and the dome's 70.2 m are from the list of sizes on de.wikipedia.org (checked December 27, 2026). Pilasters, windows, scrolls, statues and colors are estimated from openly licensed photos.");
  },

  // x runs from the park to the city, y along the front from south to north.
  async nymph() {
    const k = tools(), { s } = k, WALL = "plaster #e9e4d6", TRIM = "plaster #cfc9b8", TILE = "tiles #b4593d", OLD = "tiles #93503c", STONE = "stone #c9c0ad", ROOF = "metal #8f938f", BARS = "paint #f1efe8";
    const planes = planesOf("nymph"), main = (p) => p.house === "4729489", ends = [];
    const at = (house) => { const q = SURVEY.nymph.houses.find((h) => h.id === house).floor; return [0, 1].map((i) => (min(...q.map((p) => p[i])) + max(...q.map((p) => p[i]))) / 2); }, center = at("4729489"), rail = (f, y) => { const L = f.long / 2; k.block(STONE, f, -L, L, y + 0.85, y + 1.05, -0.35, -0.05); k.row(STONE, f, -L, L, 0.6, 0.22, y, y + 0.86, -0.3, -0.1); };
    house(k, planes, {
      roof: (p) => (main(p.r) ? OLD : p.r.house === "63743" || p.r.house === "4729491" ? ROOF : TILE), plain: () => WALL,
      wall(f, y0, y1, { mid, out, long, plane, free }) {
        const L = f.long / 2, id = plane.r.house, o = { wall: WALL, trim: TRIM, bars: BARS }, front = abs(out[0]) > 0.9;
        if (long < 1.6 || y1 - y0 < 1.5) { k.pane(WALL, f, -L, L, y0, y1, 0); return; }
        if (id === "4729489") {
          if (!front || long < 20) facade(k, f, y0, y1, { ...o, rows: [{ y0: 11, y1: 13.8, w: 1.5, pitch: 3.4, across: 2, down: 3 }, { y0: 15.6, y1: 17.2, w: 1.5, pitch: 3.4 }, { y0: 18.9, y1: 20.4, w: 1.5, pitch: 3.4 }] });
          else ends.push({ f, y0, y1, out });
          if (y1 > 20) k.mould(TRIM, f, -L - 0.5, L + 0.5, [[0, 20.9], [0.25, 21.2], [0.25, 21.7], [0.9, 22.4], [0.9, 22.75], [-0.1, 22.9]]);
          return;
        }
        if (id === "63743" || id === "4729491") {
          // The galleries, with open arches below.
          const rows = [{ y0: 0, y1: 4, w: 2.9, pitch: 4.4, arch: true, rise: 1.35, deep: 1.6, open: true, frame: 0, fill: () => (h, d) => k.pane("stone #4a463f", f, h.u0, h.u1, h.y0, h.y1 - 0.01, d) }, { y0: 5.6, y1: 8.3, w: 1.3, pitch: 4.4, across: 2, down: 3 }];
          facade(k, f, y0, y1, { ...o, rows, bands: [[4.5, 4.9, 0.15], [9.4, y1, 0.3]] }); rail(f, y1); return;
        }
        const tall = y1 > 14.5 && y1 < 17;
        facade(k, f, y0, y1, { ...o, rows: tall ? [{ y0: 0.8, y1: 2.8, w: 1.4, pitch: 3.3, across: 2, down: 2 }, { y0: 5.4, y1: 8.8, w: 1.4, pitch: 3.3, across: 2, down: 4 }, { y0: 11.5, y1: 13.4, w: 1.4, pitch: 3.3, across: 2, down: 2 }] : [{ y0: 1.3, y1: 3.5, w: 1.3, pitch: 3.6, across: 2, down: 3 }, { y0: 5.3, y1: 7.7, w: 1.3, pitch: 3.6, across: 2, down: 3 }, { y0: 9.6, y1: 11.4, w: 1.3, pitch: 3.6, across: 2, down: 2 }, { y0: 13.2, y1: 15, w: 1.3, pitch: 3.6 }], bands: [[4, 4.3, 0.1]] });
        if (free && y1 > 5) k.mould(TRIM, f, -L, L, [[0, y1 - 0.7], [0.15, y1 - 0.5], [0.4, y1 - 0.1], [0.4, y1 + 0.1], [-0.1, y1 + 0.2]]);
        if (tall && front && long > 9) for (let i = 0, n = near(long / 3.3); i <= n; i++) { const u = -L + 0.35 + ((long - 0.7) * i) / n; k.pane(TRIM, f, u - 0.3, u + 0.3, 4.4, y1 - 0.7, 0.06); }
      },
    });
    // The two fronts of the middle, with tall arched windows between pilasters.
    for (const { f, y0, y1 } of ends) {
      const L = f.long / 2, third = 5.3; k.wall(WALL, f, -L, L, y0, y1, 0, [
        ...[-1, 0, 1].flatMap((i) => [span(i * 4.55, 2.7, 0, 4.1, { arch: true, deep: 1.2, open: true, fill: (h, d) => k.pane("stone #3b362f", f, h.u0, h.u1, h.y0, h.y1 - 0.01, d) }), span(i * 4.55, 2.4, 5.7, 9.4, { arch: true, fill: sash(k, f, 4, 4, BARS) }), span(i * 4.55, 2.4, 10.8, 14.6, { arch: true, fill: sash(k, f, 4, 4, BARS) }), span(i * 4.55, 1.5, 18.7, 20.3, { fill: sash(k, f, 2, 2, BARS) })]),
        ...[-1, 1].flatMap((e) => [0, 1, 2].flatMap((i) => [[0.8, 3], [5.7, 8.9], [10.9, 13.9], [15.5, 17.2], [18.7, 20.3]].map(([a, b]) => span(e * (8.6 + i * 2.75), 1.4, a, b, { fill: sash(k, f, 2, 3, BARS) }))))].filter((h) => h.u0 > -L + 0.2 && h.u1 < L - 0.2));
      for (const i of [-1.5, -0.5, 0.5, 1.5]) { const u = i * 4.55; k.block(WALL, f, u - 0.6, u + 0.6, 5, 20.8, 0, 0.3); k.block(GOLD, f, u - 0.75, u + 0.75, 17.6, 18.6, 0, 0.5); }
      for (const i of [-1, 0, 1]) { const u = i * 4.55; for (const [a, b] of [[5.7, 9.4], [10.8, 14.6]]) k.frame(TRIM, f, { u, w: 2.4, y0: a, y1: b, rise: 1.2 }, 0.25, 0.12, { teeth: 0 }); k.hoop(TRIM, f, [u, 16.7], [[0.95, 0], [0.95, 0.2], [0.7, 0.2], [0.01, 0.1]], 16); }
      for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const u = e * (8.6 + i * 2.75); if (abs(u) + 1 > L) continue; k.slab(TRIM, f, [[u - 1, 14.3], [u + 1, 14.3], [u, 15]], 0, 0.2); k.block(TRIM, f, u - 0.95, u + 0.95, 9.2, 9.5, 0, 0.2); k.pane(GOLD, f, u - 0.6, u + 0.6, 9.65, 9.95, 0.08); } for (const y of [4.6, 10]) k.block(TRIM, f, -L, L, y, y + 0.3, 0, 0.16);
      // Double stairs up to a terrace in front of the main floor.
      const D = 4.2, Y = 5.2; for (const [a, b] of [[-7.4, 7.4]]) { const g = side(spot(f, a, D), spot(f, b, D)); k.wall(STONE, g, -g.long / 2, g.long / 2, -0.8, Y, 0, [-1, 0, 1].map((i) => span(i * 4.55, 2.6, 0, 4, { arch: true, deep: 1, open: true, fill: (h, d) => k.pane("stone #37332c", g, h.u0, h.u1, h.y0, h.y1 - 0.01, d) }))); k.s.quad(STONE, f.at(a, Y, D), f.at(b, Y, D), f.at(b, Y, 0), f.at(a, Y, 0)); rail({ ...g, at: (u, y, d) => g.at(u, y, d) }, Y); for (const i of [-1.5, -0.5, 0.5, 1.5]) { k.block(STONE, g, i * 4.55 - 0.3, i * 4.55 + 0.3, Y, Y + 1.3, -0.4, 0.05); } }
      for (const e of [-1, 1]) { const a = 7.4, b = 14.6, q = (u, y, d) => f.at(e * u, y, d), face = (m, ...p) => k.s.quad(m, ...(e > 0 ? p : [...p].reverse())); face(STONE, q(a, -0.8, D), q(b, -0.8, D), q(b, 0, D), q(a, Y, D)); face(STONE, q(b, -0.8, 1.6), q(a, -0.8, 1.6), q(a, Y, 1.6), q(b, 0, 1.6)); const n = 16; for (let i = 0; i < n; i++) { const u0 = a + ((b - a) * i) / n, u1 = a + ((b - a) * (i + 1)) / n, h = Y * (1 - i / n), l = Y * (1 - (i + 1) / n); face(TRIM, q(u0, h, D), q(u1, h, D), q(u1, h, 1.6), q(u0, h, 1.6)); face(STONE, q(u1, l, D), q(u1, l, 1.6), q(u1, h, 1.6), q(u1, h, D)); } s.bar(STONE, q(a, Y + 0.95, D - 0.15), q(b, 0.95, D - 0.15), 0.28, 0.22); for (let i = 0; i <= 12; i++) { const u = a + ((b - a) * i) / 12, h = Y * (1 - i / 12); s.bar(STONE, q(u, h, D - 0.15), q(u, h + 0.95, D - 0.15), 0.16); } k.block(STONE, side(spot(f, e * b - 0.5, D + 0.2), spot(f, e * b + 0.5, D + 0.2)), -0.5, 0.5, -0.8, 1.7, -1, 0); k.pane(STONE, f, min(e * a, e * (a + 0.01)), max(e * a, e * (a + 0.01)), 0, Y, D); }
    }
    // Chimneys on the main roof, and the pole on top.
    const [x, y] = center; for (const [i, j] of [[4, 9.5], [4, -9.5], [-4, 9.5], [-4, -9.5], [6.5, 12.5], [6.5, -12.5]]) { const c = [x + i, y + j]; k.lathe(WALL, c, 4, [[0.55, 24], [0.55, abs(j) > 10 ? 26.6 : 28.4], [0.7, abs(j) > 10 ? 26.7 : 28.5], [0.7, abs(j) > 10 ? 27 : 28.8]]); } k.turned(IRON, x, y, [[0.09, 30.8], [0.05, 37]], 5);
    await save(k, "nymphenburg-palace", "Nymphenburg Palace", "r2144986", "nymph", "All wings, pavilions and roofs are measured from the survey office's LoD2 roof planes, which give 31.0 m for the middle. Stairs, windows, ornaments and colors are estimated from openly licensed photos of the front and the park side. The two wings have plain rows of windows, and the interiors of the arcades aren't drawn.");
  },

  // Twelve sides, as measured. Each floor is smaller than the one below it.
  async chinese() {
    const k = tools(), { s } = k, WOOD = "wood #4a3a2e", DARK = "wood #35291f", ROOF = "wood #857b6c", COPPER = "copper #8cc0ac", O = [0, 0], N = 12, TURN = 21;
    const point = (r, y, i) => { const a = (TURN * PI) / 180 + (i / N) * 2 * PI; return [r * cos(a), y, -r * sin(a)]; }, ring = (r, y) => Array.from({ length: N }, (_, i) => point(r, y, i));
    // [floor, eaves, reach of the eaves, posts, where the roof meets the next floor, its reach]
    const FLOORS = [[0, 3.75, 9.85, 7.95, 5.75, 6.5], [5.9, 8.75, 7.85, 6.15, 10.2, 5.2], [10.35, 13.1, 6.1, 4.75, 14.25, 3.95], [14.4, 17, 4.55, 3.55, 17.85, 2.65], [18, 20.35, 2.95, 2.2, 0, 0]];
    k.lathe("stone #a9a294", O, N, [[8.6, -0.8], [8.6, 0.12]], TURN + 15);
    FLOORS.forEach(([y, eave, reach, r, top, next], f) => {
      const last = f === FLOORS.length - 1, W = f < 2 ? 0.34 : f < 4 ? 0.26 : 0.2;
      for (let i = 0; i < N; i++) {
        const up = eave + (reach - r) * 0.36; s.bar(WOOD, point(r, y, i), point(r, up, i), W); if (f < 2) s.bar(WOOD, point(r * 0.62, y, i), point(r * 0.62, up + 0.6, i), W);
        // Braces under the eaves, rafters, and a gold bell on every corner.
        s.bar(WOOD, point(r, up - 1.2, i), point(r + (reach - r) * 0.5, up - 0.62, i), W * 0.5); for (const e of [-1, 1]) { const a = point(r, up - 0.9, i), b = point(r, up - 0.1, i), c = point(r, up - 0.1, i + e), t = 0.24; s.bar(WOOD, a, b.map((v, q) => v + (c[q] - v) * t), W * 0.5); }
        s.bar(DARK, point(r, up - 0.12, i), point(r, up - 0.12, i + 1), W * 0.8);
        const [bx, , bz] = point(reach - 0.12, 0, i); if (f) k.turned(GOLD, bx, -bz, [[0.02, eave - 0.1], [0.09, eave - 0.2], [0.13, eave - 0.42], [0.2, eave - 0.56]], 7);
        if (f) {
          // Railings with crossed bars.
          const a = (h) => point(r, y + h, i), b = (h) => point(r, y + h, i + 1), mix = (p, q, t) => p.map((v, n) => v + (q[n] - v) * t); s.bar(WOOD, a(1.05), b(1.05), 0.12); s.bar(WOOD, a(0.12), b(0.12), 0.12); const parts = f < 3 ? 2 : 1; for (let j = 0; j < parts; j++) { const p = j / parts, q = (j + 1) / parts; s.bar(WOOD, mix(a(0.12), b(0.12), p), mix(a(1.05), b(1.05), q), 0.075); s.bar(WOOD, mix(a(1.05), b(1.05), p), mix(a(0.12), b(0.12), q), 0.075); }
        }
      }
      if (f) k.lathe(DARK, O, N, [[r + 0.15, y - 0.25], [r + 0.15, y]], TURN + 15);
      // The roof curves up toward its edge, and its corners point a little higher.
      const T = last ? [[reach, 20.45], [2.1, 21.05], [1.3, 21.75], [0.75, 22.6], [0.42, 23.3]] : [[reach, eave], [reach - (reach - next) * 0.35, eave + (top - eave) * 0.28], [reach - (reach - next) * 0.68, eave + (top - eave) * 0.62], [next, top]], wavy = T.map(([q, h], j) => Array.from({ length: N * 2 }, (_, i) => { const a = (TURN * PI) / 180 + (i / (N * 2)) * 2 * PI, w = i % 2 ? q * cos(PI / N) * (j ? 1 : 0.985) : q; return [w * cos(a), h + (j || i % 2 ? 0 : 0.16), -w * sin(a)]; }));
      s.skin(ROOF, wavy, { cap: true }); const under = wavy[0].map(([a, b, c]) => [a, b - 0.14, c]); s.skin(DARK, [under, wavy[0]], { cap: false }); const c = [0, (last ? 21 : top) - 0.35, 0]; s.skin(DARK, [wavy[0].map(([a, , q]) => [a * 0.3, c[1], q * 0.3]), under], { cap: false });
    });
    // The round middle with the winding stairs.
    k.lathe(DARK, O, 12, [[1.9, 0], [1.9, 9.5]], TURN); k.lathe(DARK, O, 12, [[1.1, 9.5], [1.1, 20.6]], TURN);
    // The survey measured up to the foot of the copper top. Its ball ends at the published 25 m, and only the thin rod stands higher.
    k.turned(COPPER, 0, 0, [[0.46, 23.2], [0.24, 23.7], [0.13, 24.05]], 10); ball(k, COPPER, O, 24.5, 0.5); k.turned(COPPER, 0, 0, [[0.05, 24.9], [0.015, 27]], 5);
    await save(k, "chinese-tower", "Chinese Tower", "w18961351", "", "The five floors with twelve sides follow the survey office's LoD2 roof planes, which give the width and height of each floor. The ball on top ends at the published height of 25 m (muenchen.de, checked December 27, 2026), and the thin rod above it is estimated. Railings, bells, the middle with the stairs and colors are estimated from openly licensed photos.", { at: CHINESE.at, turn: CHINESE.turn, more: { open: true } });
  },
};
const CHINESE = { at: [48.152558, 11.592098], turn: -1.93 };
for (const [name, make] of Object.entries(draw)) if (!only || name === only) await make();

// Some shops write a phone number or an email address into their opening hours on the map. Those stay out, and so do the hours they stand in.
const STREET = `${PLACE}/street.json`, CONTACT = /[\w.-]+@[\w-]+\.\w|(?:\+|\b0)\d[\d /-]{5,}\d/;
if (!only && !process.env.DRAW_ONLY) { const street = fs.readFileSync(STREET, "utf8"), clean = street.split("\n").map((l) => l.replace(/,"hours":"((?:[^"\\]|\\.)*)"/, (all, hours) => (CONTACT.test(hours) ? "" : all))).join("\n"); if (clean !== street) fs.writeFileSync(STREET, clean); }
