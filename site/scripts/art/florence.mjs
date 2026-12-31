// Draws Florence's landmarks: the cathedral with its dome, Giotto's Campanile, the Baptistery, Palazzo Vecchio, the Ponte Vecchio, Santa Croce, San Miniato al Monte and the Loggia dei Lanzi.
//   node site/scripts/art/florence.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as duomo, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Outlines, ridges, domes and towers are measured in the city's laser scan of June 27, 2023 (0.5 m between heights, CC BY 4.0). Windows, marble panels and ornaments are estimated from openly licensed photos, which LESSONS.md of the place lists. The marble is painted in code: `paint` draws one bay as a small picture, and walls repeat it.
import fs from "node:fs";
import sharp from "sharp";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { fromGrid } from "../../../packages/opencities/src/builder/florence.mjs";
import { gothic, ngon, square } from "./gothic.mjs";
import { box, grow, lift, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/it/florence", import.meta.url).pathname, { PI, cos, sin, tan, max, min, abs, hypot, sqrt, round: near } = Math;
const SCAN = "https://opendata.comune.fi.it/page_dataset_show?id=dsm-lidar-2023", CREDIT = "Comune di Firenze, DSM 2023, laser scan of June 27, 2023, edited by OpenCities";
const WHITE = "#e6dfd0", GREEN = "#4f655a", PINK = "#c8998a", SHADE = "#c9c0af", DARK = "#33383c";
const MARBLE = `stone ${WHITE}`, VERDE = `stone ${GREEN}`, ROSA = `stone ${PINK}`, GLASS = "glass #343c44", GOLD = "gold #cfa545", TILE = "tiles #a9583c", RIB = "stone #ddd6c6";

/** Saves a model whose x and y run along the scan's own grid, which is turned a little from true north, and puts it on the map. `at` is its middle on that grid. */
async function save(k, id, name, building, [east, north], turn, notes, more = {}) {
  const [lon, lat] = fromGrid(east, north), [lon2, lat2] = fromGrid(east, north + 100), lean = (Math.atan2((lon2 - lon) * cos((lat * PI) / 180), lat2 - lat) * 180) / PI;
  k.turn(turn - lean);
  notes = `Drawn in code by site/scripts/art/florence.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`;
  fs.writeFileSync(file, k.save());
  let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
  console.log(`${id}: ${near(n)} plain triangles, ${k.s.sets.size} colors, ${high.toFixed(1)} m tall, ${near(fs.statSync(file).size / 1024)} KB`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, name, building, at: [lat, lon], by: "trxphxle", credit: CREDIT, source: SCAN, license: "CC-BY-4.0", ...more, notes }, console.log);
}

/** Paints a wall of `w` by `h` meters. The brush takes meters too: right of the middle, and up from the foot. */
async function paint(k, w, h, scale, ground, draw) {
  const out = [`<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${ground}"/>`], n = (v) => Math.round(v * 1000) / 1000;
  const b = {
    w, h,
    rect(x0, x1, y0, y1, c) { out.push(`<rect x="${n(x0)}" y="${n(-y1)}" width="${n(x1 - x0)}" height="${n(y1 - y0)}" fill="${c}"/>`); },
    band(y0, y1, c) { b.rect(-w / 2, w / 2, y0, y1, c); },
    /** A panel: a frame of one marble around another. */
    panel(x0, x1, y0, y1, c = GREEN, t = 0.18, inner = WHITE) { b.rect(x0, x1, y0, y1, c); b.rect(x0 + t, x1 - t, y0 + t, y1 - t, inner); },
    /** Panels in a row, with a thin inner line or a lozenge in each. */
    row(x0, x1, y0, y1, pitch, { frame = GREEN, thick = 0.16, inner = WHITE, gap = 0.22, mark } = {}) {
      const m = max(1, Math.round((x1 - x0) / pitch)), s = (x1 - x0) / m;
      for (let i = 0; i < m; i++) { const a = x0 + s * i + gap / 2, e = a + s - gap, c = (a + e) / 2; b.panel(a, e, y0, y1, frame, thick, inner); mark?.(c, (y0 + y1) / 2, e - a - thick * 2, y1 - y0 - thick * 2); }
    },
    poly(points, c) { out.push(`<polygon points="${points.map(([x, y]) => `${n(x)},${n(-y)}`).join(" ")}" fill="${c}"/>`); },
    ring(x, y, r, c, line, t = 0.1) { out.push(`<circle cx="${n(x)}" cy="${n(-y)}" r="${n(r)}" fill="${c}"${line ? ` stroke="${line}" stroke-width="${t}"` : ""}/>`); },
    /** An opening with a round or pointed head, `r` half as wide. */
    arch(x, r, y0, y1, c, pointed = true) { const s = y1 - r * (pointed ? 1.5 : 1); out.push(`<path d="M${n(x - r)} ${n(-y0)}V${n(-s)}${pointed ? `Q${n(x - r)} ${n(-s - r)} ${n(x)} ${n(-y1)}Q${n(x + r)} ${n(-s - r)} ${n(x + r)} ${n(-s)}` : `A${r} ${r} 0 0 1 ${n(x + r)} ${n(-s)}`}V${n(-y0)}Z" fill="${c}"/>`); },
    lozenge(x, y, a, e, c) { b.poly([[x - a, y], [x, y - e], [x + a, y], [x, y + e]], c); },
    /** A band of small tiles by turns. */
    checks(y0, y1, pitch, a, c, x0 = -w / 2, x1 = w / 2) { b.rect(x0, x1, y0, y1, a); const m = Math.round((x1 - x0) / pitch), s = (x1 - x0) / m, y = (y0 + y1) / 2; for (let i = 0; i < m; i++) b.lozenge(x0 + s * (i + 0.5), y, s * 0.36, (y1 - y0) * 0.36, c); },
  };
  draw(b);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${near(w * scale)}" height="${near(h * scale)}" viewBox="${-w / 2} ${-h} ${w} ${h}">${out.join("")}</svg>`;
  return { id: k.addPicture(await sharp(Buffer.from(svg)).png({ palette: true, colours: 48 }).toBuffer(), "stone", false), w, h };
}
/** Hangs a painted wall on a side, with its foot at `y` and its middle at `u`. `part` cuts out [left, right, foot, top] of it, and `wide` stretches it to another width. */
function hang(k, p, f, u, y, d, { part = [-p.w / 2, p.w / 2, 0, p.h], wide = p.w } = {}) { const s = wide / p.w, [a, b, c, e] = part; k.picture(p.id, f, [u, y + p.h / 2], d, [[a * s, c - p.h / 2], [b * s, c - p.h / 2], [b * s, e - p.h / 2], [a * s, e - p.h / 2]], [wide, p.h]); }
/** The same for any outline of [right, up] corners in the picture's own meters. */
const cut = (k, p, f, u, y, d, points) => k.picture(p.id, f, [u, y + p.h / 2], d, points.map(([a, b]) => [a, b - p.h / 2]), [p.w, p.h]);

/** The wall between two spots, seen from outside. */
const side = (a, b) => sides([a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]), (a[1] + b[1]) / 2 + (b[0] - a[0])]])[0];
/** Small arches on brackets under an edge, as Tuscan builders liked them, with the parapet that they carry. */
function brackets(k, f, u0, u1, y, { out = 0.9, high = 1.5, top = 1.7, pitch = 1.1, stone = MARBLE, shade = `stone ${SHADE}`, rail } = {}) {
  k.pane(shade, f, u0, u1, y, y + high, 0.02);
  k.row(stone, f, u0, u1, pitch, pitch * 0.36, y, y + high * 0.45, 0, out * 0.5);
  k.row(stone, f, u0, u1, pitch, pitch * 0.42, y + high * 0.45, y + high, 0, out * 0.92);
  k.block(stone, f, u0, u1, y + high, y + high + 0.3, 0, out + 0.12);
  if (top) k.block(rail ?? stone, f, u0, u1, y + high + 0.3, y + high + top, out - 0.25, out);
}
/** A pointed window in a gabled marble frame that stands out from the wall. */
function gabled(k, f, u, w, y0, y1, { out = 0.45, gable = w * 1.5, lights = 2, stone = MARBLE, deep = 0.06, band = ROSA } = {}) {
  const h = { u, w, y0, y1, rise: w * 0.95 }, e = w * 0.26;
  k.glazing(f, h, deep, { lights, bar: stone, cross: 0 });
  k.frame(stone, f, h, e, out, { teeth: 0, sill: 0.25 });
  k.frame(band, f, h, e * 0.45, out + 0.04, { teeth: 0, sill: 0 });
  for (const q of [-1, 1]) { const c = u + q * (w / 2 + e * 1.35); k.block(stone, f, c - e * 0.35, c + e * 0.35, y0 - 0.3, y1 - w * 0.2, 0, out + 0.08); k.slab(stone, f, [[c - e * 0.4, y1 - w * 0.2], [c + e * 0.4, y1 - w * 0.2], [c, y1 + gable * 0.55]], 0, out); }
  const a = w / 2 + e, s = y1 - w * 0.28;
  for (const q of [-1, 1]) k.slab(stone, f, q < 0 ? [[u - a - 0.12, s], [u - a + e * 0.9, s], [u, y1 + gable - e * 1.4], [u, y1 + gable]] : [[u + a - e * 0.9, s], [u + a + 0.12, s], [u, y1 + gable], [u, y1 + gable - e * 1.4]], 0, out + 0.14);
}
const spot = (f, u, d) => { const [x, , z] = f.at(u, 0, d); return [x, -z]; };
const figure = (k, m, [x, n], y, t) => k.turned(m, x, n, [[t * 0.16, y], [t * 0.19, y + t * 0.1], [t * 0.13, y + t * 0.45], [t * 0.17, y + t * 0.72], [t * 0.06, y + t * 0.82], [t * 0.085, y + t * 0.9], [t * 0.02, y + t]], 7);
const ballOf = (k, m, c, y, r) => k.turned(m, ...c, [-0.98, -0.7, -0.3, 0.2, 0.6, 0.95].map((q) => [r * sqrt(1 - q * q), y + q * r]), 14);

const mark = (b, c = GREEN) => (x, y, w, h) => { b.panel(x - w * 0.3, x + w * 0.3, y - h * 0.4, y + h * 0.4, c, 0.05); b.lozenge(x, y, w * 0.2, h * 0.2, c); };
/** The marble of the cathedral's flanks: rows of panels between bands, the same all around. */
const courses = (b, x0 = -b.w / 2, x1 = b.w / 2) => {
  b.rect(x0, x1, 0.5, 0.85, GREEN); b.row(x0, x1, 1.4, 5.7, 1.9, { thick: 0.34 });
  b.rect(x0, x1, 6, 6.35, GREEN); b.rect(x0, x1, 6.7, 7.15, PINK); b.rect(x0, x1, 7.4, 7.8, GREEN); b.rect(x0, x1, 8.05, 8.3, PINK);
  b.row(x0, x1, 8.6, 13, 1.45, { mark: mark(b) }); b.rect(x0, x1, 13.25, 13.5, GREEN); b.rect(x0, x1, 13.7, 13.95, PINK);
};
const upper = (b, x0 = -b.w / 2, x1 = b.w / 2) => {
  b.row(x0, x1, 14.2, 18.4, 1.45, { mark: mark(b) }); b.rect(x0, x1, 18.7, 18.95, GREEN); b.rect(x0, x1, 19.15, 19.4, PINK);
  b.row(x0, x1, 19.7, 22.6, 1.45, { mark: mark(b) }); b.rect(x0, x1, 22.85, 23.6, PINK); b.checks(23.7, 24.1, 0.5, WHITE, GREEN, x0, x1);
  b.row(x0, x1, 24.4, 27.1, 1.05, { inner: GREEN, gap: 0.3 });
};

const draw = {
  // x runs east along the nave from the dome's middle, y north. Heights are above the square, 48.3 m above the sea.
  async duomo() {
    const k = gothic(), { s } = k, T8 = tan(PI / 8), O = [0, 0];
    const flank = await paint(k, 9.3, 31, 34, WHITE, (b) => { courses(b); upper(b); b.checks(28.9, 30.6, 1.5, WHITE, GREEN); });
    const pier = await paint(k, 2.4, 28, 34, WHITE, (b) => { b.rect(-1.2, 1.2, 0.5, 0.85, GREEN); b.panel(-0.85, 0.85, 1.4, 5.7, GREEN, 0.12); for (const q of [-0.4, 0.4]) b.arch(q, 0.3, 1.7, 5.2, GREEN); for (const [y, c] of [[6, GREEN], [6.7, PINK], [7.4, GREEN], [13.25, GREEN], [13.7, PINK], [18.7, GREEN], [19.15, PINK], [22.95, PINK]]) b.band(y, y + 0.42, c); for (const [y0, y1] of [[8.6, 13], [14.2, 18.4], [19.7, 22.6], [24.2, 27.2]]) { b.panel(-0.95, 0.95, y0, y1, GREEN, 0.1); for (const q of [-0.42, 0.42]) b.arch(q, 0.3, y0 + 0.3, y1 - 0.3, GREEN); } });
    const clere = await paint(k, 9.6, 12, 30, WHITE, (b) => { b.band(0.6, 0.9, GREEN); b.row(-4.8, 4.8, 1.2, 4.2, 2.4, { thick: 0.22 }); b.row(-4.8, 4.8, 4.5, 8.4, 2.4, { thick: 0.22 }); b.band(8.7, 9, GREEN); b.band(9.2, 9.5, PINK); b.row(-4.8, 4.8, 9.7, 11, 1.2, { inner: GREEN }); });
    // The front was finished in the 19th century with more pink and far more carving than the flanks.
    const front = await paint(k, 42.4, 50.2, 23, WHITE, (b) => {
      courses(b); b.row(-21.2, 21.2, 14.2, 21.4, 1.5, { mark: mark(b) });
      b.band(21.7, 22.1, PINK); b.checks(22.2, 22.8, 0.6, WHITE, GREEN);
      for (const [x0, x1] of [[-18, -11.6], [11.6, 18], [-8.4, 8.4]]) { b.rect(x0, x1, 22.9, 29.2, GREEN); const n = near((x1 - x0) / 2.1), t = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + t * (i + 0.5); b.arch(x, 0.86, 23.1, 28.9, WHITE); b.arch(x, 0.62, 23.5, 28.2, "#39453f"); b.arch(x, 0.27, 23.6, 26.9, "#ddd5c6"); b.ring(x, 27, 0.2, "#ddd5c6"); } }
      b.band(29.3, 29.6, PINK); b.checks(29.6, 30.4, 0.7, WHITE, GREEN);
      b.row(-8.4, 8.4, 30.6, 40, 1.68, { mark: mark(b) }); b.panel(-6.3, 6.3, 30.6, 40.4, GREEN, 0.25); b.ring(0, 35.4, 5.6, PINK); b.ring(0, 35.4, 5.2, WHITE);
      for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.ring(i * 5, 35.4 + j * 4.2, 0.6, WHITE, GREEN, 0.14);
      b.band(40.6, 41, PINK); b.checks(41.1, 41.7, 0.6, WHITE, GREEN); b.row(-9, 9, 41.9, 43.7, 1.8, { inner: "#b9a27f" }); b.band(43.9, 44.2, GREEN);
      b.poly([[-9, 44.4], [9, 44.4], [0, 47.6]], PINK); b.poly([[-7.4, 44.6], [7.4, 44.6], [0, 47.2]], WHITE); b.ring(0, 45.7, 0.95, "#8d9c94", GREEN, 0.2);
      for (const e of [-1, 1]) { b.panel(e * 14.8 - 3.2, e * 14.8 + 3.2, 14.8, 21.5, GREEN, 0.22); b.ring(e * 14.8, 18.3, 3, PINK); b.ring(e * 14.8, 18.3, 2.75, WHITE); }
    });
    const parapet = await paint(k, 6, 1.4, 44, WHITE, (b) => { b.band(0, 0.12, SHADE); for (let i = 0; i < 6; i++) { const x = i - 2.5; b.ring(x, 0.72, 0.42, "#8f9a92"); b.lozenge(x, 0.72, 0.3, 0.3, WHITE); b.lozenge(x, 0.72, 0.14, 0.14, GREEN); } b.band(1.28, 1.4, SHADE); });
    const drum = await paint(k, 21, 11.6, 26, WHITE, (b) => { b.band(0.2, 0.6, GREEN); b.band(0.9, 1.2, PINK); for (const [y0, y1] of [[1.5, 5.4], [5.7, 9.6]]) for (const e of [-1, 1]) { b.row(e < 0 ? -10.3 : 4.7, e < 0 ? -4.7 : 10.3, y0, y1, 1.85, { thick: 0.24 }); } b.panel(-4.6, 4.6, 1.5, 9.6, GREEN, 0.2); b.ring(0, 5.5, 4, GREEN); b.ring(0, 5.5, 3.8, WHITE); b.ring(0, 5.5, 3.1, SHADE); b.band(9.9, 10.2, GREEN); b.checks(10.3, 10.9, 0.7, WHITE, GREEN); });
    const chapel = await paint(k, 15.4, 20, 30, WHITE, (b) => { courses(b); b.row(-7.7, 7.7, 14.2, 15, 1.45, {}); for (let i = 0; i < 4; i++) { const x = -5.78 + i * 3.85; b.ring(x, 15.1, 1.75, GREEN); b.ring(x, 15.1, 1.5, WHITE); b.ring(x, 15.1, 1.15, PINK); b.ring(x, 15.1, 0.95, WHITE); } b.rect(-7.7, 7.7, 13.2, 15, WHITE); b.row(-7.7, 7.7, 13.3, 15, 1.28, { thick: 0.12 }); b.band(17.3, 17.6, GREEN); b.checks(18.2, 19.7, 1.2, WHITE, GREEN); });
    const choir = await paint(k, 9.3, 13, 34, WHITE, (b) => { b.band(0.4, 0.7, GREEN); b.row(-4.65, 4.65, 1, 4.6, 1.55, { thick: 0.14 }); b.band(4.9, 5.2, PINK); b.ring(0, 6.2, 3.7, GREEN); b.ring(0, 6.2, 3.4, WHITE); b.ring(0, 6.2, 2.9, PINK); b.ring(0, 6.2, 2.6, WHITE); b.rect(-4.65, 4.65, 4.9, 6.2, WHITE); b.band(10, 10.3, GREEN); b.row(-4.65, 4.65, 10.5, 11.2, 0.93, { inner: GREEN, thick: 0.1 }); });

    // The nave: aisles with a parapet, the higher middle with its round windows, and a low roof.
    const W0 = -106.4, E0 = -26, P = [-105, -95.2, -75.4, -55.6, -35.9, -27];
    for (const q of [-1, 1]) {
      const f = q < 0 ? side([W0, -20.2], [E0, -20.2]) : side([E0, 20.2], [W0, 20.2]), mid = (W0 + E0) / 2, u = (x) => (x - mid) * -q;
      for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [u(P[i]), u(P[i + 1])].sort((x, y) => x - y), n = max(1, near((b - a) / 9.3)); for (let j = 0; j < n; j++) hang(k, flank, f, a + ((b - a) * (j + 0.5)) / n, 0, 0, { wide: (b - a) / n }); }
      k.pane(MARBLE, f, min(u(W0), u(P[0])), max(u(W0), u(P[0])), 0, 31, 0);
      for (const x of P.slice(1)) { const c = u(x); for (const [m, w, o] of [[pier, 2.4, 0.75]]) { k.block(MARBLE, f, c - w / 2, c + w / 2, 0, 28, 0, o); hang(k, m, f, c, 0, o + 0.02); } brackets(k, f, c - 1.5, c + 1.5, 27.4, { out: 1.5, high: 1.6, top: 2 }); }
      for (const [y, o] of [[6.35, 0.25], [13.95, 0.2], [18.95, 0.2], [23.6, 0.28]]) k.mould(MARBLE, f, -f.long / 2, f.long / 2, [[0, y - 0.18], [o, y - 0.05], [o, y + 0.05], [0, y + 0.12]]);
      brackets(k, f, -f.long / 2, f.long / 2, 27.4, { out: 1, top: 0 }); k.block(MARBLE, f, -f.long / 2, f.long / 2, 29.2, 30.6, 0.78, 0.96);
      for (let v = -f.long / 2 + 3; v < f.long / 2 - 2.9; v += 6) hang(k, parapet, f, v, 29.2, 0.98);
      // Tall windows, and two doors on each side.
      for (const x of [-85.3, -65.5, -45.8]) gabled(k, f, u(x), 2.1, 8.6, 20, { gable: 3.6 });
      gabled(k, f, u(-100.2), 1.5, 9, 19, { gable: 2.6 });
      for (const [x, w, y] of [[q < 0 ? -79.4 : -79.4, 2.5, 6.6], [-31.3, 2.8, 7.2]]) { const c = u(x), h = { u: c, w, y0: 0.4, y1: y, rise: w * 0.52 }; k.pane("wood #3b2e24", f, c - w / 2, c + w / 2, 0, y - w * 0.52, 0.62); k.face("paint #8f8068", f, k.arched(c, w, y - w * 0.52, y, w * 0.52), 0.62); k.frame(MARBLE, f, h, 0.7, 1.05, { teeth: 0, sill: 0 }); k.frame(ROSA, f, h, 0.25, 1.1, { teeth: 0, sill: 0 }); k.slab(MARBLE, f, [[c - w * 0.95, y - 0.7], [c + w * 0.95, y - 0.7], [c, y + 4.6]], 0, 0.5); k.slab(ROSA, f, [[c - w * 0.55, y + 0.6], [c + w * 0.55, y + 0.6], [c, y + 3.6]], 0.5, 0.56); for (const e of [-1, 1]) { k.block(MARBLE, f, c + e * w * 0.95 - 0.35, c + e * w * 0.95 + 0.35, 0, y + 1, 0, 0.9); k.slab(MARBLE, f, [[c + e * w * 0.95 - 0.4, y + 1], [c + e * w * 0.95 + 0.4, y + 1], [c + e * w * 0.95, y + 3.6]], 0.1, 0.85); } }
      // Aisle roof, then the wall of the nave above it.
      const g = q < 0 ? side([W0 + 2, -10.6], [E0, -10.6]) : side([E0, 10.6], [W0 + 2, 10.6]), v = (x) => (x - (W0 + 2 + E0) / 2) * -q, at = (x, y, h) => [x, h, -y];
      const roof = [at(W0 + 1.6, q * 19.4, 29.5), at(E0, q * 19.4, 29.5), at(E0, q * 10.5, 31.8), at(W0 + 1.6, q * 10.5, 31.8)]; if (q > 0) roof.reverse(); s.quad(TILE, ...roof);
      for (let x = W0 + 6.8; x < E0; x += 9.6) hang(k, clere, g, v(x), 31.7, 0);
      for (const x of [-95.2, -75.4, -55.6, -35.9].map((x) => x - 10).concat(-31)) { const c = v(x); if (x < W0 + 4) continue; k.hoop(MARBLE, g, [c, 38], [[2.3, 0], [2.3, 0.3], [1.55, 0.3], [1.4, 0.08]], 28); k.face(GLASS, g, Array.from({ length: 20 }, (_, i) => [c + 1.45 * cos((i / 10) * PI), 38 + 1.45 * sin((i / 10) * PI)]), 0.05); }
      brackets(k, g, -g.long / 2, g.long / 2, 42.4, { out: 0.7, high: 1.1, top: 0, pitch: 1.2 });
      const top = [at(W0 + 1, q * 11.4, 43.75), at(E0 + 1, q * 11.4, 43.75), at(E0 + 1, 0, 47.1), at(W0 + 1, 0, 47.1)]; if (q > 0) top.reverse(); s.quad(TILE, ...top);
    }

    // The front, with its three doors, three round windows and the row of statues.
    const f = side([W0, 21.2], [W0, -21.2]), edge = [[-21.2, 0], [21.2, 0], [21.2, 29.6], [11.6, 29.6], [11.6, 44.4], [9.2, 44.6], [0, 48], [-9.2, 44.6], [-11.6, 44.4], [-11.6, 29.6], [-21.2, 29.6]];
    k.slab(MARBLE, f, edge, -2, 0);
    for (const q of [[[-21.2, 0], [21.2, 0], [21.2, 29.6], [-21.2, 29.6]], [[-11.6, 29.6], [11.6, 29.6], [11.6, 44.4], [-11.6, 44.4]], [[-9.2, 44.4], [9.2, 44.4], [0, 48]]]) cut(k, front, f, 0, 0, 0.03, q);
    for (const [c, top] of [[-19.6, 29.2], [-10, 44.5], [10, 44.5], [19.6, 29.2]]) {
      const w = 1.6; k.block(MARBLE, f, c - w, c + w, 0, top, 0, 1.15);
      for (const [y0, y1] of top > 40 ? [[0, 28], [28, 44.5]] : [[0, 28]]) hang(k, pier, f, c, y0, 1.17, { wide: 3.2, part: [-1.2, 1.2, 0, min(28, y1 - y0)] });
      // Their sides, which show from the square. The higher ones also stand free above the aisles.
      for (const e of [-1, 1]) for (const [y0, y1, deep] of top > 40 ? [[0, 28, 1.15], [31, 44.5, 3.1]] : [[0, 28, 1.15]]) { const x = [W0 - 1.15, W0 - 1.15 + deep], g = e > 0 ? side([x[0], -c - w], [x[1], -c - w]) : side([x[1], -c + w], [x[0], -c + w]); hang(k, pier, g, 0, y0, 0.02, { wide: deep, part: [-1.2, 1.2, y0 ? 1.4 : 0, y1 - y0 + (y0 ? 1.4 : 0)] }); }
      for (const y of [7.4, 13.9, 22, 29.6, 41].filter((v) => v < top - 1)) k.block(MARBLE, f, c - w - 0.12, c + w + 0.12, y, y + 0.35, 0, 1.35);
      brackets(k, f, c - w - 0.5, c + w + 0.5, top, { out: 1.9, high: 1.7, top: 0 }); k.block(MARBLE, f, c - w - 0.6, c + w + 0.6, top + 1.7, top + 3.2, -1.6, 2.05); hang(k, parapet, f, c, top + 1.8, 2.08, { wide: 4.4 });
      if (top < 40) hang(k, parapet, side(c < 0 ? [W0 + 1.6, 21.7] : [W0 - 2, -21.7], c < 0 ? [W0 - 2, 21.7] : [W0 + 1.6, -21.7]), 0, top + 1.8, 0.12, { wide: 3.4 });
    }
    for (const [u0, u1] of [[-18, -11.6], [11.6, 18]]) { brackets(k, f, u0, u1, 29.2, { out: 1.1, high: 1.6, top: 1.9 }); hang(k, parapet, f, (u0 + u1) / 2, 31, 1.12, { wide: u1 - u0 }); }
    // The gable's raking edge, on brackets like the rest.
    for (const e of [-1, 1]) { const at = (t) => [e * (8.6 - 8.6 * t), 44.9 + 3.4 * t]; for (let i = 0; i < 9; i++) { const [u, y] = at((i + 0.5) / 9); k.block(MARBLE, f, u - 0.22, u + 0.22, y - 1.1, y, 0, 0.75); } const [a, b] = [at(0), at(1)], q = (p, y) => [p[0], p[1] + y], list = [q(a, 0), q(b, 0), q(b, 1.9), q(a, 1.9)]; k.slab(MARBLE, f, e < 0 ? list : [...list].reverse(), 0.55, 0.95); for (let i = 0; i < 8; i++) { const [u, y] = at((i + 0.5) / 8); k.hoop(VERDE, f, [u, y + 1], [[0.42, 0.97], [0.2, 0.97]], 12); } }
    for (const y of [22.45, 30, 41.4]) k.mould(MARBLE, f, y > 30.5 ? -8.4 : -18, y > 30.5 ? 8.4 : 18, [[0, y - 0.3], [0.4, y - 0.1], [0.4, y + 0.1], [0, y + 0.25]]);
    for (const [u, y, r] of [[0, 35.4, 4.4], [-14.8, 18.3, 2.35], [14.8, 18.3, 2.35]]) {
      k.hoop(MARBLE, f, [u, y], [[r * 1.12, 0.03], [r * 1.12, 0.45], [r, 0.5], [r * 0.62, 0.1]], 48); k.hoop(ROSA, f, [u, y], [[r * 1.14, 0.46], [r * 1.04, 0.52]], 48);
      k.face(GLASS, f, Array.from({ length: 24 }, (_, i) => [u + r * 0.64 * cos((i / 12) * PI), y + r * 0.64 * sin((i / 12) * PI)]), 0.09);
      for (let i = 0; i < 16; i++) { const a = (i / 8) * PI, p = (q) => f.at(u + q * cos(a), y + q * sin(a), 0.16); s.bar(MARBLE, p(r * 0.14), p(r * 0.62), 0.12, 0.06); } k.hoop(MARBLE, f, [u, y], [[r * 0.2, 0.18], [r * 0.08, 0.18]], 16); k.hoop(MARBLE, f, [u, y], [[r * 0.46, 0.18], [r * 0.4, 0.18]], 24);
    }
    for (const [u, w, y, apex, wall] of [[0, 5.4, 14.4, 23.4, 2.4], [-14.8, 3.3, 11, 16.4, 1.7], [14.8, 3.3, 11, 16.4, 1.7]]) {
      const door = y * 0.52, h = { u, w, y0: 0.3, y1: y, rise: w * 0.56 }, spring = y - w * 0.56, a = w / 2 + wall;
      k.pane("metal #3d3f38", f, u - w * 0.3, u + w * 0.3, 0, door, 0.35); k.pane(MARBLE, f, u - w / 2, u + w / 2, 0, spring + 0.4, 0.28); k.pane(VERDE, f, u - w * 0.36, u + w * 0.36, 0, door + 0.35, 0.31); k.block(MARBLE, f, u - w / 2, u + w / 2, door + 0.4, door + 1.3, 0, 0.55);
      k.face("paint #6d6f7a", f, k.arched(u, w, door + 1.3, y, w * 0.56), 0.4); k.face("paint #b08d57", f, k.arched(u, w * 0.7, door + 1.5, y - 0.8, w * 0.4), 0.42);
      for (const [e, o, m] of [[0.35, 0.9, MARBLE], [0.7, 1.25, ROSA], [1.15, 1.6, MARBLE]]) k.frame(m, f, h, e, o, { teeth: 0, sill: 0 });
      for (const q of [-1, 1]) { k.slab(MARBLE, f, q < 0 ? [[u - a, spring + 0.6], [u - a + 0.75, spring + 0.6], [u, apex - 1.4], [u, apex]] : [[u + a - 0.75, spring + 0.6], [u + a, spring + 0.6], [u, apex], [u, apex - 1.4]], 0, 1.75); const c = u + q * (a - 0.1); k.block(MARBLE, f, c - 0.5, c + 0.5, 0, spring + 2.4, 0, 1.7); k.block(ROSA, f, c - 0.3, c + 0.3, 1, spring - 0.3, 1.7, 1.74); k.lathe(MARBLE, [W0 - 1.2, -c], 4, [[0.45, spring + 2.4], [0.45, spring + 4], [0.6, spring + 4.1], [0.05, spring + 6.6]]); }
      k.slab("stone #d8cfbf", f, [[u - a + 0.9, spring + 1.2], [u + a - 0.9, spring + 1.2], [u, apex - 1.5]], 0, 0.7); k.hoop("paint #b08d57", f, [u, y + (apex - y) * 0.32], [[w * 0.17, 0.74], [0.02, 0.74]], 20);
    }

    // The base of the dome: round apses on the diagonals, then the three great ones with their chapels.
    const slant = (a, b, y0, y1, pic) => { const f = side(a, b), n = max(1, near(f.long / pic.w)); for (let i = 0; i < n; i++) hang(k, pic, f, -f.long / 2 + (f.long * (i + 0.5)) / n, 0, 0, { wide: f.long / n, part: [-pic.w / 2, pic.w / 2, y0, y1] }); return f; };
    const D = 21.4;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      // The slanting wall between the nave or a chapel and the next, with the round apse above.
      const c = [i * D, j * 18.6], west = i < 0, a = [i * (west ? 25.6 : 28.4), j * (west ? 20.4 : 17.9)], b = [i * 17.9, j * 28.4], [p, q] = i * j > 0 ? [a, b] : [b, a];
      const f = slant(p, q, 0, 27, flank); k.pane(MARBLE, f, -f.long / 2, f.long / 2, 27, 31.4, 0); brackets(k, f, -f.long / 2, f.long / 2, 27.4, { out: 0.9, top: 1.6 }); gabled(k, f, 0, 1.6, 9, 18, { gable: 2.8 });
      for (const e of [-1, 1]) { k.block(MARBLE, f, (e * f.long) / 2 - 0.9, (e * f.long) / 2 + 0.9, 0, 27.6, 0, 0.7); hang(k, pier, f, (e * f.long) / 2, 0, 0.72, { wide: 1.8 }); }
      for (const [e, o] of [[a, [i * 20, j * 14]], [b, [i * 13, j * 20]]]) { const v = [k.xyz(e, 15), k.xyz(o, 15), k.xyz(o, 31.4), k.xyz(e, 31.4)]; s.quad(MARBLE, ...v); s.quad(MARBLE, ...v.reverse()); }
      s.quad(TILE, ...(i * j > 0 ? [k.xyz(a, 30), k.xyz(b, 30), k.xyz([0.2 * i, 4 * j], 30.6), k.xyz([4 * i, 0.2 * j], 30.6)] : [k.xyz(b, 30), k.xyz(a, 30), k.xyz([4 * i, 0.2 * j], 30.6), k.xyz([0.2 * i, 4 * j], 30.6)]));
      const n = 20, m = [i * 18.2, j * 18.2], ring = (r, y) => Array.from({ length: n }, (_, t) => [m[0] + r * cos((t / n) * 2 * PI), y, -(m[1] + r * sin((t / n) * 2 * PI))]);
      s.skin(MARBLE, [[8.1, 30], [8.1, 31], [7.7, 31.1], [7.7, 35.6], [8.3, 35.9], [8.5, 36.5]].map(([r, y]) => ring(r, y)), { cap: false }); s.skin(TILE, [[8.6, 36.45], [5.2, 39.6], [0.3, 43.4]].map(([r, y]) => ring(r, y)));
      const wall = ngon(m, 7.72, n, 9); for (const [t, g] of sides(wall).entries()) { if (g.out[0] * i + g.out[1] * j < 0.05) continue; if (t % 2) { k.face("stone #a79f8f", g, k.arched(0, 1.5, 31.5, 35, 0.75, 6), 0.12); k.frame(MARBLE, g, { u: 0, w: 1.5, y0: 31.5, y1: 35, rise: 0.75 }, 0.16, 0.3, { teeth: 0, sill: 0 }); } else for (const e of [-0.45, 0.45]) k.block(MARBLE, g, e - 0.17, e + 0.17, 31.3, 35.6, 0, 0.42); }
    }
    for (const turn of [0, 90, 270]) {
      const a = (turn * PI) / 180, C = [29.7 * cos(a), 29.7 * sin(a)], low = ngon(C, 18.1, 8, 0), high = ngon(C, 10.6, 8, 0), faces = (f) => f.out[0] * cos(a) + f.out[1] * sin(a) > -0.2;
      for (const f of sides(low)) {
        if (!faces(f)) continue; const L = f.long / 2;
        hang(k, chapel, f, 0, 0, 0, { wide: f.long }); for (const e of [-1, 1]) { k.block(MARBLE, f, e * L - 0.85, e * L + 0.85, 0, 17.8, 0, 0.55); hang(k, pier, f, e * L, 0, 0.57, { wide: 1.7, part: [-1.2, 1.2, 0, 17.8] }); }
        for (const [y, o] of [[6.35, 0.25], [13.95, 0.2]]) k.mould(MARBLE, f, -L, L, [[0, y - 0.18], [o, y - 0.05], [o, y + 0.05], [0, y + 0.12]]);
        k.block(MARBLE, f, -L - 0.2, L + 0.2, 17.7, 18.2, 0, 0.7); k.block(MARBLE, f, -L - 0.2, L + 0.2, 18.2, 19.8, 0.2, 0.55); gabled(k, f, 0, 1.7, 8, 14.2, { gable: 3 });
      }
      s.skin(TILE, [lift(grow(low, -0.2), 17.6), lift(high, 19.4)], { cap: false });
      for (const f of sides(high)) {
        if (!faces(f)) continue; const L = f.long / 2;
        hang(k, choir, f, 0, 18.2, 0, { wide: f.long }); for (const e of [-1, 1]) k.block(MARBLE, f, e * L - 0.6, e * L + 0.6, 18, 29, 0, 0.45);
        k.glazing(f, { u: 0, w: 1.9, y0: 20.6, y1: 26, rise: 1.8 }, 0.1, { bar: MARBLE, cross: 0 }); k.frame(MARBLE, f, { u: 0, w: 1.9, y0: 20.6, y1: 26, rise: 1.8 }, 0.35, 0.35, { teeth: 0 });
        brackets(k, f, -L - 0.25, L + 0.25, 28.7, { out: 0.9, high: 1.3, top: 1.7 }); hang(k, parapet, f, 0, 29.9, 0.92, { wide: f.long + 0.5 });
        // Sloping buttresses under tiles, from each corner down to the chapels' edge.
        { const dir = f.at(L, 0, 0), c = [dir[0], -dir[2]], r = hypot(c[0] - C[0], c[1] - C[1]), v = [(c[0] - C[0]) / r, (c[1] - C[1]) / r]; if (v[0] * cos(a) + v[1] * sin(a) > 0) { const n = [-v[1] * 0.55, v[0] * 0.55], p = (q, e, y) => k.xyz([C[0] + v[0] * q + n[0] * e, C[1] + v[1] * q + n[1] * e], y), r1 = 18.6; s.quad(TILE, p(r1, -1.2, 21), p(r1, 1.2, 21), p(r, 1.2, 27.6), p(r, -1.2, 27.6)); s.quad(MARBLE, p(r, 1, 18), p(r1, 1, 18), p(r1, 1, 20.95), p(r, 1, 27.55)); s.quad(MARBLE, p(r1, -1, 18), p(r, -1, 18), p(r, -1, 27.55), p(r1, -1, 20.95)); s.quad(MARBLE, p(r1, 1, 17), p(r1, -1, 17), p(r1, -1, 20.95), p(r1, 1, 20.95)); } }
      }
      s.skin(TILE, [[11, 30.2], [10.6, 32.4], [9.3, 36], [7.6, 38.6], [5.2, 40.6], [2.6, 41.7], [0.5, 42]].map(([r, y]) => lift(ngon(C, r, 8, 0), y)));
      k.lathe(MARBLE, C, 8, [[0.6, 41.8], [0.5, 42.6], [0.15, 43.3]]);
    }

    // The drum with its round windows, the band that was never covered in marble, and the dome with eight ribs.
    k.lathe(MARBLE, O, 8, [[26, 26], [26, 41.3], [26.4, 41.5], [26.4, 42], [25.3, 42.1]], 0, false);
    for (const f of sides(ngon(O, 26, 8, 0))) for (const e of [-0.5, 0.5]) hang(k, clere, f, (e * f.long) / 2, 29.6, 0.02, { wide: f.long / 2 });
    for (const f of sides(ngon(O, 25.25, 8, 0))) {
      const L = f.long / 2; hang(k, drum, f, 0, 41.9, 0, { wide: f.long }); for (const e of [-1, 1]) { const c = e * L; k.block(MARBLE, f, min(c, c - e * 1.35), max(c, c - e * 1.35), 41.9, 53, 0, 0.45); for (const y of [43.4, 47.6]) k.block(VERDE, f, c - e * 0.72 - 0.42, c - e * 0.72 + 0.42, y, y + 3.6, 0.45, 0.47); for (const y of [43.6, 47.8]) k.block(MARBLE, f, c - e * 0.72 - 0.26, c - e * 0.72 + 0.26, y, y + 3.2, 0.47, 0.49); }
      k.hoop(MARBLE, f, [0, 47.4], [[3.8, 0.02], [3.8, 0.5], [3.3, 0.55], [2.35, 0.1]], 40); k.hoop(VERDE, f, [0, 47.4], [[3.45, 0.57], [3.3, 0.57]], 40); k.face(GLASS, f, Array.from({ length: 24 }, (_, i) => [2.4 * cos((i / 12) * PI), 47.4 + 2.4 * sin((i / 12) * PI)]), 0.08);
      k.block(MARBLE, f, -L - 0.2, L + 0.2, 53, 53.6, 0, 0.75);
      // Rough brown stone, with the stubs of beams for a gallery that was built on one side only.
      k.block("ashlar #9c8468", f, -L, L, 53.6, 59.2, -1, -0.25); k.row("ashlar #7d6952", f, -L + 1.6, L - 1.6, 1.25, 0.5, 56.3, 56.9, -0.25, 0.25); k.block("ashlar #b09a7c", f, -L - 0.1, L + 0.1, 59.2, 59.9, -1, 0.15);
    }
    const shell = [[24.85, 59.7], [24.75, 61.4], [24, 65.1], [23, 68.3], [22, 70.9], [21, 73.2], [20, 74.9], [18, 78.1], [16, 80.8], [14, 83.2], [12, 85.2], [10, 87], [8, 88.4], [6.4, 89.2]];
    k.lathe("tiles #a34f35", O, 8, shell);
    for (let i = 0; i < 8; i++) {
      // White ribs down the corners.
      const a = ((i + 0.5) * PI) / 4, v = [cos(a), sin(a)], n = [-v[1], v[0]], at = ([r, y], e, up) => { const q = r / cos(PI / 8) + up; return k.xyz([v[0] * q + n[0] * e, v[1] * q + n[1] * e], y + up * 0.45); };
      for (let j = 0; j + 1 < shell.length; j++) { const [p, q] = [shell[j], shell[j + 1]], w = 1.05 - 0.5 * (j / shell.length), z = 1.05 - 0.5 * ((j + 1) / shell.length); s.quad(RIB, at(p, -w, 0.55), at(p, w, 0.55), at(q, z, 0.55), at(q, -z, 0.55)); s.quad(RIB, at(p, w, 0.55), at(p, w, -0.8), at(q, z, -0.8), at(q, z, 0.55)); s.quad(RIB, at(p, -w, -0.8), at(p, -w, 0.55), at(q, -z, 0.55), at(q, -z, -0.8)); }
      k.lathe("ashlar #a08a6d", [v[0] * 26.9, v[1] * 26.9], 4, [[1.15, 53.5], [1.15, 60.4], [1.3, 60.5], [1.3, 61.1], [0.5, 61.8]], (a * 180) / PI);
    }
    // Rows of small round openings in the shell.
    const faces = sides(ngon(O, 1, 8, 0)); for (const f of faces) { const [x, y] = f.out, n = [-y, x]; for (const [r, h, w] of [[22.4, 69.9, 5.6], [18.6, 77.2, 4.4], [13.6, 83.6, 2.8]]) for (const e of [-1, 0, 1]) { const c = [x * (r + 0.25) + n[0] * e * w, y * (r + 0.25) + n[1] * e * w]; k.lathe("stone #4a4038", c, 4, [[0.34, h - 0.4], [0.34, h + 0.42]]); } }
    // The lantern: a gallery, buttresses with scrolls around an octagon, a cone, and the gilded ball with its cross.
    k.lathe(MARBLE, O, 8, [[6.4, 88.8], [7, 89.3], [7, 90.3], [6.8, 90.3], [6.8, 89.7], [3.4, 89.8]], 0, false); k.lathe(MARBLE, O, 8, [[6.9, 90.9], [7.1, 90.9], [7.1, 91.1], [6.9, 91.1]], 0, false);
    for (const f of sides(ngon(O, 6.95, 8, 0))) k.row(MARBLE, f, -f.long / 2, f.long / 2, 0.5, 0.14, 90.2, 90.95, -0.1, 0.06);
    k.lathe(MARBLE, O, 8, [[2.75, 89.7], [2.75, 98.9], [3.2, 99.2], [3.5, 99.9], [2.9, 100], [2.8, 101.2]], 0);
    for (const f of sides(ngon(O, 2.75, 8, 0))) { k.face("glass #2c3238", f, k.arched(0, 0.95, 90.6, 98, 0.5, 8), 0.06); k.frame(MARBLE, f, { u: 0, w: 0.95, y0: 90.6, y1: 98, rise: 0.5 }, 0.18, 0.2, { teeth: 0, sill: 0 }); k.slab(MARBLE, f, [[-0.75, 99.9], [0.75, 99.9], [0.45, 101.2], [0, 101.7], [-0.45, 101.2]], 0.35, 0.6); }
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4, v = [cos(a), sin(a)], n = [-v[1] * 0.32, v[0] * 0.32], p = (q, e, y) => k.xyz([v[0] * q + n[0] * e, v[1] * q + n[1] * e], y), line = [[5.7, 89.7], [5.7, 94], [5.3, 94.6], [4.8, 94.5], [4.3, 95.4], [3.7, 97.2], [2.8, 98.4]]; for (let j = 0; j + 1 < line.length; j++) { const [b, c] = [line[j], line[j + 1]]; s.quad(MARBLE, p(b[0], -1, b[1]), p(b[0], 1, b[1]), p(c[0], 1, c[1]), p(c[0], -1, c[1])); for (const e of [-1, 1]) { const q = [p(b[0], e, b[1]), p(2.6, e, b[1]), p(2.6, e, c[1]), p(c[0], e, c[1])]; s.quad(MARBLE, ...(e > 0 ? q : q.reverse())); } } k.lathe(MARBLE, [v[0] * 3.25, v[1] * 3.25], 6, [[0.28, 99.9], [0.28, 101], [0.4, 101.2], [0.05, 102.8]]); }
    k.lathe(MARBLE, O, 8, [[2.5, 101], [2.2, 102.6], [0.55, 109.6], [0.75, 109.9], [0.4, 110.4]]); ballOf(k, GOLD, O, 111.6, 1.2);
    s.bar(GOLD, [0, 112.7, 0], [0, 115.6, 0], 0.16); s.bar(GOLD, [0, 114.7, -0.75], [0, 114.7, 0.75], 0.14);
    await save(k, "santa-maria-del-fiore", "Santa Maria del Fiore", process.env.DUOMO ?? "w43768260", [681638.68, 4849149.87], 0, "Its outline, roofs, dome, drum, apses and lantern are measured in the city's laser scan of 2023, up to the gilded ball. The cross above it is estimated. Windows, doors and statues are simplified, and the marble panels are painted in code from openly licensed photos.");
  },
  // x runs east and y north from the tower's middle, and heights are above the square.
  async campanile() {
    const k = gothic(), H = 6.5, C = 5.85, parts = [0, 13.4, 29.2, 42.2, 56, 79];
    const wall = await paint(k, 10.4, 79, 24, WHITE, (b) => {
      const f = (y0, y1, c) => b.band(y0, y1, c);
      f(0.4, 0.8, GREEN); b.row(-5.2, 5.2, 1.6, 3.2, 2.6, { inner: "#dccfb8" });
      // Hexagons below, lozenges above, then statues in niches.
      f(3.5, 3.8, PINK); b.row(-5.2, 5.2, 4, 7.4, 1.49, { inner: PINK, thick: 0.2, mark: (x, y) => { b.ring(x, y, 0.55, WHITE, GREEN, 0.1); b.ring(x, y, 0.3, SHADE); } }); f(7.7, 8, GREEN); f(8.2, 8.6, PINK); b.checks(8.7, 9.1, 0.5, WHITE, GREEN);
      b.row(-5.2, 5.2, 9.4, 12.3, 1.49, { inner: PINK, thick: 0.2, mark: (x, y) => { b.lozenge(x, y, 0.55, 0.85, WHITE); b.lozenge(x, y, 0.32, 0.5, GREEN); } }); f(12.6, 13, GREEN); f(13.6, 14, PINK); b.checks(14.2, 14.7, 0.6, WHITE, GREEN);
      for (const [y0, y1] of [[15.4, 20], [21, 25.6]]) for (let i = 0; i < 4; i++) { const x = -3.9 + i * 2.6; b.panel(x - 1.2, x + 1.2, y0, y1, GREEN, 0.14); b.arch(x, 0.62, y0 + 0.4, y1 - 0.4, y0 < 20 ? "#5a6660" : PINK); if (y0 < 20) { b.arch(x, 0.25, y0 + 0.5, y1 - 1.3, WHITE); b.ring(x, y1 - 1.35, 0.17, WHITE); } else b.arch(x, 0.44, y0 + 0.55, y1 - 0.65, WHITE); }
      f(20.2, 20.5, PINK); f(26, 26.4, GREEN); b.checks(26.6, 27.3, 0.8, WHITE, GREEN); f(27.6, 28, PINK); f(28.3, 28.7, GREEN);
      for (const y of [29.4, 42.4]) { b.row(-5.2, 5.2, y + 0.3, y + 1, 0.8, { inner: PINK, thick: 0.1 }); b.panel(-5.2, 5.2, y + 1.4, y + 10.8, GREEN, 0.25); for (const x of [-4.4, 0, 4.4]) { b.panel(x - 0.6, x + 0.6, y + 1.9, y + 3.4, GREEN, 0.1); if (x) b.arch(x, 0.42, y + 3.8, y + 8.4, PINK); b.panel(x - 0.6, x + 0.6, y + 8.8, y + 10.4, GREEN, 0.1); } for (const x of [-2.2, 2.2]) b.poly([[x - 1.5, y + 10.5], [x + 1.5, y + 10.5], [x + 1.5, y + 9.2], [x, y + 10.2], [x - 1.5, y + 9.2]], PINK); b.checks(y + 11.2, y + 11.8, 0.7, PINK, WHITE); }
      b.checks(56.2, 57, 0.9, WHITE, GREEN); b.panel(-5.2, 5.2, 57.4, 77.4, GREEN, 0.25); for (const q of [-1, 1]) for (const [y0, y1, c] of [[58, 60.4, WHITE], [60.8, 66, PINK], [66.4, 69.2, WHITE], [69.6, 72.4, WHITE], [72.8, 75, PINK]]) { b.panel(q * 4.35 - 0.62, q * 4.35 + 0.62, y0, y1, GREEN, 0.12, c); if (c === WHITE) b.ring(q * 4.35, (y0 + y1) / 2, 0.36, WHITE, GREEN, 0.12); }
      b.poly([[-3.4, 72.4], [-3.4, 77], [-0.4, 77]], PINK); b.poly([[3.4, 72.4], [3.4, 77], [0.4, 77]], PINK); b.checks(77.6, 78.6, 1, WHITE, GREEN);
    });
    const post = await paint(k, 1.15, 13, 30, WHITE, (b) => { b.band(0.3, 0.6, GREEN); b.panel(-0.42, 0.42, 1, 6, GREEN, 0.07, PINK); b.band(6.3, 6.6, GREEN); b.band(6.7, 6.9, PINK); b.panel(-0.42, 0.42, 7.2, 12.2, GREEN, 0.07, PINK); b.band(12.5, 12.75, GREEN); });
    for (const f of sides(square([0, 0], H))) {
      hang(k, wall, f, 0, 0, 0.02); k.pane(MARBLE, f, -f.long / 2, f.long / 2, 0, 79, 0);
      for (const y of [29.4, 42.4]) for (const u of [-2.2, 2.2]) { gabled(k, f, u, 1.75, y + 2.3, y + 8.6, { out: 0.35, gable: 2 }); }
      gabled(k, f, 0, 4.1, 58.6, 70.4, { out: 0.45, gable: 5.6, lights: 3 });
    }
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = [i * C, j * C]; k.lathe(MARBLE, c, 8, [[1.36, 0], [1.36, 79]], 0, false); for (const f of sides(ngon(c, 1.36, 8, 0))) if (f.out[0] * i + f.out[1] * j > -0.1) for (let y = 0; y + 13 <= 79; y += 13.15) hang(k, post, f, 0, y, 0.02, { wide: f.long }); }
    const plan = (e) => { const a = H + e, m = C; return [[-m + 0.56, -a - 0.7], [m - 0.56, -a - 0.7], [m + 0.56, -a - 0.7], [a + 0.7, -m - 0.56], [a + 0.7, -m + 0.56], [a + 0.7, m - 0.56], [a + 0.7, m + 0.56], [m + 0.56, a + 0.7], [m - 0.56, a + 0.7], [-m + 0.56, a + 0.7], [-m - 0.56, a + 0.7], [-a - 0.7, m + 0.56], [-a - 0.7, m - 0.56], [-a - 0.7, -m + 0.56], [-a - 0.7, -m - 0.56], [-m - 0.56, -a - 0.7]]; };
    for (const y of [3.4, 13.2, 29.2, 42.2, 56]) k.ledge(MARBLE, plan(0), [[-0.6, y - 0.35], [0.25, y - 0.1], [0.3, y + 0.15], [-0.6, y + 0.4]]);
    // The gallery on brackets, a low roof under tiles, and a mast.
    for (const f of sides(plan(0))) { const L = f.long / 2; k.pane(`stone ${SHADE}`, f, -L, L, 78.6, 81.8, 0); k.row(MARBLE, f, -L, L, 1, 0.36, 78.9, 80.3, 0, 0.45); k.row(MARBLE, f, -L, L, 1, 0.42, 80.3, 81.6, 0, 0.85); }
    k.ledge(MARBLE, plan(0), [[0, 81.6], [1, 81.7], [1.05, 82.1], [0.9, 82.2], [0.9, 84.9], [0.55, 84.9], [0.55, 82.5], [-2, 82.5]]);
    for (const f of sides(plan(0.9))) { const L = f.long / 2; if (f.long > 3) { k.row(VERDE, f, -L, L, 1.6, 0.8, 82.7, 83.3, 0, 0.03); k.row(VERDE, f, -L, L, 1.6, 0.5, 83.8, 84.3, 0, 0.03); } }
    k.lathe(TILE, [0, 0], 4, [[6.6, 85.6], [0.3, 88.9]]); k.lathe(MARBLE, [0, 0], 4, [[6.5, 82.5], [6.5, 85.6]]); k.turned("metal #6d6a64", 0, 0, [[0.14, 88.8], [0.07, 97.5]], 6);
    await save(k, "giottos-campanile", "Giotto's Campanile", "w251650632", [681538.25, 4849116.95], 0, "Its plan, parapet and roof are measured in the city's laser scan of 2023. The scan misses the thin mast, so its height is estimated from photos. Windows and cornices are placed from openly licensed photos, and the marble panels are painted in code.");
  },

  async baptistery() {
    const k = gothic(), { s } = k, O = [0, 0], A = 15.1, L = A * tan(PI / 8);
    const wall = await paint(k, L * 2, 19.6, 40, WHITE, (b) => {
      const g = (x0, x1, y0, y1) => b.rect(x0, x1, y0, y1, GREEN);
      for (let y = 0.6; y < 17; y += 1.1) if (abs(y - 9) > 0.9) for (const q of [-1, 1]) g(q < 0 ? -L : L - 1.25, q < 0 ? -L + 1.25 : L, y, y + 0.5);
      g(-L, L, 0, 0.4); for (const [a, c] of [[-5, -2.2], [-1.6, 1.6], [2.2, 5]]) { b.row(a, c, 0.9, 4.7, 1.5, { thick: 0.14, gap: 0.1 }); b.row(a, c, 5, 7.6, 1.5, { thick: 0.14, gap: 0.1 }); } for (const x of [-1.9, 1.9]) g(x - 0.28, x + 0.28, 0.4, 7.9); g(-L, L, 7.9, 8.4); b.band(8.4, 9.5, "#ddd4c2");
      // Three arches, the middle one wider, over blind arcades.
      for (const [x, r, top] of [[-3.55, 1.45, 16.4], [0, 1.95, 17], [3.55, 1.45, 16.4]]) { b.arch(x, r + 0.22, 9.5, top + 0.22, GREEN, false); b.arch(x, r, 9.5, top, WHITE, false); const n = 3, w = (r * 2) / n; for (let i = 0; i < n; i++) { const c = x - r + w * (i + 0.5); b.arch(c, w * 0.46, 9.6, 12, GREEN, false); b.arch(c, w * 0.36, 9.6, 11.85, WHITE, false); } g(x - r, x + r, 12.2, 12.4); g(x - r, x + r, top - r - 0.1, top - r + 0.06); for (const q of [-0.45, 0.45]) g(x + q * r - 0.05, x + q * r + 0.05, top - r, top - 0.25); }
      for (const y of [17.5, 18.4]) g(-L, L, y, y + 0.4);
    });
    const attic = await paint(k, 12.2, 3.7, 44, WHITE, (b) => { for (const x of [-3.9, 0, 3.9]) { b.panel(x - 1.7, x + 1.7, 0.2, 3.4, GREEN, 0.12); for (const q of [-1.1, 0, 1.1]) { b.panel(x + q - 0.5, x + q + 0.5, 0.42, 3.2, GREEN, 0.07); } b.rect(x - 0.15, x + 0.15, 0.7, 1.2, DARK); } });
    k.lathe(MARBLE, O, 8, [[A, -0.5], [A, 19.6], [A + 0.5, 19.8], [A + 0.55, 20], [14.75, 20.2], [14.75, 23.5], [15.4, 23.8], [15.7, 24.4]], 0, false);
    k.lathe("stone #e4e0d6", O, 8, [[15.75, 24.2], [15.7, 24.6], [2.1, 34.4]], 0); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4, q = (r) => r / cos(PI / 8), p = (r, y) => [cos(a) * q(r), y, -sin(a) * q(r)]; s.bar(MARBLE, p(15.6, 24.7), p(2, 34.5), 0.42, 0.24); }
    for (const [i, f] of sides(ngon(O, A, 8, 0)).entries()) {
      const west = i === 4; hang(k, wall, f, 0, 0, 0.02); k.block(MARBLE, f, -L, L, 8.4, 9.5, 0, 0.32);
      if (!west) for (const [x, r] of [[-3.55, 0], [0, 1], [3.55, 0]]) { const arch = { y0: 12.8, y1: 15.2 }; if (r) { k.pane(GLASS, f, x - 0.5, x + 0.5, arch.y0, arch.y1, 0.05); for (const e of [-1, 1]) k.block(MARBLE, f, x + e * 0.75 - 0.18, x + e * 0.75 + 0.18, arch.y0 - 0.2, arch.y1, 0, 0.3); k.slab(MARBLE, f, [[x - 1.1, arch.y1], [x + 1.1, arch.y1], [x, arch.y1 + 0.9]], 0, 0.4); } else { k.face(GLASS, f, k.arched(x, 0.8, arch.y0, arch.y1, 0.4), 0.05); k.frame(MARBLE, f, { u: x, w: 0.8, ...arch, rise: 0.4 }, 0.2, 0.2, { teeth: 0 }); } }
      for (const x of [-1.98, 1.98]) k.block(MARBLE, f, x - 0.2, x + 0.2, 9.5, 15, 0, 0.3);
      const g = sides(ngon(O, 14.75, 8, 0))[i]; hang(k, attic, g, 0, 20, 0.02); for (const x of [-5.75, -1.95, 1.95, 5.75]) k.block(MARBLE, g, x - 0.18, x + 0.18, 20.2, 23.6, 0, 0.14);
      // Bronze doors in the east, south and north, the eastern ones gilded.
      if (i % 2 === 0 && !west) { k.pane(i ? "metal #4b4a3c" : GOLD, f, -1.35, 1.35, 0.3, 6, 0.32); if (!i) { k.pane("metal #4b3d22", f, -0.05, 0.05, 0.3, 6, 0.36); for (const q of [-0.7, 0.7]) for (let j = 0; j < 5; j++) k.hoop("metal #8d6a2a", f, [q, 0.95 + j * 1.12], [[0.5, 0.34], [0.44, 0.34]], 4, 0.125, 1.125); } for (const e of [-1, 1]) { k.block("stone #5c6058", f, e * 1.6 - 0.25, e * 1.6 + 0.25, 0, 6.6, 0, 0.4); k.turned(MARBLE, ...spot(f, e * 2.35, 0.55), [[0.42, 0], [0.38, 0.4], [0.34, 6.4], [0.5, 7], [0.5, 7.3]], 12); } k.block("stone #5c6058", f, -1.85, 1.85, 6, 6.7, 0, 0.42); k.block(MARBLE, f, -2.9, 2.9, 7.3, 8.4, 0, 0.95); for (const x of [-1.4, 0, 1.4]) figure(k, "stone #cfc4b0", spot(f, x, 0.6), 9.5, 2.7); }
    }
    // The square choir in the west.
    const plan = [[-20.7, -6.4], [-14, -6.4], [-14, 6.4], [-20.7, 6.4]]; for (const [i, f] of sides(plan).entries()) { if (i === 1) continue; const a = f.long / 2; k.pane(MARBLE, f, -a, a, -0.5, 13.2, 0); hang(k, wall, f, 0, 0, 0.02, { wide: f.long, part: [-L, L, 0, 13] }); k.block(MARBLE, f, -a, a, 8.4, 9.5, 0, 0.32); k.block(MARBLE, f, -a - 0.3, a + 0.3, 13, 13.5, 0, 0.4); }
    k.lid("stone #d9d3c6", grow(plan, 0.35), 13.6);
    k.lathe(MARBLE, O, 8, [[2.3, 34.2], [2.3, 34.8], [1.7, 34.9], [1.7, 37.3], [2.05, 37.5], [2, 37.8], [0.25, 39]], 0); for (const f of sides(ngon(O, 1.7, 8, 0))) k.face("glass #2c3238", f, k.arched(0, 0.7, 35.1, 37, 0.35, 6), 0.04); ballOf(k, GOLD, O, 39.5, 0.5); s.bar(GOLD, [0, 40, 0], [0, 41.2, 0], 0.08); s.bar(GOLD, [0, 40.8, -0.35], [0, 40.8, 0.35], 0.08);
    await save(k, "baptistery-of-saint-john", "Baptistery of Saint John", "w166821303", [681486.3, 4849149], 0, "Its plan, eaves, marble roof and lantern are measured in the city's laser scan of 2023. Doors, windows and arches are placed from openly licensed photos and simplified, and the green and white marble is painted in code.");
  },

  // x runs east and y north on the scan's grid from a spot in the old courtyard, and heights are above the square, 50.7 m above the sea.
  async palazzo() {
    const k = gothic(), { s } = k, STONE = "ashlar #ad8d5f", TRIM = "stone #bfa274", PALE = "stone #ddd3bd", DEEP = "stone #7f6646", SLIT = "glass #2b2f33";
    let seed = 7; const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647, tones = ["#b39364", "#a78758", "#bd9e70", "#9c7d50", "#b89a6e", "#ab8a5a", "#c4a67a"];
    // Rough blocks in uneven courses.
    const rough = await paint(k, 9, 9, 44, "#7a6242", (b) => { for (let y = 0; y < 9 - 1e-6; y += 0.5) for (let x = -4.5; x < 4.5 - 0.05;) { const w = min(4.5 - x, 0.55 + roll() * 0.75), e = x + w > 4.3 ? 4.5 : x + w; b.rect(x + 0.02, e - 0.02, y + 0.03, y + 0.47, tones[Math.floor(roll() * 7)]); b.rect(x + 0.05, e - 0.05, y + 0.38, y + 0.46, "#c9ad82"); x = e; } });
    const stone = (f, y0, y1, d = 0.02, u0 = -f.long / 2, u1 = f.long / 2) => { const n = max(1, near((u1 - u0) / 9)), w = (u1 - u0) / n; for (let y = y0; y < y1 - 0.01; y += 9) for (let i = 0; i < n; i++) hang(k, rough, f, u0 + w * (i + 0.5), y, d, { wide: w - 0.004, part: [-4.5, 4.5, 0, min(9, y1 - y)] }); };
    const TOP = [[-22.2, -18.5], [5, -28.1], [13.1, 21], [-15.6, 26.2]], BASE = grow(TOP, -1.35);
    // Two-light windows with round heads in marble frames, under an arch of long stones.
    const pair = (f, u, y, w = 2.5, h = 4.6) => { const o = { u, w, y0: y, y1: y + h, rise: w / 2 }; k.frame(TRIM, f, o, 0.75, 0.1, { teeth: 0.2, sill: 0 }); k.frame(PALE, f, o, 0.2, 0.2, { teeth: 0, sill: 0.1 }); k.face("glass #465a60", f, k.arched(u, w, y, y + h, w / 2), 0.06); k.block(PALE, f, u - 0.1, u + 0.1, y, y + h * 0.62, 0.06, 0.2); for (const q of [-1, 1]) k.hoop(PALE, f, [u + q * w * 0.25, y + h * 0.6], [[w * 0.25, 0.18], [w * 0.18, 0.18]], 12, 0, 0.5); k.hoop(PALE, f, [u, y + h * 0.82], [[w * 0.14, 0.18], [0.02, 0.18]], 12); };
    const hatch = (f, u, y, w, h, m = SLIT) => { k.pane(m, f, u - w / 2, u + w / 2, y, y + h, 0.05); k.hoop(TRIM, f, [u, y + h], [[w * 0.95, 0.06], [w * 0.5, 0.06]], 10, 0, 0.5); k.face(m, f, k.arched(u, w, y + h - 0.01, y + h + w / 2, w / 2), 0.05); };
    const merlons = (f, y, h, w, pitch, thick, swallow) => { const n = near((f.long - w) / pitch), step = (f.long - w) / n; for (let i = 0; i <= n; i++) { const u = -f.long / 2 + w / 2 + i * step; if (swallow) k.slab(STONE, f, [[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u, y + h * 0.66], [u - w / 2, y + h]], -thick, 0); else k.block(STONE, f, u - w / 2, u + w / 2, y, y + h, -thick, 0); } };
    const COAT = ["paint #c04437", "paint #e2dccb", "paint #7f86ad", "paint #e2dccb", "paint #c04437", "paint #cdb98c"];
    for (const [i, f] of sides(BASE).entries()) {
      const L = f.long / 2, east = i === 1; k.pane(STONE, f, -L, L, -0.8, 27.2, 0); if (east) continue; stone(f, 0, 27);
      for (const y of [11, 21.8]) k.block(TRIM, f, -L, L, y - 0.18, y + 0.06, 0, 0.18);
      const n = max(4, near(f.long / 5.6)), west = i === 3;
      const spots = west ? [-17.4, -12.2, -7, 9.6, 14.6].concat([4.7]) : Array.from({ length: n }, (_, j) => -L + (f.long * (j + 0.5)) / n);
      for (const u of spots) { pair(f, u, 11.4); pair(f, u, 22, 2.4, 4.3); if (!west || u < 0) k.pane(SLIT, f, u - 0.4, u + 0.4, 18.2, 19.6, 0.06); else hatch(f, u, 16.4, 1.7, 2); }
      for (const u of west ? [-15.6, -7.8, -1.6, 16] : spots.filter((_, j) => j % 2)) hatch(f, u, 3.6, 1.1, 2.9);
      if (west) { const u = 11; k.pane("wood #2e241c", f, u - 1.6, u + 1.6, 0, 4, 0.08); k.face("wood #2e241c", f, k.arched(u, 3.2, 3.9, 5.6, 1.6), 0.08); k.frame(TRIM, f, { u, w: 3.2, y0: 0, y1: 5.6, rise: 1.6 }, 0.7, 0.3, { teeth: 0.2, sill: 0 }); k.block(PALE, f, u - 3.3, u + 3.3, 6.6, 7.2, 0, 0.7); k.pane("paint #3d5590", f, u - 3, u + 3, 7.2, 9, 0.35); k.slab(PALE, f, [[u - 3.3, 9], [u + 3.3, 9], [u, 10.6]], 0, 0.5); k.hoop(GOLD, f, [u, 8.7], [[0.75, 0.55], [0.05, 0.55]], 20); for (const q of [-1, 1]) { k.block(PALE, f, u + q * 3.15 - 0.2, u + q * 3.15 + 0.2, 7.2, 9.1, 0, 0.55); k.block(GOLD, f, u + q * 1.8 - 0.6, u + q * 1.8 + 0.6, 7.25, 8, 0.36, 0.55); } }
      // Arches on brackets carry the gallery, with painted coats of arms between them.
      const m = near(f.long / 2.15), w = f.long / m; k.pane("paint #d8cfb8", f, -L, L, 27, 31.6, 0.03);
      for (let j = 0; j <= m; j++) { const u = -L + j * w; k.slab(STONE, side([f.at(u, 0, 0)[0], -f.at(u, 0, 0)[2]], [f.at(u, 0, 1.35)[0], -f.at(u, 0, 1.35)[2]]), [[-0.675, 27], [-0.4, 27], [0.675, 30.2], [0.675, 31.7], [-0.675, 31.7]], -0.28, 0.28); if (j < m) { const c = u + w / 2; k.pane(COAT[j % 6], f, c - 0.55, c + 0.55, 27.7, 29.3, 0.06); k.pane(COAT[(j + 1) % 6], f, c - 0.18, c + 0.18, 27.9, 29.1, 0.08); const g = { u: c, w: w - 0.56, y0: 30, y1: 31.4, rise: (w - 0.56) / 2 }; k.wall(STONE, f, c - w / 2, c + w / 2, 30.2, 32.2, 1.35, [{ u0: g.u - g.w / 2, u1: g.u + g.w / 2, y0: 30.2, y1: 31.4, deep: 0.5, arch: true, rise: g.w / 2, open: true }]); } }
    }
    for (const [i, f] of sides(TOP).entries()) {
      const L = f.long / 2; k.pane(STONE, f, -L, L, i === 1 ? 27 : 32, 39.6, 0); stone(f, 32.2, 39.6); k.block(TRIM, f, -L, L, 32.6, 32.85, 0, 0.16); k.block(TRIM, f, -L, L, 38.2, 38.45, 0, 0.18);
      const n = near(f.long / 3.4); for (let j = 0; j < n; j++) hatch(f, -L + (f.long * (j + 0.5)) / n, 33.9, 1.35, 1.7);
      merlons(f, 39.5, 1.85, 1.75, 3.35, 0.7);
    }
    const up = (p, h) => k.xyz(p, h), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), IN = grow(TOP, -0.7);
    s.skin(STONE, [lift(IN, 39.6), lift(IN, 38.6)].reverse().map((r) => [...r].reverse()), { cap: false });
    // The hall in the north under a hipped roof, the walk around the rest, and the courtyard.
    const cut1 = mix(IN[3], IN[0], 0.44), cut2 = mix(IN[2], IN[1], 0.4), N = grow([cut1, cut2, IN[2], IN[3]], -0.5), r1 = [-5, 14.6], r2 = [2.6, 13.3];
    s.quad(TILE, up(N[0], 40.4), up(N[1], 40.4), up(r2, 42.5), up(r1, 42.5)); s.tri(TILE, up(N[1], 40.4), up(N[2], 40.4), up(r2, 42.5)); s.quad(TILE, up(N[2], 40.4), up(N[3], 40.4), up(r1, 42.5), up(r2, 42.5)); s.tri(TILE, up(N[3], 40.4), up(N[0], 40.4), up(r1, 42.5)); s.skin(STONE, [lift(N, 38.6), lift(N, 40.4)], { cap: false });
    // The roofs around the courtyard lie lower, so the walk stands above them. 
    const ring = [IN[0], IN[1], mix(IN[1], IN[2], 0.6), mix(IN[0], IN[3], 0.56)], S = grow(ring, -2.6), well = [[-10.3, -11.5], [-2, -13.7], [-0.4, -1], [-9.2, 0.4]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(TRIM, up(ring[i], 39.5), up(ring[j], 39.5), up(S[j], 39.5), up(S[i], 39.5)); s.quad(STONE, up(S[j], 33.4), up(S[i], 33.4), up(S[i], 39.5), up(S[j], 39.5)); s.quad(TILE, up(S[i], 33.4), up(S[j], 33.4), up(well[j], 32.2), up(well[i], 32.2)); s.quad("plaster #d6c39b", up(well[j], 0.2), up(well[i], 0.2), up(well[i], 32.2), up(well[j], 32.2)); } k.lid("stone #8d8068", well, 0.3);

    // The tower, whose front continues the gallery's.
    const T = [-16, -0.3], ax = [0.146, 0.989], ay = [-0.989, 0.146], plan = (a, b) => [[a, b], [-a, b], [-a, -b], [a, -b]].map(([p, q]) => [T[0] + ax[0] * p + ay[0] * q, T[1] + ax[1] * p + ay[1] * q]);
    const SHAFT = plan(4, 3.45), G = plan(5.15, 4.6), B = plan(3.75, 3.3);
    for (const [i, f] of sides(SHAFT).entries()) {
      const L = f.long / 2; k.pane(STONE, f, -L, L, 38, 58.6, 0); stone(f, 38.6, 58.4); for (const y of i === 0 ? [55] : [44, 50.5, 55]) hatch(f, 0, y, 0.75, 1.3);
      if (i === 0) { const y = 42.6; k.hoop("paint #ece7da", f, [0, y], [[2.4, 0.03], [2.4, 0.2], [0.02, 0.2]], 36); k.hoop("paint #6b5a45", f, [0, y], [[2.45, 0.03], [2.45, 0.26], [2.28, 0.26]], 36); k.hoop("paint #35383b", f, [0, y], [[1.5, 0.22], [1.44, 0.22]], 36); for (let j = 0; j < 12; j++) { const a = (j / 6) * PI, p = (q) => f.at(q * cos(a), y + q * sin(a), 0.23); s.bar("paint #35383b", p(1.62), p(2.12), 0.13, 0.03); } s.bar("paint #26282a", f.at(-0.5, y + 0.55, 0.27), f.at(1, y - 1.15, 0.27), 0.16, 0.04); }
      const n = near(f.long / 1.35), w = f.long / n; for (let j = 0; j <= n; j++) { const u = -L + j * w, p = (d) => { const q = f.at(u, 0, d); return [q[0], -q[2]]; }; k.slab(STONE, side(p(0), p(1.15)), [[-0.575, 58.4], [-0.4, 58.4], [0.575, 62.6], [0.575, 64.2], [-0.575, 64.2]], -0.2, 0.2); } k.pane("stone #c4aa80", f, -L, L, 58.4, 64.2, 0.03); k.block(TRIM, f, -L, L, 58.2, 58.5, 0, 0.15);
      k.wall(STONE, f, -L, L, 62.6, 64.4, 1.15, Array.from({ length: n }, (_, j) => ({ u0: -L + j * w + 0.2, u1: -L + (j + 1) * w - 0.2, y0: 62.6, y1: 63.9, deep: 0.5, arch: true, rise: (w - 0.4) * 0.8, open: true })));
    }
    for (const f of sides(G)) { const L = f.long / 2; k.pane(STONE, f, -L, L, 64.2, 70.7, 0); stone(f, 64.3, 70.7); for (const y of [64.4, 69.2]) k.block(TRIM, f, -L, L, y, y + 0.22, 0, 0.16); for (const u of [-2.9, 0, 2.9].map((v) => (v * f.long) / 10.3)) { k.pane(SLIT, f, u - 0.55, u + 0.55, 65.7, 67.6, 0.05); k.block(PALE, f, u - 0.07, u + 0.07, 65.7, 67.6, 0.05, 0.12); } merlons(f, 70.7, 1.7, 1.35, 2.2, 0.5, true); }
    k.lid(DEEP, G, 69.9);
    // Four thick columns carry the open bell chamber.
    for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const c = plan(2.95, 2.5)[[[1, 1], [-1, 1], [-1, -1], [1, -1]].findIndex(([p, q]) => p === a && q === b)]; k.turned(STONE, ...c, [[0.85, 69.9], [0.85, 74.6], [1.15, 75], [1.0, 75.4], [1.25, 76.4], [1.25, 76.7]], 14); }
    for (const f of sides(B)) { const L = f.long / 2, r = L - 1.55; k.wall(STONE, f, -L, L, 76.6, 82, 0, [{ u0: -r, u1: r, y0: 76.6, y1: 76.6 + r + 0.1, deep: 1.4, arch: true, rise: r, open: true }]); stone(f, 79.2, 82, 0.03); k.row(DEEP, f, -L, L, 0.95, 0.5, 80.1, 81, 0.04, 0.06); k.row(TRIM, f, -L, L, 0.95, 0.36, 80, 81.2, 0, 0.3); k.block(TRIM, f, -L - 0.2, L + 0.2, 81.2, 81.5, 0, 0.42); }
    const crown = grow(B, 0.36); for (const f of sides(crown)) { const L = f.long / 2; k.pane(STONE, f, -L, L, 81.4, 83.1, 0); merlons(f, 83.1, 1.8, 1.25, 2.05, 0.45, true); } k.lid(STONE, B, 78.9, true); k.lid(DEEP, crown, 82.4);
    k.turned("metal #6f7a5e", ...T, [[0.5, 72.5], [0.75, 71.9], [0.62, 72.9], [0.2, 73.4]], 12);
    k.lathe("copper #7b9682", T, 8, [[1.7, 82.4], [1.55, 83.4], [0.28, 89.6]]); ballOf(k, GOLD, T, 90, 0.5); s.bar("metal #6d6a5c", up(T, 90.4), up(T, 94), 0.09); s.bar(GOLD, up([T[0] - 0.5, T[1] + 0.3], 91.6), up([T[0] + 0.5, T[1] - 0.3], 92.3), 0.3, 0.5); k.turned(GOLD, ...T, [[0.05, 93.3], [0.32, 93.7], [0.05, 94.2]], 6);

    // The later wings behind, with their courts. Every wing is [two corners on the street, two on the court, eaves, ridge, eaves]. The street behind the palace lies up to 4 m lower, so their walls start 5 m down.
    const REAR = "ashlar #b79e78", q = ([x, y]) => [x / 6 - 30, 48 - y / 6];
    const wing = (a, b, c, d, h1, top, h2) => {
      const [A, D, C, E] = [a, b, c, d].map(q), m1 = mix(A, E, 0.5), m2 = mix(D, C, 0.5), f1 = side(A, D), f2 = side(C, E), over = (p, v, t) => [p[0] + (p[0] - v[0]) * t, p[1] + (p[1] - v[1]) * t];
      s.quad(TILE, up(over(A, m1, 0.07), h1 - 0.15), up(over(D, m2, 0.07), h1 - 0.15), up(m2, top), up(m1, top)); s.quad(TILE, up(over(C, m2, 0.07), h2 - 0.15), up(over(E, m1, 0.07), h2 - 0.15), up(m1, top), up(m2, top));
      for (const [f, h] of [[f1, h1], [f2, h2]]) { const L = f.long / 2; k.pane(REAR, f, -L, L, -5, h, 0); k.block(DEEP, f, -L, L, h - 0.5, h - 0.15, 0, 0.55); const n = near(f.long / 5); for (let i = 0; i < n; i++) { const u = -L + (f.long * (i + 0.5)) / n; for (const y of [3, 9.6, 16.4, 22.6].filter((v) => v + 4 < h)) { k.block(TRIM, f, u - 1, u + 1, y - 0.3, y + 3.2, 0, 0.12); k.pane(GLASS, f, u - 0.7, u + 0.7, y, y + 2.8, 0.14); } } }
      for (const [p, r, m, hp, hr] of [[D, C, m2, h1, h2], [E, A, m1, h2, h1]]) { s.quad(REAR, up(p, -5), up(r, -5), up(r, hr), up(p, hp)); s.tri(REAR, up(p, hp), up(r, hr), up(m, top)); }
    };
    wing([340, 163], [300, 492], [418, 532], [480, 160], 30.4, 34.2, 30.6);
    wing([800, 187], [480, 160], [480, 292], [615, 315], 27.4, 30.8, 28.6); wing([560, 635], [800, 187], [615, 315], [560, 462], 27.4, 29.8, 28); wing([418, 532], [560, 635], [560, 462], [446, 392], 27.8, 34, 32.6);
    wing([338, 165], [258, 162], [246, 276], [328, 285], 33.8, 35.6, 33.8); wing([208, 455], [300, 490], [312, 420], [222, 405], 35.2, 36.4, 35.4);
    const court = [[244, 276], [218, 405], [312, 420], [330, 285]].map(q); k.lid("stone #9a8a72", court, 15.6); const mid = [[285, 300], [275, 412], [312, 420], [330, 285]].map(q); s.skin(REAR, [lift(mid, 15), lift(mid, 27.6)], { cap: false }); k.lid(TILE, mid, 27.6);
    await save(k, "palazzo-vecchio", "Palazzo Vecchio", "r1461712", [681590, 4848724], 0, "Its outline, battlements, tower, roofs and later wings are measured in the city's laser scan of 2023, up to the top of the spire. Windows, brackets, the clock and the painted coats of arms are placed from openly licensed photos and simplified. The windows of the later wings are estimated.");
  },

  // x runs south along the bridge from the middle of its middle arch, y east. Heights are meters above the sea: the road is 50.2 there, and the river 41.7.
  async ponte() {
    const k = gothic(), { s } = k, STONE = "ashlar #b09a78", RING = "stone #c4b08c", CREAM = "plaster #e3cd9f", EDGE = "stone #9b9184", WOOD = "wood #5b3b28", SHOP = "wood #4a3324", FOOT = 40.4;
    const road = (x) => 50.25 - 1.95 * (min(abs(x + 1), 52) / 52) ** 1.7, HALF = 14.3, PIER = 6.3, SIDE = 13.5, W = -9.9, E = 8.9, ENDS = [-47.7, 47.7], ARCH = [[0, HALF, 48.5], [-HALF - PIER - SIDE, SIDE, 47.7], [HALF + PIER + SIDE, SIDE, 47.7]], SPRING = 43.9;
    // Three flat arches on two piers with pointed cutwaters.
    const bow = ([c, r, top], x) => { const rise = top - SPRING, R = (r * r + rise * rise) / (2 * rise); return top - R + sqrt(max(0, R * R - (x - c) ** 2)); }, span = (x) => ARCH.find(([c, r]) => abs(x - c) < r - 1e-6);
    const xs = [ENDS[0], ...ARCH.flatMap(([c, r]) => Array.from({ length: 21 }, (_, i) => c - r + (i / 20) * r * 2)), ENDS[1]].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1e-4);
    for (const [y, g] of [[W, -1], [E, 1]]) for (let i = 0; i + 1 < xs.length; i++) {
      const [a, b] = [xs[i], xs[i + 1]], arch = span((a + b) / 2), z = (x) => (arch ? bow(arch, x) : FOOT), q = (m, d, ...p) => { const v = p.map(([x, h]) => [x, h, -(y + g * d)]); s.quad(m, ...(g < 0 ? v : v.reverse())); };
      q(STONE, 0, [a, z(a)], [b, z(b)], [b, road(b) + 0.95], [a, road(a) + 0.95]); q(EDGE, 0.14, [a, road(a) - 0.15], [b, road(b) - 0.15], [b, road(b) + 0.12], [a, road(a) + 0.12]);
      if (arch) { q(RING, 0.12, [a, z(a)], [b, z(b)], [b, z(b) + 0.95], [a, z(a) + 0.95]); if (g < 0) { const v = [[a, z(a), -W], [a, z(a), -E], [b, z(b), -E], [b, z(b), -W]]; s.quad(STONE, ...v); } }
    }
    for (const c of [-HALF - PIER / 2, HALF + PIER / 2]) {
      const h = PIER / 2, plan = [[c - h, W], [c, W - 4.2], [c + h, W], [c + h, E], [c, E + 4.2], [c - h, E]]; s.skin(STONE, [[0.5, FOOT - 1], [0.5, 41.9], [0, 42.3], [0, 47]].map(([e, y]) => lift(grow(plan, e), y))); for (const [y, g] of [[W, -1], [E, 1]]) { const tip = k.xyz([c, y + g * 0.2], 49), pts = [[c - h, y], [c, y + g * 4.2], [c + h, y]].map((p) => k.xyz(p, 47)); if (g < 0) { s.tri(RING, pts[0], pts[1], tip); s.tri(RING, pts[1], pts[2], tip); } else { s.tri(RING, pts[1], pts[0], tip); s.tri(RING, pts[2], pts[1], tip); } }
    }
    for (const x of ENDS) { const a = side([x, x < 0 ? E : W], [x, x < 0 ? W : E]); k.pane(STONE, a, -a.long / 2, a.long / 2, FOOT, road(x), 0); }
    // The street with its pavements. The map lays its own road over the middle.
    for (let x = ENDS[0]; x < ENDS[1] - 0.1; x += 5.3) { const n = min(ENDS[1], x + 5.3), z = (v) => road(v); for (const [a, b, u] of [[W, -3.6, 0.1], [-3.6, 1.6, -0.12], [1.6, E, 0.1]]) s.quad(EDGE, [x, z(x) + u, -a], [n, z(n) + u, -a], [n, z(n) + u, -b], [x, z(x) + u, -b]); }
    for (const g of [-1, 1]) { const y = g < 0 ? W : E, a = g < 0 ? [[-8, y], [8, y]] : [[8, y], [-8, y]], f = side(...a), i = side(a[1], a[0]); k.pane(STONE, i, -8, 8, 50, 51.2, 0.45); k.block(RING, f, -8, 8, 51.15, 51.35, -0.5, 0.06); }
    // The corridor that Vasari built over the eastern shops, on arches where the bridge is open.
    const C0 = 3.9, C1 = 9.1, windows = (f, u0, u1, step, y, round) => { const n = max(1, near((u1 - u0) / step)); for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / n; if (round) { k.hoop(EDGE, f, [u, y + 0.5], [[0.72, 0.04], [0.45, 0.04]], 16); k.hoop(GLASS, f, [u, y + 0.5], [[0.46, 0.05], [0.01, 0.05]], 16); } else { k.pane(EDGE, f, u - 0.72, u + 0.72, y - 0.22, y + 1.22, 0.04); k.pane(GLASS, f, u - 0.46, u + 0.46, y, y + 1, 0.06); for (const q of [-0.15, 0.15]) k.pane("metal #5b4436", f, u + q - 0.02, u + q + 0.02, y, y + 1, 0.1); } } };
    const roofed = (x0, x1, y0, y1, eave, top, over = 0.5) => { const m = (y0 + y1) / 2; s.quad(TILE, [x0, eave, -(y0 - over)], [x1, eave, -(y0 - over)], [x1, top, -m], [x0, top, -m]); s.quad(TILE, [x1, eave, -(y1 + over)], [x0, eave, -(y1 + over)], [x0, top, -m], [x1, top, -m]); s.quad(WOOD, [x0, eave - 0.12, -(y0 - over)], [x0, eave - 0.12, -(y1 + over)], [x1, eave - 0.12, -(y1 + over)], [x1, eave - 0.12, -(y0 - over)]); for (const [y, d] of [[y0 - over, 1], [y1 + over, -1]]) { const v = [[x0, eave - 0.12, -y], [x1, eave - 0.12, -y], [x1, eave, -y], [x0, eave, -y]]; s.quad(WOOD, ...(d > 0 ? v : v.reverse())); } };
    for (const [x0, x1] of [[-52, -8], [8, 47.7]]) { const e = side([x1, C1], [x0, C1]), w = side([x0, C0], [x1, C0]), L = (x1 - x0) / 2; k.pane(CREAM, e, -L, L, 49, 61.2, 0); k.pane(CREAM, w, -L, L, 48.5, 61.2, 0); windows(e, -L, L, 5.2, 59); windows(w, -L, L, 5.2, 58.4, true); }
    { const e = side([8, C1], [-8, C1]), w = side([-8, C0], [8, C0]), holes = [-5.3, 0, 5.3].map((c) => ({ u0: c - 2.25, u1: c + 2.25, y0: 50, y1: 56.2, deep: C1 - C0, arch: true, rise: 2.25, open: true })); k.wall(CREAM, e, -8, 8, 50, 61.2, 0, holes); k.wall(CREAM, w, -8, 8, 50, 61.2, 0, holes.map((h) => ({ ...h, deep: 0.02 }))); windows(e, -8, 8, 5.3, 59); windows(w, -8, 8, 5.3, 59); for (const u of [-2.65, 2.65]) for (const f of [e, w]) { k.block(RING, f, u - 0.42, u + 0.42, 50, 53.6, 0, 0.06); k.block(RING, f, u - 0.52, u + 0.52, 53.6, 53.95, 0, 0.12); } }
    roofed(-52, 47.7, C0, C1, 61.3, 62.4);
    // North of the bridge the corridor turns along the river towards the Uffizi, on an arcade.
    { const x0 = -54.6, x1 = -49, y1 = 108, n = 17, f = side([x1, C1], [x1, y1]), g = side([x0, y1], [x0, C1]), L = (y1 - C1) / 2, w = (L * 2) / n, holes = Array.from({ length: n }, (_, i) => ({ u0: -L + i * w + 0.65, u1: -L + (i + 1) * w - 0.65, y0: 47.6, y1: 55.6, deep: 0.7, arch: true, rise: w / 2 - 0.65, open: true })); for (const q of [f, g]) { k.wall(CREAM, q, -L, L, 47.6, 61.2, 0, holes); windows(q, -L, L, w * 2, 58.6); k.block(EDGE, q, -L, L, 57, 57.2, 0, 0.1); } s.quad(CREAM, [x0, 56, -C1], [x0, 56, -y1], [x1, 56, -y1], [x1, 56, -C1]); const e = side([x1, y1], [x0, y1]); k.pane(CREAM, e, -2.8, 2.8, 47.6, 61.2, 0); const t = side([x0, C1], [x0, C0]); k.pane(CREAM, t, -2.6, 2.6, 47.6, 61.2, 0); const m = (x0 + x1) / 2; s.quad(TILE, [x1 + 0.5, 61.3, -C0], [x1 + 0.5, 61.3, -y1], [m, 62.4, -y1], [m, 62.4, -C0]); s.quad(TILE, [x0 - 0.5, 61.3, -y1], [x0 - 0.5, 61.3, -C0], [m, 62.4, -C0], [m, 62.4, -y1]); const o = side([x0, C0], [x1 + 0.1, C0]); k.pane(CREAM, o, -2.8, 2.8, 52.6, 61.2, 0); s.tri(CREAM, [x0, 61.2, -C0], [x1, 61.2, -C0], [m, 62.4, -C0]); }

    // Shops along both sides, each with its own colour, roof and rooms on struts over the river.
    const COLORS = ["plaster #e0b65a", "plaster #d98f4f", "plaster #ead9ae", "plaster #dca27c", "plaster #e8c878", "plaster #d8c7a4", "plaster #cf9a58"], BLINDS = ["paint #5b3a30", "paint #4c5a4a", "paint #6b4a36", "paint #d9d2c2"];
    let seed = 11; const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(roll() * l.length)];
    const block = (x0, x1, y0, y1, z0, eave, top, color, face) => { for (const f of sides(box(x0, x1, y0, y1))) k.pane(color, f, -f.long / 2, f.long / 2, z0, eave, 0); k.lid(WOOD, box(x0, x1, y0, y1), z0, true); const [a, b, p, q] = face < 0 ? [y0 - 0.4, y1, eave - 0.1, top] : [y0, y1 + 0.4, top, eave - 0.1]; s.quad(TILE, [x0 - 0.15, p, -a], [x1 + 0.15, p, -a], [x1 + 0.15, q, -b], [x0 - 0.15, q, -b]); for (const x of [x0, x1]) { const v = [[x, eave, -y0], [x, eave, -y1], [x, face < 0 ? top : eave, -y1], [x, face < 0 ? eave : top, -y0]]; s.quad(color, ...v); s.quad(color, ...v.reverse()); } };
    const rooms = (f, color, y0, y1) => { const n = max(1, near(f.long / 2.6)), t = max(1, Math.floor((y1 - y0) / 2.6)), blind = pick(BLINDS); for (let j = 0; j < t; j++) for (let i = 0; i < n; i++) { const u = -f.long / 2 + (f.long * (i + 0.5)) / n, y = y0 + 0.8 + (j * (y1 - y0)) / t; if (roll() < 0.12) continue; k.block(EDGE, f, u - 0.52, u + 0.52, y - 0.12, y, 0, 0.12); if (roll() < 0.4) k.pane(blind, f, u - 0.45, u + 0.45, y, y + 1.2, 0.05); else { k.pane(GLASS, f, u - 0.4, u + 0.4, y, y + 1.2, 0.04); for (const e of [-1, 1]) k.block(blind, f, u + e * 0.66 - 0.23, u + e * 0.66 + 0.23, y, y + 1.2, 0, 0.09); } } };
    for (const [from, to] of [[-45.6, -8.2], [8.2, 47.2]]) for (const g of [-1, 1]) {
      let x = from;
      while (x < to - 1.5) {
        let w = 3.4 + roll() * 3; if (to - x - w < 2.6) w = to - x; const n = x + w, m = (x + n) / 2, color = pick(COLORS), z = road(m), rear = g < 0 ? W : C1, out = 1.3 + roll() * 1.7, eave = g < 0 ? 56.2 + roll() * 1.8 : 54.6 + roll() * 2.4, floor = z - 0.2 - roll() * 0.7, pier = [-HALF - PIER / 2, HALF + PIER / 2].some((c) => abs(m - c) < 4);
        // West: the shop itself, up to the street. East: rooms behind the corridor.
        if (g < 0) { block(x, n, W, -5.9, z - 0.4, eave, eave + 0.9, color, -1); block(x + 0.05, n - 0.05, W - out, W, floor, eave - 1 - roll(), eave - 0.4, pick(COLORS), -1); rooms(side([x + 0.05, W - out], [n - 0.05, W - out]), color, floor, eave - 1.6); rooms(side([n, -5.9], [x, -5.9]), color, z + 3.6, eave); }
        else { block(x + 0.05, n - 0.05, C1, C1 + out + (pier ? 1.4 : 0), floor, eave, eave + 0.7, color, 1); rooms(side([n - 0.05, C1 + out + (pier ? 1.4 : 0)], [x + 0.05, C1 + out + (pier ? 1.4 : 0)]), color, floor, eave); }
        const far = rear + g * (out + (g > 0 && pier ? 1.4 : 0)); for (const e of [x + 0.5, n - 0.5]) s.bar(WOOD, [e, floor - 2.1, -(rear + (g < 0 ? 0 : -0.2))], [e, floor - 0.02, -(far - g * 0.25)], 0.2);
        // The shop front: dark wooden shutters, a lit window, an awning, and one long lean-to roof.
        const line = g < 0 ? -5.6 : C0 - 0.05, f = g < 0 ? side([n, line], [x, line]) : side([x, line], [n, line]), L = f.long / 2; k.block(EDGE, f, -L, L, z, z + 0.75, 0, 0.12); k.pane(SHOP, f, -L, L, z + 0.75, z + 3.4, 0.06); k.pane("glass #57483a", f, -L + 0.5, L - 0.5, z + 1, z + 2.5, 0.1); k.pane("lamp #ffd9a0", f, -L + 0.6, L - 0.6, z + 2.52, z + 2.66, 0.12); for (const e of [-1, 1]) k.block(SHOP, f, e * (L - 0.2) - 0.2, e * (L - 0.2) + 0.2, z, z + 3.3, 0, 0.2);
        if (roll() < 0.6) s.quad("paint #e4dcc8", f.at(-L + 0.5, z + 2.55, 1.5), f.at(L - 0.5, z + 2.55, 1.5), f.at(L - 0.5, z + 3.3, 0.3), f.at(-L + 0.5, z + 3.3, 0.3));
        const [p, q, r, t] = [f.at(-L, z + 3.25, 1.75), f.at(L, z + 3.25, 1.75), f.at(L, z + 4.1, -0.3), f.at(-L, z + 4.1, -0.3)]; s.quad(TILE, p, q, r, t); s.quad(WOOD, ...[t, r, q, p].map(([a, b, c]) => [a, b - 0.08, c]));
        if (g < 0) k.lid(WOOD, box(x, n, -5.95, -5.5), z + 3.9); x = n;
      }
    }
    // The fountain with Cellini's bust, by the western wall of the open middle.
    k.lathe(RING, [0, W + 1.7], 8, [[0.9, 50.2], [0.9, 50.7], [0.55, 50.8], [0.5, 52.1], [0.7, 52.3]]); k.turned("metal #4d5246", 0, W + 1.7, [[0.34, 52.3], [0.42, 52.9], [0.16, 53.2], [0.22, 53.5], [0.03, 53.75]], 10);
    const base = road(0) - 0.2; k.lower(base);
    const ORIGIN = [681350.7, 4848574.43], TURN = -115.38, spotAt = ([x, y]) => { const a = (TURN * PI) / 180, [lon, lat] = fromGrid(ORIGIN[0] + x * cos(a) - y * sin(a), ORIGIN[1] + x * sin(a) + y * cos(a)); return [lat, lon].map((v) => near(v * 1e6) / 1e6); }, zero = JSON.parse(fs.readFileSync(`${PLACE}/scene.json`, "utf8")).hills.low;
    const up = (z) => near((z - zero) * 100) / 100;
    await save(k, "ponte-vecchio", "Ponte Vecchio", "r2302812", ORIGIN, TURN, "Its street, corridor, shop roofs and length are measured in the city's laser scan of 2023. The scan can't see under it, so the three arches and the piers are placed from openly licensed photos. The rooms over the river, their colors and the shop fronts are typical ones, not each real shop.", {
      hollow: true,
      replaces: ["w1570365121", "r2302811"], road: { height: up(road(0)), width: 6, across: 9, ends: [spotAt([-48.5, -1]), spotAt([48.5, -1])], along: [-56, -47, -36, -24, -12, 0, 12, 24, 36, 47, 56].map((x) => [...spotAt([x, -1]), up(road(x))]) },
    });
  },
  // x runs along the front from left to right and y back along the nave. Heights are above the square, 48.3 m above the sea.
  async croce() {
    const k = gothic(), { s } = k, BROWN = "ashlar #a58c69", LINE = "#4e5d6b", W = 19.7, N = 10.4;
    const front = await paint(k, 39.4, 40, 30, "#ece7de", (b) => {
      const r = (x0, x1, y0, y1, pitch, o) => b.row(x0, x1, y0, y1, pitch, { frame: LINE, thick: 0.17, inner: "#f1ede5", gap: 0.3, ...o });
      b.band(0, 0.5, LINE); b.band(1, 1.3, LINE);
      for (const [x0, x1] of [[-18.4, -11.8], [11.8, 18.4], [-9.2, 9.2]]) { r(x0, x1, 1.8, 9.6, 1.65); b.rect(x0, x1, 9.9, 10.2, PINK); r(x0, x1, 10.5, 13.8, 1.65); r(x0, x1, 14.1, 17.6, 1.65); }
      b.checks(18.1, 18.9, 0.9, "#f1ede5", PINK); b.band(19, 19.25, LINE);
      for (const e of [-1, 1]) { b.poly([[e * 11.6, 19.7], [e * 18.7, 19.7], [e * 15.2, 23.4]], LINE); b.poly([[e * 12.4, 19.9], [e * 17.9, 19.9], [e * 15.2, 22.8]], "#f1ede5"); b.rect(e * 15.2 - 0.12, e * 15.2 + 0.12, 20.2, 22, PINK); b.rect(e * 15.2 - 0.6, e * 15.2 + 0.6, 21.1, 21.35, PINK); }
      // Around the round window.
      b.rect(-9.2, 9.2, 19.4, 20.4, "#f1ede5"); for (let i = -4; i <= 4; i++) b.ring(i * 2, 19.9, 0.36, PINK, LINE, 0.1);
      for (const e of [-1, 1]) { for (const [y0, y1] of [[20.9, 24.6], [24.9, 28.6]]) r(e < 0 ? -9 : 4.4, e < 0 ? -4.4 : 9, y0, y1, 2.3); }
      b.panel(-4.3, 4.3, 20.9, 29.2, LINE, 0.18); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.ring(i * 3.5, 25 + j * 3.4, 0.45, PINK, LINE, 0.1); b.ring(0, 25, 3.85, LINE); b.ring(0, 25, 3.65, "#f1ede5");
      b.checks(29.6, 30.4, 0.9, "#f1ede5", LINE); b.band(30.6, 30.9, PINK);
      b.poly([[-9.6, 31.4], [9.6, 31.4], [0, 38.6]], "#f1ede5"); b.poly([[-7.4, 31.7], [7.4, 31.7], [0, 37.1]], PINK); b.poly([[-6.7, 31.9], [6.7, 31.9], [0, 36.8]], "#f1ede5");
      b.ring(0, 33.7, 1.75, "#f1ede5", LINE, 0.12); const star = (a) => [0, 1, 2].map((i) => [1.55 * cos(a + (i * PI * 2) / 3), 33.7 + 1.55 * sin(a + (i * PI * 2) / 3)]); b.poly(star(PI / 2), "#3f5aa0"); b.poly(star(-PI / 2), "#3f5aa0"); b.ring(0, 33.7, 0.65, "#e9e2cf");
      for (const e of [-1, 1]) for (const [x, y] of [[4.4, 32.6], [2.9, 32.6]]) b.ring(e * x, y, 0.42, "#f1ede5", PINK, 0.12);
    });
    const post = await paint(k, 1.9, 30, 30, "#ece7de", (b) => { for (const [y0, y1] of [[1.8, 5.6], [5.9, 9.6], [10.5, 13.8], [14.1, 17.6], [20.9, 24.6], [24.9, 28.6]]) { b.panel(-0.6, 0.6, y0, y1, LINE, 0.1); b.panel(-0.34, 0.34, y0 + 0.4, y1 - 0.4, PINK, 0.07); } for (const y of [0, 1, 9.9, 18.2, 19, 29.6]) b.band(y, y + 0.32, LINE); });
    const f = sides(box(-W, W, -1, 1))[0], WALL = "stone #ece7de";
    const outline = [[-W, 0], [W, 0], [W, 19.8], [15.2, 23.8], [N + 0.6, 19.8], [N + 0.6, 31.2], [0, 39.2], [-N - 0.6, 31.2], [-N - 0.6, 19.8], [-15.2, 23.8], [-W, 19.8]];
    k.slab(WALL, f, [[-W, -1], [W, -1], ...outline.slice(2)], -1.6, 0); cut(k, front, f, 0, 0, 0.02, outline);
    // Cornices, and the small arches that climb with the main gable.
    for (const y of [9.7, 17.8]) k.block(WALL, f, -W, W, y, y + 0.25, 0, 0.3); k.block(WALL, f, -W, W, 19.1, 19.5, 0, 0.55); k.block(WALL, f, -N, N, 30.5, 31.3, 0, 0.75); k.row(`stone ${SHADE}`, f, -N, N, 1, 0.4, 29.7, 30.5, 0, 0.5);
    for (const e of [-1, 1]) {
      for (const [[x0, y0], [x1, y1], t, o] of [[[e * (N + 0.8), 30.9], [0, 39.1], 0.75, 0.75], [[e * (W + 0.1), 19.5], [e * 15.2, 23.6], 0.5, 0.5], [[e * (N + 0.7), 19.5], [e * 15.2, 23.6], 0.5, 0.5]]) { const [p, q] = x0 < x1 ? [[x0, y0], [x1, y1]] : [[x1, y1], [x0, y0]]; k.slab(WALL, f, [p, q, [q[0], q[1] + t], [p[0], p[1] + t]], -0.4, o); }
      for (let i = 0; i < 11; i++) { const x = e * (N - 0.9 - i * 0.86), y = 31.2 + (N + 0.6 - abs(x)) * (8 / (N + 0.6)) - 0.75; k.block(`stone ${LINE}`, f, x - 0.26, x + 0.26, y - 0.55, y, 0, 0.1); }
      // Buttresses with pinnacles.
      for (const [x, top, tip] of [[e * (W - 0.75), 20, 25.8], [e * N, 31.6, 37.6]]) {
        k.block(WALL, f, x - 0.95, x + 0.95, -0.5, top, 0, 0.7); const h = min(30, top); hang(k, post, f, x, 0, 0.72, { part: [-0.95, 0.95, 0, h] });
        const c = spot(f, x, 0.1), y = top; k.lathe(WALL, c, 4, [[0.78, y], [0.78, y + 2], [0.95, y + 2.1], [0.6, y + 2.6], [0.08, tip]], PI / 4); for (const g of sides(square(c, 0.56))) k.face("stone #6c7178", g, k.arched(0, 0.55, y + 0.4, y + 1.8, 0.4, 5), 0.02); k.turned(WALL, ...c, [[0.05, tip - 0.3], [0.2, tip], [0.05, tip + 0.4]], 6);
      }
    }
    // Three doors under gables.
    for (const [u, w, h, gable, out] of [[-14.9, 2.9, 6.2, 11.6, 0.9], [14.9, 2.9, 6.2, 11.6, 0.9], [0, 4.1, 7.6, 18.2, 1.2]]) {
      const a = w / 2, R = a + (w > 4 ? 1.1 : 0.7), top = h + R * 1.5; k.slab(WALL, f, [[u - R - 0.5, 0], [u + R + 0.5, 0], [u + R + 0.5, h + 0.4], [u + R + 0.5, h + R], [u, gable], [u - R - 0.5, h + R], [u - R - 0.5, h + 0.4]], 0, out);
      const v = side(spot(f, -1, out), spot(f, 1, out)); k.pane("wood #3b2b20", v, u - a, u + a, 0, h, 0.03); k.block(WALL, v, u - a - 0.3, u + a + 0.3, h, h + 0.5, 0, 0.3); for (const e of [-1, 1]) k.block(ROSA, v, u + e * (a + 0.25) - 0.16, u + e * (a + 0.25) + 0.16, 0, h, 0, 0.14);
      k.face(`stone ${SHADE}`, v, k.arched(u, R * 1.8, h + 0.5, top, R), 0.02); k.frame(WALL, v, { u, w: R * 1.8, y0: h + 0.5, y1: top, rise: R }, 0.32, 0.3, { teeth: 0, sill: 0 }); k.frame(`stone ${LINE}`, v, { u, w: R * 1.8 + 0.7, y0: h + 0.5, y1: top + 0.35, rise: R }, 0.12, 0.1, { teeth: 0, sill: 0 }); figure(k, `stone #b9b0a0`, spot(v, u, 0.05), h + 0.6, R * 0.9);
      for (const e of [-1, 1]) { const [x0, x1] = [u + e * (R + 0.75), u], y0 = h + R - 0.2, p = [x0, y0], q = [x1, gable]; k.slab(WALL, v, e < 0 ? [p, q, [q[0], q[1] + 0.55], [p[0], p[1] + 0.45]] : [q, p, [p[0], p[1] + 0.45], [q[0], q[1] + 0.55]], -0.3, 0.2); const c = spot(f, u + e * (R + 0.55), out - 0.35); k.lathe(WALL, c, 4, [[0.4, 0], [0.4, h + R + 0.4], [0.5, h + R + 0.5], [0.05, h + R + 3]], PI / 4); }
      k.lathe(WALL, spot(f, u, out - 0.3), 4, [[0.3, gable + 0.3], [0.22, gable + 1.2], [0.04, gable + 2]], PI / 4);
    }
    { const o = [0, 25]; k.hoop(WALL, f, o, [[3.6, 0.02], [3.6, 0.5], [3.1, 0.5], [2.75, 0.05]], 36); k.hoop(GLASS, f, o, [[2.8, 0.05], [0.01, 0.05]], 36); for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; s.bar("metal #595f66", f.at(0.7 * cos(a), 25 + 0.7 * sin(a), 0.1), f.at(2.75 * cos(a), 25 + 2.75 * sin(a), 0.1), 0.09); } k.hoop("metal #595f66", f, o, [[0.8, 0.12], [0.66, 0.12]], 18); }
    k.lathe(WALL, spot(f, 0, -0.4), 4, [[0.7, 39.2], [0.7, 40.2], [0.85, 40.3], [0.5, 40.6]], PI / 4); figure(k, WALL, spot(f, 0, -0.4), 40.5, 2);
    for (const [i, y] of [[0, 0], [1, -0.35], [2, -0.7]]) k.block("stone #b7b0a3", f, -W - 0.3, W + 0.3, y - 0.35, y, 0, 1.6 + i * 0.5);

    // The long nave, with a row of roofs across each aisle.
    const END = 106.5, roof = (m, ...p) => { s.quad(m, ...p); }, up = (x, y, h) => k.xyz([x, y], h);
    for (const e of [-1, 1]) {
      const w = e > 0 ? side([N, 1], [N, END]) : side([-N, END], [-N, 1]), L = w.long / 2; k.pane(BROWN, w, -L, L, 20, 33.6, 0); k.block("stone #8c7759", w, -L, L, 33, 33.5, 0, 0.35); for (let i = 0; i < 7; i++) { const u = e * (8.2 + i * 12.85 - 1 - L); k.glazing(w, { u, w: 1.5, y0: 25.4, y1: 31.4, rise: 1.4 }, 0.05, { lights: 2, bar: "stone #b9a684", cross: 0 }); k.frame("stone #b9a684", w, { u, w: 1.5, y0: 25.4, y1: 31.4, rise: 1.4 }, 0.3, 0.14, { teeth: 0, sill: 0.1 }); }
      const v = [up(e * (N + 0.5), 1, 33.5), up(e * (N + 0.5), END, 33.5), up(0, END, 37.9), up(0, 1, 37.9)]; roof(TILE, ...(e > 0 ? v : v.reverse()));
      const o = e > 0 ? side([W, 1], [W, 91.5]) : side([-W, 91.5], [-W, 1]), M = o.long / 2; k.pane(BROWN, o, -M, M, -1.8, 21.4, 0);
      for (let i = 0; i < 7; i++) {
        const c = 7.9 + i * 12.88, a = max(1, c - 6.44), b = min(91.5, c + 6.44), u = e * (c - 1 - M), h = (y) => 24.3 - (abs(y - c) / 6.44) * 3;
        k.slab(BROWN, o, [[u - 6.44, 21.2], [u + 6.44, 21.2], [u, 24.7]].map(([x, y]) => [max(-M, min(M, x)), y]), -0.6, 0); k.glazing(o, { u, w: 1.7, y0: 12, y1: 20, rise: 1.7 }, 0.05, { lights: 2, bar: "stone #b9a684", cross: 0 }); k.frame("stone #b9a684", o, { u, w: 1.7, y0: 12, y1: 20, rise: 1.7 }, 0.32, 0.16, { teeth: 0, sill: 0.1 });
        for (const [p, q] of [[a, c], [c, b]]) { const z = [up(e * N, p, h(p)), up(e * W, p, h(p)), up(e * W, q, h(q)), up(e * N, q, h(q))]; roof(TILE, ...(e > 0 ? z : z.reverse())); }
      }
      // The low walk along each flank.
      const low = e > 0 ? side([W + 6.2, 3.5], [W + 6.2, 79]) : side([-W - 6.2, 79], [-W - 6.2, 3.5]), Q = low.long / 2, n = 16, t = (Q * 2) / n; k.wall("plaster #d9c7a0", low, -Q, Q, -1.8, 9.2, 0, Array.from({ length: n }, (_, i) => ({ u0: -Q + i * t + 0.5, u1: -Q + (i + 1) * t - 0.5, y0: -1.8, y1: 5.8, deep: 0.5, arch: true, rise: 1.8 })));
      const z = [up(e * (W + 6.8), 3.5, 9.1), up(e * (W + 6.8), 79, 9.1), up(e * W, 79, 10.6), up(e * W, 3.5, 10.6)]; roof(TILE, ...(e > 0 ? z : z.reverse())); for (const y of [3.5, 79]) { const c = y < 9 ? side(...(e > 0 ? [[W, y], [W + 6.2, y]] : [[-W - 6.2, y], [-W, y]])) : side(...(e > 0 ? [[W + 6.2, y], [W, y]] : [[-W, y], [-W - 6.2, y]])); k.pane("plaster #d9c7a0", c, -3.1, 3.1, -1.8, 9.3, 0); }
    }
    { const b = side([N, END], [-N, END]); k.pane(BROWN, b, -N, N, 14, 33.5, 0); k.slab(BROWN, b, [[-N, 33.5], [N, 33.5], [0, 37.9]], -0.4, 0); }
    // The transept, and the choir with its tall windows.
    for (const e of [-1, 1]) {
      const x0 = e * N, x1 = e * 29.4, y0 = 92.3, y1 = 106; for (const g of sides(box(min(x0, x1), max(x0, x1), y0, y1))) k.pane(BROWN, g, -g.long / 2, g.long / 2, -1.8, 29.3, 0);
      const m = 99.2, z = [[up(min(x0, x1), y0 - 0.5, 29.1), up(max(x0, x1), y0 - 0.5, 29.1), up(max(x0, x1), m, 31), up(min(x0, x1), m, 31)], [up(max(x0, x1), y1 + 0.5, 29.1), up(min(x0, x1), y1 + 0.5, 29.1), up(min(x0, x1), m, 31), up(max(x0, x1), m, 31)]]; for (const q of z) roof(TILE, ...q);
      const end = e > 0 ? side([x1, y0], [x1, y1]) : side([x1, y1], [x1, y0]); k.slab(BROWN, end, [[-end.long / 2, 29.2], [end.long / 2, 29.2], [0, 31]], -0.3, 0); k.glazing(end, { u: 0, w: 2.4, y0: 17, y1: 26.4, rise: 2.4 }, 0.05, { lights: 2, bar: "stone #b9a684", cross: 0 }); k.frame("stone #b9a684", end, { u: 0, w: 2.4, y0: 17, y1: 26.4, rise: 2.4 }, 0.35, 0.18, { teeth: 0, sill: 0.1 });
    }
    { const plan = [[-4.6, 106], [4.6, 106], [4.6, 113], [2.4, 117.4], [-2.4, 117.4], [-4.6, 113]]; for (const g of sides(plan).slice(1)) { const L = g.long / 2; k.pane(BROWN, g, -L, L, -1.8, 28.2, 0); if (g.long < 6) { k.glazing(g, { u: 0, w: 1.9, y0: 8, y1: 25.6, rise: 1.9 }, 0.05, { lights: 2, bar: "stone #b9a684", cross: 0 }); k.frame("stone #b9a684", g, { u: 0, w: 1.9, y0: 8, y1: 25.6, rise: 1.9 }, 0.3, 0.16, { teeth: 0, sill: 0 }); } } const o = grow(plan, 0.4), tip = k.xyz([0, 112.6], 29.9), back = k.xyz([0, 106], 29.9); for (let i = 1; i < 5; i++) s.tri(TILE, k.xyz(o[i], 28.1), k.xyz(o[i + 1], 28.1), tip); s.tri(TILE, k.xyz(o[1], 28.1), tip, back); s.tri(TILE, tip, k.xyz(o[0], 28.1), back); }
    await save(k, "santa-croce", "Basilica of Santa Croce", "w777563049", [682076.9, 4848663.8], -118.02, "Its nave, aisle roofs, transept, choir and front are measured in the city's laser scan of 2023. Doors, windows, gables and pinnacles are placed from an openly licensed photo and simplified, and the white marble with its dark and pink lines is painted in code. Windows along the flanks are estimated.");
  },

  // x runs along the front from left to right and y back along the nave. Heights are above the terrace, 135.1 m above the sea.
  async miniato() {
    const k = gothic(), { s } = k, BROWN = "ashlar #a08765", INK = "#3f5650", IVORY = "#ece7da", WALL = `stone ${IVORY}`, W = 13.2, N = 6.6;
    const front = await paint(k, 26.4, 20.8, 44, IVORY, (b) => {
      const g = (x0, x1, y0, y1) => b.rect(x0, x1, y0, y1, INK), P = 5.1; b.band(0, 0.35, INK);
      for (let i = -2; i <= 2; i++) { const x = i * P; b.arch(x, 2.32, 5.4, 8.25, INK, false); b.arch(x, 2.12, 5.4, 8.05, IVORY, false); b.arch(x, 1.8, 5.75, 7.7, INK, false); b.arch(x, 1.68, 5.85, 7.58, IVORY, false); for (const e of [-0.95, 0, 0.95]) b.panel(x + e - 0.36, x + e + 0.36, 5.95, 6.9, INK, 0.08); g(x - 2.2, x + 2.2, 5.2, 5.45); if (i % 2) { b.panel(x - 2, x + 2, 0.7, 4.9, INK, 0.14); for (const e of [-1, 1]) { b.panel(x + e * 0.85 - 0.62, x + e * 0.85 + 0.62, 1, 4.6, INK, 0.1); b.panel(x + e * 0.85 - 0.34, x + e * 0.85 + 0.34, 1.35, 4.25, INK, 0.07); } } }
      for (const y of [8.35, 9.1, 9.6]) b.band(y, y + 0.16, INK); b.checks(8.6, 9, 0.6, IVORY, INK);
      // Lozenges on the aisles, then the middle with its gold picture and round wheels.
      for (const e of [-1, 1]) { const x0 = min(e * 7, e * 12.8), x1 = max(e * 7, e * 12.8), h = (x) => 12.9 - (abs(x) - 6.6) * 0.42; const v = [[e * 6.95, 9.95], [e * 12.4, 9.95], [e * 12.4, h(12.4) - 0.35], [e * 6.95, h(6.95) - 0.35]]; b.poly(v, INK); for (let x = x0 + 0.42; x < x1 - 0.3; x += 0.78) for (let y = 10.4, j = 0; y < 13; y += 0.39, j++) { const c = x + (j % 2) * 0.39; if (c > x0 + 0.3 && c < x1 - 0.5 && y + 0.35 < h(c) - 0.4) b.lozenge(c, y, 0.31, 0.31, IVORY); }
        b.panel(min(e * 1.95, e * 5.9), max(e * 1.95, e * 5.9), 9.95, 15.1, INK, 0.14); b.ring(e * 3.9, 13.55, 1.15, IVORY, INK, 0.16); b.ring(e * 3.9, 13.55, 0.72, IVORY, INK, 0.12); for (let i = 0; i < 8; i++) b.ring(e * 3.9 + 0.93 * cos((i * PI) / 4), 13.55 + 0.93 * sin((i * PI) / 4), 0.09, INK); b.ring(e * 3.9, 13.55, 0.24, INK); for (const q of [-0.8, 0.8]) { b.panel(e * 3.9 + q - 0.62, e * 3.9 + q + 0.62, 10.3, 12, INK, 0.12); } }
      b.panel(-1.75, 1.75, 9.9, 12.4, INK, 0.1); b.checks(12.45, 12.75, 0.4, IVORY, INK, -1.75, 1.75); b.rect(-1.75, 1.75, 12.85, 15.2, "#c99f3f"); b.ring(0, 14.5, 0.2, "#e8d6a4"); b.poly([[-0.5, 13], [0.5, 13], [0.32, 14.3], [-0.32, 14.3]], "#4c5a86"); for (const e of [-1, 1]) { b.poly([[e * 0.85, 13], [e * 1.35, 13], [e * 1.25, 14.4], [e * 0.95, 14.4]], e < 0 ? "#6e4b73" : "#8a4a3b"); b.ring(e * 1.1, 14.55, 0.15, "#e8d6a4"); }
      for (const y of [15.35, 15.8]) b.rect(-N, N, y, y + 0.16, INK); for (let i = 0; i < 11; i++) { const x = (i - 5) * 1.14; b.arch(x, 0.44, 16.05, 17.45, INK, false); b.arch(x, 0.27, 16.05, 17.28, i % 2 ? IVORY : "#c9b68e", false); } b.rect(-N, N, 17.6, 17.75, INK);
      b.poly([[-5.9, 17.9], [5.9, 17.9], [0, 20.2]], INK); for (let i = -7; i <= 7; i++) for (let y = 18.15, j = 0; y < 20; y += 0.36, j++) { const x = i * 0.72 + (j % 2) * 0.36; if (abs(x) < 5.3 - (y - 17.9) * 2.55) b.lozenge(x, y, 0.27, 0.27, IVORY); } b.rect(-0.12, 0.12, 18, 19.8, "#d8c28a"); b.rect(-0.7, 0.7, 19, 19.2, "#d8c28a");
    });
    const f = sides(box(-W, W, 0, 1))[0], outline = [[-W, 0], [W, 0], [W, 10.3], [N, 13], [N, 17.8], [0, 20.6], [-N, 17.8], [-N, 13], [-W, 10.3]];
    k.slab(WALL, f, [[-W, -0.8], [W, -0.8], ...outline.slice(2)], -0.8, 0); cut(k, front, f, 0, 0, 0.02, outline);
    // Columns between the five arches, three doors, and the window in its small temple.
    for (let i = 0; i < 6; i++) { const u = max(-W + 0.35, min(W - 0.35, (i - 2.5) * 5.1)); k.turned("stone #56695f", ...spot(f, u, 0.05), [[0.42, 0], [0.42, 0.3], [0.31, 0.45], [0.27, 4.9]], 12); k.turned(WALL, ...spot(f, u, 0.05), [[0.28, 4.9], [0.45, 5.4], [0.48, 5.6]], 12); }
    for (let i = -2; i <= 2; i++) { const u = i * 5.1; k.hoop(WALL, f, [u, 5.75], [[2.5, 0.02], [2.5, 0.22], [2.2, 0.22], [2.2, 0.02]], 26, 0, 0.5); if (i % 2 === 0) { k.pane("paint #4f8a80", f, u - 1.45, u + 1.45, 0, 4.7, 0.06); k.pane(`stone ${INK}`, f, u - 0.04, u + 0.04, 0, 4.7, 0.09); k.frame(WALL, f, { u, w: 2.9, y0: 0, y1: 4.7, rise: 0 }, 0.32, 0.18, { teeth: 0, sill: 0 }); } }
    for (const [y, o] of [[8.5, 0.35], [9.7, 0.3]]) k.block(WALL, f, -W, W, y - 0.12, y + 0.12, 0, o); for (const y of [15.6, 17.7]) k.block(WALL, f, -N - 0.1, N + 0.1, y - 0.12, y + 0.14, 0, 0.32);
    k.pane(GLASS, f, -0.5, 0.5, 10.1, 11.6, 0.08); for (const e of [-1, 1]) { k.turned(WALL, ...spot(f, e * 0.85, 0.3), [[0.15, 9.9], [0.12, 11.6], [0.18, 11.8]], 8); k.block(WALL, f, e * 6.2 - 0.25, e * 6.2 + 0.25, 9.9, 15.4, 0, 0.16); } k.block(WALL, f, -1.15, 1.15, 11.8, 12, 0, 0.5); k.slab(WALL, f, [[-1.2, 12], [1.2, 12], [0, 12.6]], 0, 0.5);
    for (const [a, b, t] of [[[-N - 0.4, 17.7], [0, 20.6], 0.4], [[0, 20.6], [N + 0.4, 17.7], 0.4], [[-W - 0.2, 10.2], [-N, 13], 0.35], [[N, 13], [W + 0.2, 10.2], 0.35]]) k.slab(WALL, f, [a, b, [b[0], b[1] + t], [a[0], a[1] + t]], -0.5, 0.35);
    k.lathe(WALL, spot(f, 0, -0.2), 4, [[0.55, 20.8], [0.55, 21.3], [0.3, 21.6], [0.35, 22.2]], PI / 4); k.turned("copper #5c7a6c", ...spot(f, 0, -0.2), [[0.3, 22.2], [0.42, 22.5], [0.3, 23], [0.04, 23.3]], 8); s.bar("copper #5c7a6c", [-0.75, 22.95, 0.2], [0.75, 22.95, 0.2], 0.22, 0.12);
    // The church behind it in plain stone.
    const END = 50.5, up = (x, y, h) => k.xyz([x, y], h);
    for (const e of [-1, 1]) {
      const wall = (x, m, y1) => (e > 0 ? side([x, 0.8], [x, y1]) : side([-x, y1], [-x, 0.8])), hi = wall(N, 0, END), lo = wall(W - 0.3, 0, END), L = hi.long / 2; k.pane(BROWN, hi, -L, L, 11, 17.5, 0); k.pane(BROWN, lo, -L, L, -0.8, 11.1, 0);
      for (let i = 0; i < 9; i++) { const u = -L + (L * 2 * (i + 0.5)) / 9; k.pane(GLASS, hi, u - 0.35, u + 0.35, 14.2, 16.1, 0.05); k.frame("stone #bba988", hi, { u, w: 0.7, y0: 14.2, y1: 16.1, rise: 0 }, 0.2, 0.1, { teeth: 0, sill: 0 }); if (i % 2) { k.pane(GLASS, lo, u - 0.35, u + 0.35, 6, 8.2, 0.05); k.frame("stone #bba988", lo, { u, w: 0.7, y0: 6, y1: 8.2, rise: 0 }, 0.2, 0.1, { teeth: 0, sill: 0 }); } }
      for (const [x0, h0, x1, h1] of [[N + 0.5, 17.3, 0, 20.1], [W + 0.1, 10.9, N, 13]]) { const v = [up(e * x0, 0.7, h0), up(e * x0, END + 0.3, h0), up(e * x1, END + 0.3, h1), up(e * x1, 0.7, h1)]; s.quad(TILE, ...(e > 0 ? v : v.reverse())); }
    }
    { const b = side([W - 0.3, END], [-W + 0.3, END]); k.slab(BROWN, b, [[-W + 0.3, -0.8], [W - 0.3, -0.8], [W - 0.3, 11], [N, 13], [N, 17.4], [0, 20], [-N, 17.4], [-N, 13], [-W + 0.3, 11]], -0.4, 0); const R = 4.4, arc = Array.from({ length: 9 }, (_, i) => [R * cos((i * PI) / 8), END + R * sin((i * PI) / 8)]); for (let i = 0; i < 8; i++) { k.pane(BROWN, side(arc[i], arc[i + 1]), -0.87, 0.87, -0.8, 12.6, 0); s.tri(TILE, up(arc[i][0] * 1.08, END + (arc[i][1] - END) * 1.08, 12.5), up(arc[i + 1][0] * 1.08, END + (arc[i + 1][1] - END) * 1.08, 12.5), up(0, END, 14.6)); } }
    await save(k, "san-miniato-al-monte", "San Miniato al Monte", "w184781037", [682317.27, 4847663.27], -129.65, "Its nave, aisles, front and roofs are measured in the city's laser scan of 2023. Doors, arches and the window are placed from an openly licensed photo and simplified, and the green and white marble with its gold picture is painted in code. The windows along the sides are estimated.");
  },

  // x runs east and y north along the scan's grid. The three arches face the square, and one faces the Uffizi. Heights are above the square.
  async loggia() {
    const k = gothic(), { s } = k, WALL = "ashlar #b5a386", TRIM = "stone #c4b596", INNER = "stone #a39378", TOP = 21.8, CEIL = 15.4, FLOOR = 0.9, SPRING = 9.4;
    const A = [-15.1, 15.2], D = [-19.7, 2.1], E = [6, -6.2], C = [17.2, -10.4], B = [21.4, 1.2], flat = (m, y, up) => { const v = [A, D, C, B].map((q) => k.xyz(q, y)); s.quad(m, ...(up ? v : v.reverse())); };
    const arcade = (f, middles, r) => {
      const L = f.long / 2, holes = middles.flatMap((u) => [[u - r, -0.8], ...Array.from({ length: 21 }, (_, i) => [u - r * cos((i * PI) / 20), SPRING + r * sin((i * PI) / 20)]), [u + r, -0.8]]);
      k.slab(WALL, f, [[-L, -0.8], ...holes, [L, -0.8], [L, TOP - 1.2], [-L, TOP - 1.2]], -1.5, 0);
      for (const u of middles) { k.pane(TRIM, f, u - r, u + r, -0.8, FLOOR, -0.4); k.block(TRIM, f, u - r, u + r, -0.8, FLOOR / 2, -0.4, 0.1); k.hoop(TRIM, f, [u, SPRING], [[r + 0.55, 0.02], [r + 0.55, 0.2], [r, 0.2], [r, 0.02]], 26, 0, 0.5); }
      const piers = [-L + 0.75, ...middles.slice(1).map((u, i) => (u + middles[i]) / 2), L - 0.75];
      for (const u of piers) { const q = spot(f, u, 0); k.turned(TRIM, ...q, [[0.95, -0.8], [0.95, 0.9], [0.62, 1.3], [0.58, SPRING - 1.1]], 12); k.turned(TRIM, ...q, [[0.6, SPRING - 1.1], [0.95, SPRING - 0.3], [1, SPRING]], 12); if (abs(u) < L - 1) k.hoop(TRIM, f, [u, 14.3], [[0.95, 0.02], [0.95, 0.22], [0.7, 0.22], [0.7, 0.02]], 20, 0, 1); }
      brackets(k, f, -L, L, TOP - 4.1, { out: 0.7, high: 1.1, top: 1.5, pitch: 1.2, stone: TRIM, shade: INNER }); k.block(TRIM, f, -L, L, 16.4, 16.65, 0, 0.25);
    };
    arcade(side(B, A), [-12.4, 0, 12.4], 5.1); arcade(side(C, B), [0], 4.5);
    for (const [a, b] of [[A, D], [D, E], [E, C]]) { const out = side(a, b), back = side(b, a), L = out.long / 2; k.pane(WALL, out, -L, L, -0.8, TOP, 0); k.pane(INNER, back, -L, L, FLOOR, CEIL, 0.3); }
    flat(INNER, FLOOR, true); flat(INNER, CEIL, false); flat(TRIM, TOP - 1.3, true);
    // Statues, as plain figures on their pedestals.
    const f = side(B, A); for (const [u, d, m] of [[-12.4, -2.6, "copper #5c6b5e"], [12.4, -2.6, "stone #d9d2c4"], [0, -5.5, "stone #d9d2c4"], [-6.2, -6.5, "stone #d9d2c4"], [6.2, -6.5, "stone #d9d2c4"]]) { const q = spot(f, u, d); k.turned(TRIM, ...q, [[0.75, FLOOR], [0.75, FLOOR + 0.3], [0.6, FLOOR + 0.4], [0.6, FLOOR + 1.8], [0.75, FLOOR + 2]], 8); figure(k, m, q, FLOOR + 2, 2.7); }
    await save(k, "loggia-dei-lanzi", "Loggia dei Lanzi", "w43284457", [681538, 4848709], 0, "Its outline and height are measured in the city's laser scan of 2023. A scan from above can't see under the roof, so the arches, piers and moldings are estimated, and the statues are plain figures.");
  },
};
for (const [name, go] of Object.entries(draw)) if (!only || only === name) await go();
