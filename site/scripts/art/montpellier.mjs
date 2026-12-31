// Puts Montpellier's monuments on the map. Their shapes come from the city's official 3D model (see montpellier-read.mjs), and the aqueduct, which it leaves out, is drawn from its outline on OpenStreetMap and photos.
//   node site/scripts/art/montpellier-read.mjs             once, to find the buildings in the city's model
//   node site/scripts/art/montpellier.mjs [name ...]        `list` draws everything in montpellier-list.mjs, and `haussmann` only its apartment houses
// Run it after each `npm run new`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { franceGround, lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { withPictures } from "./masonry.mjs";
import { front as straightened, wallsOf } from "./montpellier-fronts.mjs";
import { FRONTS, HAUSSMANN, OLD } from "./montpellier-list.mjs";
import { batches, buildings, inside, kept, middle, outlines } from "./montpellier-read.mjs";
import { glb, shape } from "./tools.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../.."), PLACE = join(ROOT, "places/fr/montpellier"), RAW = join(ROOT, ".cache/bat3d"), BY = "valentinplanes";
const MODEL = "https://data.montpellier3m.fr/dataset/batiments-3d-de-la-ville-et-metropole-de-montpellier", photo = (n) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n.replaceAll(" ", "_"))}`;
const NOTE = "Shape from the city's official 3D model of 2020, measured in aerial photos to about 30 cm. Colors are estimated from photos.";
/** Even places for windows along a wall, from its middle. */
const row = (wide, step) => { const n = Math.max(1, Math.floor(wide / step)); return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step); };
// Each monument: the batch and numbers it has in the city's model, its map id, a spot in the middle, and its colors.
const LIST = {
  cathedral: { name: "Cathédrale Saint-Pierre", batch: 5, ids: ["B139045"], building: "w272804945", at: [43.61331, 3.87399], wall: "ashlar #bcae90", flat: "stone #a89d86", roof: "slate #a5694d", see: "Montpellier - Saint Pierre.jpg" },
  faculty: { name: "Faculté de médecine", batch: 5, ids: ["B139043"], building: "r18532159", at: [43.61365, 3.87375], wall: "ashlar #c9bb98", flat: "stone #a89d86", roof: "slate #a5694d", see: "Catedral de Saint-Pierre (Montpeller) - 2.jpg", panes: (wide, high) => (wide > 7 && high > 9 ? row(wide, 5).map((u) => [u, high - 4.4, 1.2, 2.2]) : []) },
  arc: { name: "Arc de Triomphe", batch: 5, ids: ["B137169"], building: "w8656870", at: [43.61113, 3.87241], wall: "ashlar #d6bf90", flat: "stone #bdb096", roof: "stone #bdb096", see: "231 Montpellier L'Arc de triomphe.JPG", open: true },
  opera: { name: "Opéra Comédie", batch: 5, ids: ["B140050"], building: "w273442755", at: [43.6078, 3.87869], wall: "ashlar #cdbd9c", flat: "metal #9b9d9c", roof: "slate #85898c", see: "L'opéra Comédie à Montpellier.jpg",
    // Three tall arched windows over three doors on the square, and two rows of plain ones on the other sides.
    panes: (wide, high, east) => (high < 15 ? [] : Math.abs(east - 41) < 8 && wide > 20 ? [-7.2, 0, 7.2].flatMap((u) => [[u, 0.2, 2.6, 4.6], [u, 8.4, 4, 8.4, true]]) : wide > 11 ? row(wide, 4.8).flatMap((u) => [[u, 2, 1.7, 3], [u, 9.5, 1.7, 3.6, true]]) : wide > 4 ? [[0, 9.5, 1.7, 3.6]] : []) },
  water: { name: "Château d'eau du Peyrou", batch: 5, ids: ["B145523"], building: "w25938154", at: [43.61139, 3.86905], wall: "ashlar #dccba4", flat: "stone #c2b698", roof: "stone #c2b698", see: "Château d'eau du Peyrou, promenade du Peyrou, Montpellier, 2025 (2).jpg", open: true },
  anne: { name: "Église Sainte-Anne", batch: 5, ids: ["B145689"], building: "w273265525", at: [43.6101, 3.87454], wall: "ashlar #dccfae", flat: "stone #b5aa92", roof: "slate #7d7f80", see: "Montpellier (34) Église Sainte-Anne 195.jpg" },
  roch: { name: "Église Saint-Roch", batch: 5, ids: ["B137061"], building: "w273288906", at: [43.6087, 3.87587], wall: "ashlar #d3c5a3", flat: "stone #b5aa92", roof: "slate #a5694d", see: null },
  babote: { name: "Tour de la Babote", batch: 5, ids: ["B140033"], building: "w75278824", at: [43.60645, 3.87734], wall: "ashlar #c9ba97", flat: "stone #b0a58c", roof: "stone #b0a58c", see: null },
  pins: { name: "Tour des Pins", batch: 5, ids: ["B138254"], building: "w75320679", at: [43.614, 3.87357], wall: "ashlar #c0b08c", flat: "stone #a89d86", roof: "stone #a89d86", see: null },
};

/** From France's own grid to meters east and north of a spot. Its north leans from true north, so both directions are measured. */
function around([lat, lon]) {
  const o = lambert93(lat, lon), k = 111320, kx = k * Math.cos((lat * Math.PI) / 180), step = 0.001, e = lambert93(lat, lon + step), n = lambert93(lat + step, lon), a = [(e[0] - o[0]) / (step * kx), (e[1] - o[1]) / (step * kx)], b = [(n[0] - o[0]) / (step * k), (n[1] - o[1]) / (step * k)], det = a[0] * b[1] - a[1] * b[0];
  return ([x, y]) => { const u = x - o[0], v = y - o[1]; return [(u * b[1] - v * b[0]) / det, (v * a[0] - u * a[1]) / det]; };
}

/** Cuts a flat outline in space, with its holes, into triangles that face the way the outline turns. */
function triangles(rings) {
  const normal = new THREE.Vector3(), r = rings[0].map((p) => new THREE.Vector3(...p));
  r.forEach((p, i) => { const q = r[(i + 1) % r.length]; normal.x += (p.y - q.y) * (p.z + q.z); normal.y += (p.z - q.z) * (p.x + q.x); normal.z += (p.x - q.x) * (p.y + q.y); });
  if (normal.length() < 1e-4) return { tris: [], up: 0 };
  const size = normal.length() / 2;
  normal.normalize();
  const u = new THREE.Vector3(...(Math.abs(normal.y) > 0.9 ? [1, 0, 0] : [0, 1, 0])).cross(normal).normalize(), v = normal.clone().cross(u), flat = rings.map((ring) => ring.map((p) => { const q = new THREE.Vector3(...p); return new THREE.Vector2(q.dot(u), q.dot(v)); })), all = rings.flat();
  const [outer, ...holes] = flat, tris = [];
  for (const t of THREE.ShapeUtils.triangulateShape(outer, holes)) {
    const [a, b, c] = t.map((i) => new THREE.Vector3(...all[i])), way = b.clone().sub(a).cross(c.clone().sub(a)).dot(normal);
    tris.push((way >= 0 ? t : [t[0], t[2], t[1]]).map((i) => all[i]));
  }
  return { tris, up: normal.y, size, out: normal };
}

async function official({ batch, ids }) {
  const file = join(RAW, `kept-${ids.join("-")}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const out = [];
  for await (const b of buildings(batches(join(RAW, "b")).find((f) => f.includes(`Batch${batch}_`)))) if (ids.includes(b.id)) out.push(b);
  writeFileSync(file, JSON.stringify(out));
  return out;
}

/** Windows on one wall: each is [from the middle, sill above the street, width, height, arched], just in front of the stone. */
function glaze(s, spots, out, panes) {
  const along = [out.z, 0, -out.x], l = Math.hypot(along[0], along[2]), u = along.map((v) => v / l), us = spots.map((p) => p[0] * u[0] + p[2] * u[2]), ys = spots.map((p) => p[1]), low = Math.max(0, Math.min(...ys)), left = Math.min(...us), wide = Math.max(...us) - left, mid = left + wide / 2, face = spots[0][0] * out.x + spots[0][2] * out.z + 0.06;
  const at = (a, y) => [u[0] * (mid + a) + out.x * face, low + y, u[2] * (mid + a) + out.z * face];
  for (const [a, sill, w, h, arched] of panes(wide, Math.max(...ys) - low, ((Math.atan2(out.x, -out.z) * 180) / Math.PI + 360) % 360)) {
    const r = w / 2, ring = arched ? [at(a - r, sill), at(a + r, sill), ...Array.from({ length: 11 }, (_, i) => at(a + r * Math.cos((i / 10) * Math.PI), sill + h - r + r * Math.sin((i / 10) * Math.PI)))] : [at(a - r, sill), at(a + r, sill), at(a + r, sill + h), at(a - r, sill + h)];
    for (let i = 1; i + 1 < ring.length; i++) s.tri("glass #47545e", ring[0], ring[i], ring[i + 1]);
  }
}

/** The front of an apartment house of Haussmann's time: shops below, tall framed windows above, iron balconies on the first and last floors, and a cornice. `street` is true where the wall looks onto a street. */
function front(s, spots, out, street, wall, pictured = false) {
  const l = Math.hypot(out.x, out.z), u = [out.z / l, 0, -out.x / l], us = spots.map((p) => p[0] * u[0] + p[2] * u[2]), ys = spots.map((p) => p[1]), low = Math.max(0, Math.min(...ys)), high = Math.max(...ys), left = Math.min(...us), wide = Math.max(...us) - left, mid = left + wide / 2, face = spots[0][0] * out.x + spots[0][2] * out.z;
  if (l < 0.9 || wide < 2.4 || high - low < 3) return;
  const at = (a, y, d) => [u[0] * (mid + a) + out.x * (face + d), y, u[2] * (mid + a) + out.z * (face + d)], pane = (m, a, b, y0, y1, d) => s.quad(m, at(a, y0, d), at(b, y0, d), at(b, y1, d), at(a, y1, d));
  // The wall can end in a gable or have a gap, so everything must fit on its triangles.
  const flat = spots.map((p) => [p[0] * u[0] + p[2] * u[2] - mid, p[1]]), on = (a, y) => { for (let i = 0; i < flat.length; i += 3) { const [p, q, r] = flat.slice(i, i + 3), side = (v, w) => (w[0] - v[0]) * (y - v[1]) - (w[1] - v[1]) * (a - v[0]), k = [side(p, q), side(q, r), side(r, p)]; if (k.every((n) => n > -0.01) || k.every((n) => n < 0.01)) return true; } return false; }, fits = (a, b, y0, y1) => on(a, y0) && on(b, y0) && on(a, y1) && on(b, y1);
  const slab = (m, a, b, y0, y1, d) => { pane(m, a, b, y0, y1, d); s.quad(m, at(a, y1, d), at(b, y1, d), at(b, y1, 0), at(a, y1, 0)); s.quad(m, at(a, y0, 0), at(b, y0, 0), at(b, y0, d), at(a, y0, d)); s.quad(m, at(a, y0, 0), at(a, y0, d), at(a, y1, d), at(a, y1, 0)); s.quad(m, at(b, y0, d), at(b, y0, 0), at(b, y1, 0), at(b, y1, d)); };
  const GLASS = "glass #47545e", TRIM = "stone #e6dcc4", IRON = "metal #2b2f33", SHOP = 4.4, floors = Math.max(1, Math.round((high - SHOP - 0.6) / 3.5)), tall = (high - SHOP - 0.6) / floors, half = wide / 2 - 0.15, bays = row(wide - 0.5, 2.7);
  if (low < 1) for (const a of row(wide - 0.4, 3.6)) if (!fits(a - 0.6, a + 0.6, low + 0.6, 3.3)) continue; else if (street) { pane(TRIM, a - 1.4, a + 1.4, 0.05, 3.55, 0.04); pane(GLASS, a - 1.2, a + 1.2, 0.35, 3.35, 0.08); } else pane(GLASS, a - 0.55, a + 0.55, 1, 3, 0.05);
  for (let i = 0; i < floors && !pictured; i++) {
    const y = SHOP + i * tall;
    if (y < low - 0.2) continue;
    for (const a of bays.filter((a) => fits(a - 0.6, a + 0.6, y + 0.2, y + tall * 0.8))) { if (street) pane(TRIM, a - 0.75, a + 0.75, y + 0.1, y + tall * 0.8, 0.04); pane(GLASS, a - 0.55, a + 0.55, y + 0.2, y + tall * 0.74, 0.08); }
    if (!street || !fits(-half, half, y, y)) continue;
    // A long balcony on the first and last floors, and a low rail at the other windows.
    if (i === 0 || (i === floors - 1 && floors > 2)) { slab(TRIM, -half, half, y - 0.2, y, 0.8); pane(IRON, -half, half, y + 0.95, y + 1.03, 0.76); for (let a = -half; a < half - 0.02; a += 0.3) pane(IRON, a, a + 0.05, y, y + 0.95, 0.76); } else { slab(TRIM, -half, half, y - 0.12, y, 0.12); for (const a of bays) for (const h of [0.35, 0.6, 0.85]) pane(IRON, a - 0.62, a + 0.62, y + h, y + h + 0.05, 0.14); }
  }
  if (street && fits(-half, half, high - 0.4, high - 0.2)) { slab(TRIM, -half - 0.15, half + 0.15, high - 0.45, high, 0.45); slab(wall, -half - 0.15, half + 0.15, SHOP - 0.45, SHOP - 0.22, 0.2); }
}

const outline = outlines(), found = kept(), facts = JSON.parse(readFileSync(join(PLACE, "facts.json"), "utf8"));
/** How windows are laid out on a wall of each kind of building, estimated from photos: rows of tall ones in a house, and high arched ones in a church. */
const PANES = {
  house: (wide, high) => (wide < 3 || high < 4 ? [] : Array.from({ length: Math.min(5, Math.max(1, Math.floor((high - 0.6) / 4.3))) }, (_, i) => i).flatMap((i) => row(wide - 0.6, 3.5).map((u) => [u, 1 + i * ((high - 0.6) / Math.max(1, Math.floor((high - 0.6) / 4.3))), 1.15, 2.2]))),
  church: (wide, high) => (wide < 4 || high < 7 ? [] : row(wide, 5.5).map((u) => [u, high * 0.4, 1.3, Math.min(5, high * 0.38), true])),
  hall: (wide, high) => (wide < 6 || high < 5 ? [] : row(wide, 4.2).map((u) => [u, 0.8, 3.2, high - 2.6])),
  station: (wide, high) => (wide < 6 || high < 5 || high > 14 ? [] : row(wide, 5).map((u) => [u, 0.4, 2.4, Math.min(5, high - 1.5), true])),
};
/** A monument from montpellier-list.mjs, cut out along its outline on the map. */
function listed(id) {
  const m = OLD[id], rings = outline[id], all = rings?.flat();
  if (!found[id] || !rings) return null;
  const at = [0, 1].map((k) => (Math.min(...all.map((q) => q[k])) + Math.max(...all.map((q) => q[k]))) / 2), flat = rings.map((r) => r.map((q) => lambert93(...q)));
  const near = ([x, y]) => flat.some((r) => inside([x, y], r) || r.some((a, i) => { const b = r[(i + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) < 1.5; }));
  const mid = (r) => { const m = middle(r); return m[2] > 0.05 ? m : [0, 1].map((k) => r.reduce((t, q) => t + q[k], 0) / r.length); };
  const parts = found[id].map((b) => ({ surfaces: b.surfaces.filter(([, r]) => r[0]?.length > 2 && near(mid(r[0]))) }));
  return { building: id, name: m.name ?? facts[id]?.name, at, wall: `ashlar ${m.wall}`, flat: `stone ${m.flat ?? "#b3a78f"}`, roof: `slate ${m.roof}`, ...(m.steep && { steep: `slate ${m.steep}` }), kind: m.kind, see: m.see ?? null, by: m.by, level: m.level, ...(m.metal && { metal: `metal ${m.metal}` }), panes: PANES[m.kind], parts };
}

const boxes = Object.entries(outline).map(([id, r]) => { const p = r.flat(); return { id, r, box: [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))] }; });
/** Whether nothing stands within 6 m in front of a wall. A large courtyard passes too. */
function onStreet(m, spots, out) {
  const e = spots.reduce((t, p) => t + p[0], 0) / spots.length, n = -spots.reduce((t, p) => t + p[2], 0) / spots.length, kx = 111320 * Math.cos((m.at[0] * Math.PI) / 180);
  return [1.5, 3.5, 6].every((d) => { const q = [m.at[0] + (n - out.z * d) / 111320, m.at[1] + (e + out.x * d) / kx]; return !boxes.some(({ r, box: b }) => q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3] && inside(q, r[0]) && !r.slice(1).some((h) => inside(q, h))); });
}

/** The part of a triangle above a height. */
function above(tri, y) {
  const ring = tri.flatMap((p, i) => { const q = tri[(i + 1) % 3], k = (y - p[1]) / (q[1] - p[1]); return [...(p[1] >= y ? [p] : []), ...(p[1] >= y !== q[1] >= y ? [p.map((v, j) => v + (q[j] - v) * k)] : [])]; });
  return ring.slice(2).map((p, i) => [ring[0], ring[i + 1], p]);
}

/** Photos of the upper floors of the chosen fronts, a little in front of the wall. The ground floor stays drawn, so no shop signs, people or cars show. */
async function pictures(key, m, walls) {
  const LOW = 4.4, made = [];
  if (!FRONTS[key]) return made;
  const kx = 111320 * Math.cos((m.at[0] * Math.PI) / 180);
  for (const f of (await wallsOf(key, outline[key][0], m.at)).filter((f) => FRONTS[key].some(([lat, lon]) => Math.hypot((lat - f.spot[0]) * 111320, (lon - f.spot[1]) * kx) < 1.5))) {
    const mine = walls.filter(({ out, tris }) => { const p = tris[0][0]; return out.x * f.out[0] - out.z * f.out[1] > 0.97 && Math.abs((p[0] - f.a[0]) * f.out[0] + (-p[2] - f.a[1]) * f.out[1]) < 1.8; }), high = Math.max(...mine.flatMap((w) => w.tris.flat().map((p) => p[1])));
    if (!mine.length || high < LOW + 3) { console.log(key, "has no wall in the city's model for one of its photos"); continue; }
    const shot = await straightened(f.shot, f.shot.cam, f.a, f.b, LOW, high, 32), { channels } = await shot.picture.stats();
    if (shot.sky > 0.25) { console.log(key, "has a photo that doesn't fit: too bright, or the wrong height"); continue; }
    // As bright as the drawn stone beside it.
    const gain = [206, 192, 164].map((v, i) => Math.min(2.4, Math.max(0.7, v / channels[i].mean))), png = await shot.picture.linear(gain, [0, 0, 0]).png().toBuffer(), position = [], uv = [];
    for (const w of mine) {
      let any = false;
      for (const t of w.tris.flatMap((t) => above(t, LOW))) {
        const at = t.map((p) => [((p[0] - f.a[0]) * f.u[0] + (-p[2] - f.a[1]) * f.u[1]) / f.long, (high - p[1]) / (high - LOW)]);
        if (at.some(([u]) => u < -0.08 || u > 1.08)) continue;
        any = true;
        t.forEach((p, i) => { position.push(p[0] + w.out.x * 0.05, p[1], p[2] + w.out.z * 0.05); uv.push(Math.min(1, Math.max(0, at[i][0])), at[i][1]); });
      }
      w.pictured = any;
    }
    if (process.env.SHEET) writeFileSync(join(process.env.SHEET, `${key}-${made.length}-${Math.round(shot.sky * 100)}.png`), png);
    if (position.length) made.push({ png, surface: "plaster", lit: false, position, uv });
  }
  return made;
}

async function monument(key) {
  const m = LIST[key] ?? listed(key);
  if (!m?.name) return {};
  const to = around(m.at), s = shape(), d = 0.0004, ground = await franceGround([m.at[0] - d, m.at[1] - d, m.at[0] + d, m.at[1] + d]), foot = ground(...m.at), walls = [];
  for (const { surfaces } of m.parts ?? await official(m)) for (const [kind, rings] of surfaces) {
    if (kind === "Ground") continue;
    const { tris, up, size, out } = triangles(rings.filter((r) => r.length > 2).map((r) => r.map(([x, y, z]) => { const [e, n] = to([x, y]); return [e, z - foot, -n]; })));
    // The tips of pinnacles are stone, like the walls.
    const paint = kind === "Roof" ? (size < 8 ? m.wall : m.steep ? (up < 0.8 ? m.steep : m.roof) : up > (m.level ?? 0.97) ? (m.metal && up < 0.9999 ? m.metal : m.flat) : m.roof) : m.wall;
    for (const t of tris) s.tri(paint, ...t);
    if (kind === "Wall" && m.kind === "haussmann" && tris.length) walls.push({ tris, out });
    if (kind === "Wall" && m.panes && tris.length) glaze(s, tris.flat(), out, m.panes);
  }
  const shown = await pictures(key, m, walls);
  for (const w of walls) front(s, w.tris.flat(), w.out, onStreet(m, w.tris.flat(), w.out), m.wall, w.pictured);
  return { s, m, foot, shown };
}

const put = (file, m, more = {}) => addLandmark(PLACE, file, { building: m.building, name: m.name, by: m.by ?? BY, source: MODEL, license: "ODbL-1.0", credit: "Montpellier Méditerranée Métropole, Bâtiments 3D", at: m.at, notes: m.see ? `${NOTE}${m.panes ? " Its windows, which the model leaves out, are estimated too." : ""} ${photo(m.see)}` : FRONTS[m.building] ? `${NOTE} The upper floors of ${FRONTS[m.building].length > 1 ? "some fronts are" : "one front are"} the city's own street photo of 2021 (Panoramax, Licence Ouverte 2.0), straightened. The shops, the other walls and their windows follow the usual front of its time and aren't a survey of this one. https://api.panoramax.xyz` : m.kind === "haussmann" ? `${NOTE} Its windows, balconies and cornice, which the model leaves out, follow the usual front of its time and aren't a survey of this one.` : m.by && m.panes ? `${NOTE} Its windows, which the model leaves out, are estimated too.` : NOTE, ...(m.open && { open: true }), ...more }, console.log);

/** The Arceaux: the last 800 m of the Saint-Clément aqueduct. The laser scan gives its level top, the ledge over its lower arches and its widths. */
async function aqueduct() {
  const bends = [[43.611136, 3.8592813], [43.6119051, 3.8620898], [43.6113981, 3.8688846]], at = [43.61174, 3.8643], to = around(at), d = 0.0008;
  const line = bends.map((q) => to(lambert93(...q))), far = line.slice(1).map((q, i) => Math.hypot(q[0] - line[i][0], q[1] - line[i][1])), whole = far[0] + far[1];
  const ground = await franceGround([bends[0][0] - d, bends[0][1] - d, bends[1][0] + d, bends[2][1] + d]), kx = 111320 * Math.cos((at[0] * Math.PI) / 180), under = ([e, n]) => ground(at[0] + n / 111320, at[1] + e / kx), foot = under([0, 0]);
  /** A spot `t` meters along and `o` meters to the left. */
  const spot = (t, o = 0) => { const i = t < far[0] ? 0 : 1, [a, b] = [line[i], line[i + 1]], u = [(b[0] - a[0]) / far[i], (b[1] - a[1]) / far[i]], k = t - (i ? far[0] : 0); return [a[0] + u[0] * k - u[1] * o, a[1] + u[1] * k + u[0] * o]; };
  const s = shape(), WALL = "ashlar #cdb98c", TOP = "stone #a79c84", put3 = (t, z, o) => { const [e, n] = spot(t, o); return [e, z - foot, -n]; };
  /** A wall from t0 to t1 with one arch through it, or none when `span` is 0. */
  const bay = (t0, t1, base, spring, top, span, wide) => {
    const m = (t0 + t1) / 2, r = span / 2, arch = span ? Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [m + r * Math.cos(a), spring + r * Math.sin(a)]; }) : [], open = span ? [[m - r, base], ...arch, [m + r, base]] : [], edge = [[t0, base], ...open, [t1, base], [t1, top], [t0, top]], w = wide / 2;
    for (const [o, list] of [[-w, edge], [w, [...edge].reverse()]]) for (const t of triangles([list.map(([q, z]) => put3(q, z, o))]).tris) s.tri(WALL, ...t);
    for (let i = 0; i + 1 < open.length; i++) { const [a, b] = [open[i], open[i + 1]]; s.quad(WALL, put3(...a, w), put3(...b, w), put3(...b, -w), put3(...a, -w)); }
    s.quad(TOP, put3(t0, top, w), put3(t0, top, -w), put3(t1, top, -w), put3(t1, top, w));
  };
  const ledge = (t0, t1, z0, z1, wide) => { const w = wide / 2; for (const [o, k] of [[-w, 1], [w, -1]]) { const q = [put3(t0, z0, o), put3(t1, z0, o), put3(t1, z1, o), put3(t0, z1, o)]; s.quad(TOP, ...(k > 0 ? q : q.reverse())); } s.quad(TOP, put3(t0, z1, w), put3(t0, z1, -w), put3(t1, z1, -w), put3(t1, z1, w)); s.quad(TOP, put3(t0, z0, -w), put3(t0, z0, w), put3(t1, z0, w), put3(t1, z0, -w)); };
  const low = (t0, t1) => Math.min(...[t0, (t0 + t1) / 2, t1].map((t) => under(spot(t)))) - 0.5, SILL = 45.2, CROWN = 57, LIP = 58.3, BIG = 12.17, SMALL = BIG / 3, END = whole - 49;
  // On the terrace of the Peyrou: a few wide arches in one row.
  for (let i = 0; i < 4; i++) bay(END + (i * 49) / 4, END + ((i + 1) * 49) / 4, low(END + (i * 49) / 4, END + ((i + 1) * 49) / 4), 51.6, CROWN, 8.4, 4);
  // Over the street: large arches below, and three small ones on each.
  let t = END;
  while (t - BIG > 0 && under(spot(t - BIG)) < 41.5) { t -= BIG; bay(t, t + BIG, low(t, t + BIG), 39.8, SILL - 0.35, 8, 6); ledge(t, t + BIG, SILL - 0.35, SILL, 6.6); for (let i = 0; i < 3; i++) bay(t + i * SMALL, t + (i + 1) * SMALL, SILL, 53.4, CROWN, 2.8, 3.6); }
  // Where the hill rises, only the small arches are left, and then a plain wall.
  for (const n = Math.floor(t / SMALL), k = t / n; t > k / 2; t -= k) { const b = low(t - k, t); bay(t - k, t, b, 53.4, CROWN, b < 51.5 ? 2.8 : 0, 3.6); }
  for (let q = 0; q < whole; q += 20) { const e = Math.min(whole, q + 20), cut = q < far[0] && e > far[0] ? [[q, far[0] - 0.01], [far[0], e]] : [[q, e]]; for (const [a, b] of cut) { ledge(a, b, CROWN, CROWN + 0.3, 4.3); ledge(a, b, CROWN + 0.3, LIP, 2.6); } }
  return { s, foot, at };
}

/** Everything on the list that the map has and no hand-made entry covers. */
const every = [...Object.keys(LIST), ...Object.keys(OLD)], wanted = process.argv.slice(2), OUT = join(RAW, "glb");
mkdirSync(OUT, { recursive: true });
for (const key of every.filter((k) => !wanted.length || wanted.includes(k) || (wanted.includes("fronts") && FRONTS[k]) || (wanted.includes("list") && OLD[k]) || (wanted.includes("haussmann") && HAUSSMANN[k]))) {
  const { s, m, foot, shown } = await monument(key);
  if (!s?.sets.size) { console.log(key, "isn't in the city's model, or has no name"); continue; }
  const file = join(OUT, `${key}.glb`);
  writeFileSync(file, shown.length ? withPictures(glb(s), shown) : glb(s));
  console.log(key, `street at ${foot.toFixed(1)} m`);
  await put(file, m);
}
if (!wanted.length || wanted.includes("aqueduct")) {
  const { s, foot, at } = await aqueduct(), file = join(OUT, "aqueduct.glb");
  writeFileSync(file, glb(s));
  console.log("aqueduct", `street at ${foot.toFixed(1)} m`);
  await put(file, { building: "w380742761", name: "Aqueduc Saint-Clément", at, open: true }, { source: "https://www.data.gouv.fr/datasets/mns-lidar-hd", license: "ODbL-1.0", notes: `Line from OpenStreetMap. The level top, the ledge over the lower arches and the widths were measured in IGN's laser scan (Licence Ouverte 2.0). The spacing and shape of the arches are estimated from photos: ${photo("Aqueduc du Peyrou, Montpellier.jpg")}` });
}
// The street photos need their own credit.
const about = join(PLACE, "place.json"), place = JSON.parse(readFileSync(about, "utf8")), credit = { name: "Montpellier Méditerranée Métropole, Panoramax", license: "Licence Ouverte 2.0", url: "https://api.panoramax.xyz", used: "Photos of the upper floors of 24 apartment houses" };
if (!place.sources.some((s) => s.name === credit.name)) { place.sources.push(credit); writeFileSync(about, `${JSON.stringify(place, null, 2)}\n`); }
