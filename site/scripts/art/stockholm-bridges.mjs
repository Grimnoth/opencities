// Stockholm's bridges, drawn in code, with their roads and tracks at believable heights over the water.
// Run with: node site/scripts/art/stockholm-bridges.mjs [name ...], then npm run roads -- places/se/stockholm, and once more with --rails after every npm run trains.
// The lines are from OpenStreetMap. Lengths, spans and clearances are published ones, listed in SOURCES.md. Swedish copyright on buildings lasts 70 years after the architect's death,
// so bridges by architects who died later than that, or whom we don't know, are plain: a deck, its supports and one color. Only the old ones have ornaments.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { LINES } from "./stockholm-bridges-plan.mjs";
import { saveFar } from "./stockholm-kit.mjs";
import { along as read1, glb, shape } from "./tools.mjs";

const { PI, abs, ceil, cos, hypot, max, min, round, sin, sqrt } = Math;
const folder = fileURLToPath(new URL("../../../places/se/stockholm/", import.meta.url)), read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const scene = read("scene.json"), p = project(read("place.json").center), ground2 = groundFrom(scene.hills, true), ground = (x, y) => ground2([x * 2, y * 2]);
const CONCRETE = "concrete #b9b5aa", PALE = "concrete #cbc7bc", GRANITE = "stone #a39d92", GREEN = "paint #6f8c7c", GRAY = "paint #8d979b", STEEL = "metal #77828a", IRON = "paint #9aa19c", ROAD = "concrete #77756f", WALK = "stone #a9a59b", GOLD = "gold #c79b45", LAMP = "lamp #fff0c8", RED = "concrete #a4543f";

// `v` is how far the deck reaches to the right (-) and left (+) of the line, `z` the road's height above the map's zero as [share of the length, meters], or the map's own when left out. `rail` decks carry tracks only.
// `under` is what holds the deck up: beams, arches or vaults. Mälaren's water lies at about 5.9 m, the Baltic's at 5.1 m.
// prettier-ignore
const BRIDGES = {
  vasterbron: { name: "Västerbron", building: "w386452685", v: [-12, 12], z: [[0, 18.6], [0.05, 21.5], [0.15, 27.5], [0.25, 32.5], [0.34, 36], [0.42, 37], [0.52, 36.2], [0.65, 33], [0.8, 27.5], [0.92, 22.2], [1, 19.6]], depth: 1.7, color: "paint #aeb4b0", pier: "columns", piers: { span: 26 }, arches: [{ t: [0.055, 0.245], foot: 8, ribs: [-7.5, 7.5], rib: [2.2, 2.4], post: 11 }, { t: [0.26, 0.492], foot: 8, ribs: [-7.5, 7.5], rib: [2.2, 2.7], post: 11 }] },
  "lilla-vasterbron": { name: "Lilla Västerbron", building: "w386452829", v: [-12, 12.6], depth: 1.4, color: CONCRETE, pier: "columns", piers: { span: 19 } },
  tranebergsbron: { name: "Tranebergsbron", building: "w800728597", decks: [{ v: [-13.9, 9.9], z: [[0, 22.5], [0.15, 28], [0.3, 33], [0.45, 36], [0.55, 36.3], [0.7, 34.5], [0.85, 31.5], [1, 27.4]] }, { v: [-23.6, -14.1], rail: true, z: [[0, 30], [0.3, 33.8], [0.45, 36], [0.55, 36.3], [0.7, 35], [1, 31.5]] }], depth: 1.6, color: PALE, pier: "columns", piers: { span: 14 }, arches: [{ t: [0.31, 0.733], foot: 7.5, ribs: [-18.8, -8, 4.4], rib: [8.4, 2.6], post: 13 }] },
  "ostra-arstabron": { name: "Östra Årstabron", building: "w506568450", v: [-6.6, 5.8], rail: true, z: [[0, 32.5], [0.12, 35.5], [0.3, 37.5], [0.8, 38], [1, 37.5]], depth: 1.2, color: "concrete #b3a792", vaults: true, through: true },
  "vastra-arstabron": { name: "Västra Årstabron", building: "w494907429", v: [-8.6, 10.9], rail: true, z: [[0, 34.5], [0.2, 36.8], [0.5, 37.5], [0.8, 35.5], [1, 31.5]], depth: 3, haunch: 2, color: RED, pier: "wall", piers: { span: 78, wide: 0.36 } },
  "sankt-eriksbron": { name: "Sankt Eriksbron", building: "w668431615", v: [-12, 12], depth: 2, color: GREEN, pier: "portal", piers: { span: 38 }, pierColor: GRANITE },
  "liljeholmsbron-west": { name: "Liljeholmsbron", building: "w386464887", v: [-7.6, 7.6], z: [[0, 13.1], [0.2, 16], [0.45, 19], [0.6, 19.5], [0.8, 18.3], [1, 15.3]], depth: 1.9, color: GRAY, pier: "wall", piers: { span: 38 }, pierColor: CONCRETE },
  "liljeholmsbron-east": { name: "Liljeholmsbron, eastern bridge", building: "w386464879", v: [-7.2, 7.2], z: [[0, 13.7], [0.2, 16.3], [0.45, 19], [0.6, 19.5], [0.8, 18.3], [1, 14.9]], depth: 1.9, color: GRAY, pier: "wall", piers: { span: 38 }, pierColor: CONCRETE },
  "centralbron-north": { name: "Centralbron", light: true, building: "w379709843", v: [-11.5, 13.6], depth: 1.4, color: CONCRETE, pier: "wall", piers: { span: 25 } },
  "centralbron-south": { name: "Centralbron, southern bridge", light: true, building: "w653647513", v: [-14.8, 15], depth: 1.4, color: GRAY, pier: "wall", piers: { span: 32 }, pierColor: CONCRETE },
  "norra-jarnvagsbron": { name: "Norra Järnvägsbron", light: true, building: "w379709844", v: [-10.8, 8], rail: true, depth: 1.9, color: GRAY, pier: "wall", piers: { span: 28 }, pierColor: GRANITE },
  "sodra-jarnvagsbron": { name: "Södra Järnvägsbron", light: true, building: "w653647514", v: [-7.6, 4.8], rail: true, depth: 1.9, color: GRAY, pier: "wall", piers: { span: 30 }, pierColor: GRANITE },
  soderstromsbron: { name: "Söderströmsbron", light: true, building: "w655171484", v: [-13, 13], rail: true, depth: 1.8, color: GRAY, pier: "wall", piers: { span: 21 }, pierColor: CONCRETE },
  vasabron: { name: "Vasabron", building: "w386722951", v: [-10, 10.5], depth: 0.9, color: IRON, old: "vasa" },
  norrbro: { name: "Norrbro", building: "w411977811", v: [-10, 10], old: "norrbro", arches3: 3 },
  "norrbro-south": { name: "Norrbro, southern arch", building: "w411977816", v: [-10, 10], old: "norrbro", arches3: 1 },
  riksbron: { name: "Riksbron", light: true, building: "w411977807", v: [-6.75, 6.75], old: "arch", color: GRANITE },
  stallbron: { name: "Stallbron", light: true, building: "w660514251", v: [-5.5, 5.5], old: "arch", color: GRANITE },
  strombron: { name: "Strömbron", light: true, building: "w389548369", v: [-10, 10], depth: 1.1, color: GRAY, pier: "columns", piers: { span: 14 }, pierColor: CONCRETE },
  skeppsholmsbron: { name: "Skeppsholmsbron", building: "w660513753", v: [-4.9, 4.9], old: "skeppsholm", depth: 0.5, color: "paint #b9bdb6" },
  kastellholmsbron: { name: "Kastellholmsbron", building: "w1234982011", v: [-3.9, 3.9], depth: 0.6, color: IRON, pier: "wall", piers: { span: 10 }, pierColor: GRANITE, rail2: "iron" },
  stadshusbron: { name: "Stadshusbron", building: "w633436996", v: [-9, 9], depth: 1, color: GRANITE, vaults: [0.36, 0.64], stone: true },
  riddarholmsbron: { name: "Riddarholmsbron", light: true, building: "w1234982010", v: [-6.7, 6.7], depth: 1, color: CONCRETE, pier: "columns", piers: { span: 15 } },
  danviksbron: { name: "Danviksbron", building: "w1164920061", v: [-14.8, 13.5], depth: 1.7, color: GRAY, pier: "wall", piers: { at: [0.26, 0.64, 0.82] }, pierColor: CONCRETE },
  skansbron: { name: "Skansbron", building: "w385915642", v: [-7, 7], depth: 1.3, color: GRAY, pier: "wall", piers: { at: [0.34, 0.6, 0.8] }, pierColor: CONCRETE },
  johanneshovsbron: { name: "Johanneshovsbron", building: "w394544399", v: [-10.2, 10.2], z: [[0, 47.4], [0.2, 43.5], [0.35, 40.5], [0.5, 36.6], [0.7, 31.5], [0.9, 27.3], [1, 26.8]], depth: 2.4, box: 0.5, color: CONCRETE, pier: "wall", piers: { span: 51, wide: 0.35 } },
  skanstullsbron: { name: "Skanstullsbron", building: "w14870059", v: [-9.5, 25.2], from: 45, z: [[0, 47.3], [0.14, 44.6], [0.36, 40.5], [0.58, 35], [0.79, 29], [1, 28]], depth: 2, haunch: 2.5, color: PALE, pier: "wall", piers: { at: [0.05, 0.215, 0.455, 0.684, 0.847] } },
  lidingobron: { name: "Lidingöbron", building: "w401800914", v: [-12.5, 12.5], z: [[0, 15.5], [0.15, 17.5], [0.35, 20.5], [0.6, 21], [0.8, 23.5], [1, 27.9]], depth: 2.4, box: 0.6, color: GRAY, pier: "wall", piers: { span: 68, wide: 0.55 }, pierColor: CONCRETE },
  "lilla-lidingobron": { name: "Lilla Lidingöbron", building: "w1102033002", v: [-5.4, 12.9], rail: true, depth: 2, box: 0.6, color: PALE, pier: "wall", piers: { span: 50, wide: 0.45 } },
  essingebron: { name: "Essingebron", building: "w653639359", v: [-16.6, 16.8], z: [[0, 32.6], [0.3, 31.8], [0.6, 30.3], [0.8, 28.9], [1, 27.7]], depth: 2.3, twin: true, color: CONCRETE, pier: "wall", piers: { span: 48, wide: 0.45 } },
  "essinge-brovag": { name: "Essingebron, local bridge", building: "w37832591", v: [-4.4, 4.4], depth: 1.7, color: CONCRETE, pier: "columns", piers: { span: 42 } },
  grondalsbron: { name: "Gröndalsbron", building: "w653639364", v: [-19, 19.4], z: [[0, 32.6], [0.3, 34], [0.6, 34], [1, 30.5]], depth: 2.2, haunch: 3.6, twin: true, color: CONCRETE, pier: "wall", piers: { at: [0.06, 0.29, 0.68, 0.91], wide: 0.5 } },
  fredhallsbron: { name: "Fredhällsbron", building: "w653619296", v: [-17.3, 17.3], depth: 2, twin: true, color: CONCRETE, pier: "wall", piers: { span: 31, wide: 0.5 } },
  mariebergsbron: { name: "Mariebergsbron", building: "w985510056", v: [-7.5, 7.5], z: [[0, 14.8], [0.2, 17], [0.5, 18.4], [0.8, 18.6], [1, 18.6]], depth: 1.6, color: GRAY, pier: "columns", piers: { span: 28 }, pierColor: CONCRETE },
  palsundsbron: { name: "Pålsundsbron", building: "w1235007489", v: [-3.5, 3.5], z: [[0, 9.4], [0.25, 10.2], [0.5, 10.4], [0.75, 9.6], [1, 8.3]], depth: 0.6, color: GRAY, arches: [{ t: [0.12, 0.88], foot: 6.3, ribs: [-2.6, 2.6], rib: [0.4, 0.5], post: 3.4 }], ends: GRANITE },
  langholmsbron: { name: "Långholmsbron", building: "w1235007490", v: [-4.5, 4.5], depth: 0.8, color: GRAY, pier: "columns", piers: { span: 19 }, pierColor: CONCRETE },
  reimersholmsbron: { name: "Reimersholmsbron", building: "w1235007488", v: [-6.5, 6.5], depth: 0.7, color: GRAY, pier: "columns", piers: { at: [0.33, 0.67] }, pierColor: CONCRETE },
  ekelundsbron: { name: "Ekelundsbron", building: "w808524435", v: [-12, 12], depth: 0.7, color: CONCRETE, vaults: [0.37, 0.7] },
  allebron: { name: "Allébron", building: "w598402465", v: [-15, 12.8], depth: 0.8, color: GRAY, pier: "columns", piers: { span: 22 }, pierColor: CONCRETE },
  "kungsbron-north": { name: "Kungsbron", building: "w167816638", v: [-5, 5], depth: 0.6, color: CONCRETE, arches: [{ t: [0.08, 0.92], foot: 6.4, ribs: [0], rib: [7, 0.6], post: 6 }] },
  "kungsbron-south": { name: "Kungsbron, southern arm", building: "w1337963903", v: [-5, 5], depth: 0.6, color: CONCRETE, arches: [{ t: [0.08, 0.92], foot: 6.4, ribs: [0], rib: [7, 0.6], post: 6 }] },
  barnhusbron: { name: "Barnhusbron", building: "w22884861", v: [-7, 7], depth: 1.4, color: CONCRETE, pier: "columns", piers: { span: 26 } },
  beckholmsbron: { name: "Beckholmsbron", building: "w5173793", v: [-3.6, 3.6], depth: 0.6, color: "paint #7d7468", pier: "columns", piers: { span: 10 } },
  stromsborgsbron: { name: "Strömsborgsbron", light: true, building: "w5120305", v: [-3.5, 3.5], depth: 0.8, color: GRAY, pier: "columns", piers: { span: 16 }, pierColor: CONCRETE },
  djurgardsbrunnsbron: { name: "Djurgårdsbrunnsbron", building: "w10504639", v: [-5, 5], old: "swing", depth: 0.5, color: "paint #5f6f60" },
  sicklauddsbron: { name: "Sicklauddsbron", building: "w598612595", v: [-3, 3], depth: 0.6, color: GRAY, pier: "columns", piers: { at: [0.3, 0.7] } },
  "folke-bernadottes-bro": { name: "Folke Bernadottes bro", building: "w725674952", v: [-3.1, 3.1], depth: 0.7, color: "metal #aeb3b4", arches: [{ t: [0.09, 0.86], foot: 4.9, ribs: [0], rib: [1.6, 0.6], post: 99 }] },
};

const pairs = (f, n) => Array.from({ length: f.length / n }, (_, i) => f.slice(i * n, i * n + n)), dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
/** The tracks as pieces between two spots in meters: [kind, from, to]. */
const unpack = (f) => { let at = [0, 0, 0]; return pairs(f, 3).map((d) => (at = at.map((v, j) => v + d[j] / 10))); };
const pack = (line) => { let last = [0, 0, 0]; return line.flatMap((q) => { const now = q.map((v) => round(v * 10)), d = now.map((v, j) => v - last[j]); last = now; return d; }); };

/** A bridge's line: the spot and direction at any distance along it, and where any spot lies beside it. */
function lineOf(points) {
  const far = [0]; for (let i = 1; i < points.length; i++) far.push(far[i - 1] + dist(points[i], points[i - 1]));
  const long = far.at(-1), spot = (s) => { let i = 1; while (i < points.length - 1 && s > far[i]) i++; const k = (s - far[i - 1]) / (far[i] - far[i - 1]); return [0, 1].map((j) => points[i - 1][j] + (points[i][j] - points[i - 1][j]) * k); };
  const way = (s) => { const a = spot(max(0, s - 6)), b = spot(min(long, s + 6)), d = dist(a, b); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const beside = (x, y) => { let best; for (let i = 1; i < points.length; i++) { const [a, b] = [points[i - 1], points[i]], d = far[i] - far[i - 1], u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], s = (x - a[0]) * u[0] + (y - a[1]) * u[1], c = max(i > 1 ? 0 : -Infinity, min(i < points.length - 1 ? d : Infinity, s)), off = hypot(a[0] + u[0] * c - x, a[1] + u[1] * c - y); if (!best || off < best.off) best = { off, s: far[i - 1] + c, v: (y - a[1]) * u[0] - (x - a[0]) * u[1] }; } return best; };
  return { long, spot, way, beside };
}

/** The heights that the map now has along a line, from its raised roads or its tracks, wherever they run the same way within `v`. */
function mapHeights(l, [v0, v1], rail) {
  const pieces = rail ? read("rails.json").tracks.map(([, ...f]) => unpack(f)) : scene.decks.map(([, ...f]) => pairs(f, 3).map((q) => q.map((n) => n / 2))), found = [];
  for (const line of pieces) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = max(1, ceil(dist(a, b) / 4)); if (![a, b].some((q) => dist(q, l.spot(l.long / 2)) < l.long + 100)) continue;
    for (let k = 0; k <= n; k++) { const q = a.map((c, j) => c + ((b[j] - c) * k) / n), at = l.beside(q[0], q[1]), u = l.way(max(0, min(l.long, at.s))), d = dist(a, b) || 1; if (at.s > -3 && at.s < l.long + 3 && at.v > v0 && at.v < v1 && abs(((b[0] - a[0]) * u[0] + (b[1] - a[1]) * u[1]) / d) > 0.95) found.push([at.s / l.long, q[2]]); }
  }
  const out = []; for (let t = 0; t <= 1.0001; t += 0.05) { const near = found.filter((q) => abs(q[0] - t) < 0.03).map((q) => q[1]).sort((a, b) => a - b); if (near.length) out.push([t, near[near.length >> 1]]); }
  return out;
}

/** The map's heights as one even curve between the two ends, because its own can be bumpy. Tracks keep theirs, so the bridge fits them. */
function even(list, rail) {
  if (rail || list.length < 4) return list;
  const [t0, a] = list[0], [t1, c] = list.at(-1), k = (t) => (t - t0) / (t1 - t0), flat = (t) => a + (c - a) * k(t), bow = (t) => k(t) * (1 - k(t));
  const rise = list.reduce((n, [t, z]) => n + (z - flat(t)) * bow(t), 0) / list.reduce((n, [t]) => n + bow(t) ** 2, 0);
  return Array.from({ length: 13 }, (_, i) => t0 + ((t1 - t0) * i) / 12).map((t) => [t, flat(t) + rise * bow(t)]);
}

/** Everything about one bridge that its drawing and its tracks need. */
function planOf(id) {
  const b = BRIDGES[id], whole = lineOf(LINES[id]);
  // `from` leaves out the first meters, where ramps still run at other heights than the main road.
  const l = b.from ? lineOf([whole.spot(b.from), ...LINES[id].filter((q) => whole.beside(...q).s > b.from + 1)]) : whole;
  const decks = (b.decks ?? [{ v: b.v, z: b.z, rail: b.rail }]).map((d) => { const list = d.z ?? even(mapHeights(l, d.v, d.rail), d.rail); if (list.length < 2) throw new Error(`${id}: the map has no height here, so give it one in z.`); return { ...d, list, z: (s) => read1(list, s / l.long) }; });
  return { ...b, id, l, decks, set: Boolean(b.z ?? b.decks) };
}

const streets = scene.roads.map(([w, ...f]) => [w / 2, pairs(f, 2).map((q) => q.map((n) => n / 2))]).concat(read("rails.json").tracks.filter(([k]) => k < 2).map(([, ...f]) => [2, unpack(f)]));
/** Whether a street or a track on the ground runs through a spot. */
const busy = (x, y) => streets.some(([h, line]) => line.some((b, i) => { const a = line[i - 1]; if (!a || min(dist(a, [x, y]), dist(b, [x, y])) > dist(a, b) + 20) return false; const d = dist(a, b) || 1, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / d ** 2)); return hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y) < h + 1.2; }));

async function draw(id) {
  const b = planOf(id), { l, decks } = b, main = decks[0], road = !main.rail, S = shape(), mid = l.spot(l.long / 2), { lat, lon } = p.from([mid[0] * 2, mid[1] * 2]), at = [lat, lon].map((n) => round(n * 1e6) / 1e6);
  const heart = p.exact ? p.exact({ lat: at[0], lon: at[1] }).map((v) => v / 2) : mid, height = round(main.z(l.long / 2) * 10) / 10, zero = road ? height - 0.2 : ground(...heart), PIER = b.pierColor ?? b.color, RAILING = b.stone ? null : b.old || b.color === GREEN ? "paint #56635e" : STEEL;
  /** A spot `s` meters along, `v` to the left and at the height `z`. */
  const P = (s, v, z) => { const [x, y] = l.spot(s), [c, d] = l.way(max(0, min(l.long, s))); return [x - d * v - heart[0], z - zero, -(y + c * v - heart[1])]; };
  const span = (a, c, step, f) => { const n = max(1, round((c - a) / step)); for (let i = 0; i < n; i++) f(a + ((c - a) * i) / n, a + ((c - a) * (i + 1)) / n, i, n); };
  /** A body along the bridge. `ring(s)` gives the corners [v, z] of its cross section, counterclockwise as seen when looking forward along the line. */
  const sweep = (m, a, c, step, ring, caps = true, skip = []) => {
    span(a, c, step, (s, t) => { const q = ring(s), r = ring(t); q.forEach((k, i) => { if (skip.includes(i)) return; const j = (i + 1) % q.length; S.quad(m, P(s, ...q[i]), P(t, ...r[i]), P(t, ...r[j]), P(s, ...q[j])); }); });
    if (caps) for (const [s, back] of [[a, 0], [c, 1]]) { const r = ring(s).map((q) => P(s, ...q)); for (let i = 1; i + 1 < r.length; i++) S.tri(m, r[0], ...(back ? [r[i + 1], r[i]] : [r[i], r[i + 1]])); }
  };
  const block = (m, a, c, step, v0, v1, lo, hi, skip) => sweep(m, a, c, step, (s) => [[v0, lo(s)], [v0, hi(s)], [v1, hi(s)], [v1, lo(s)]], true, skip);
  /** An upright body on [s, v] corners, from the bottom up as [height, how much wider]. */
  const upright = (m, s, v, ds, dv, list) => S.skin(m, list.map(([z, k]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => P(s + i * (ds / 2 + k), v + j * (dv / 2 + k), z))));
  const round8 = (m, s, v, list, n = 10) => S.skin(m, list.map(([z, r]) => Array.from({ length: n }, (_, i) => P(s + r * cos((i / n) * 2 * PI), v + r * sin((i / n) * 2 * PI), z))));
  const low = (s, v) => { const [x, y] = l.spot(s), [c, d] = l.way(max(0, min(l.long, s))); return ground(x - d * v, y + c * v) - 2; }, STEP = l.long > 200 ? 9 : 5;
  const inArch = (s) => (b.arches ?? []).some((a) => s > a.t[0] * l.long - 4 && s < a.t[1] * l.long + 4);
  const old = b.old, stone = old === "norrbro" || b.stone;

  // The deck, with its edges a little above the road, and railings.
  const nearPier = (piers, s) => piers.reduce((m, q) => min(m, abs(q - s)), Infinity);
  const piers = []; if (b.piers) {
    // Evenly spaced, except where an arch carries the deck or a street or track is in the way.
    const { at: list, span: gap } = b.piers, bays = max(2, round(l.long / gap)), out = (list ?? Array.from({ length: bays - 1 }, (_, i) => (i + 1) / bays)).map((t) => t * l.long).filter((s) => !inArch(s));
    for (const s of out) { const free = [0, 3, -3, 6, -6, 9, -9, 12, -12].map((d) => s + d).find((q) => q > 2 && q < l.long - 2 && decks.every(({ v: [a, c] }) => [0.15, 0.38, 0.62, 0.85].every((k) => { const v = a + (c - a) * k, [x, y] = l.spot(q), u = l.way(q); return !busy(x - u[1] * v, y + u[0] * v); }))); if (free !== undefined && main.z(free) - low(free, 0) > 4) piers.push(free); } }
  for (const { v: [v0, v1], z, rail } of decks) {
    const drop = rail ? 0.75 : 0.07, top = (s) => z(s) - drop, lip = rail ? 0.25 : 0.12, thick = rail ? 1 : 1.15, deep = (s) => (b.depth ?? 0.8) + (b.haunch ?? 0) * max(0, 1 - nearPier(piers, s) / 26) ** 2;
    if (!old && !b.vaults) {
      block(b.color, 0, l.long, STEP, v0, v1, (s) => top(s) - thick, (s) => top(s) - 0.02, [1]);
      // Girders under the deck, or one or two hollow boxes.
      const w = v1 - v0, inner = b.box ? [[(v0 + v1) / 2, w * b.box]] : b.twin ? [[v0 + w * 0.25, w * 0.26], [v0 + w * 0.75, w * 0.26]] : b.haunch ? [[(v0 + v1) / 2, w * 0.5]] : Array.from({ length: max(2, round(w / 5)) }, (_, i) => [v0 + 0.9 + ((w - 1.8) * i) / (max(2, round(w / 5)) - 1), 0.6]);
      for (const [v, wide] of inner) sweep(b.color, 0, l.long, STEP, (s) => { const h = top(s) - thick, d = deep(s); return [[v - wide * (wide > 2 ? 0.4 : 0.5), h - d], [v - wide / 2, h + 0.01], [v + wide / 2, h + 0.01], [v + wide * (wide > 2 ? 0.4 : 0.5), h - d]]; }, true, [1]);
    }
    if (!rail || !b.vaults) { const cuts = [v0 + 0.3, v0 + min(3, (v1 - v0) / 4), (v0 + v1) / 2, v1 - min(3, (v1 - v0) / 4), v1 - 0.3]; // The map lays its own road in the middle and runs straight between its points, up to 15 cm lower than the curve here. So this surface lies 20 cm down between two curbs, or it would show through as patches.
      const dip = rail ? 0 : 0.2; span(0, l.long, STEP, (s, t) => { for (let i = 0; i < 4; i++) { const side = i === 0 || i === 3, d = side ? 0 : dip; S.quad(!rail && side ? WALK : ROAD, P(s, cuts[i], top(s) - d), P(t, cuts[i], top(t) - d), P(t, cuts[i + 1], top(t) - d), P(s, cuts[i + 1], top(s) - d)); }
        if (dip) for (const [v, e] of [[cuts[1], 1], [cuts[3], -1]]) { const q = [P(s, v, top(s) - dip), P(t, v, top(t) - dip), P(t, v, top(t)), P(s, v, top(s))]; S.quad(WALK, ...(e > 0 ? q.reverse() : q)); } }); }
    if (stone) continue;
    for (const [v, e] of [[v0, 1], [v1, -1]]) {
      const a = min(v, v + e * 0.3), c = max(v, v + e * 0.3); block(b.color ?? GRANITE, 0, l.long, STEP, a, c, (s) => top(s) - 0.03, (s) => z(s) + (rail ? -drop : 0) + lip, []);
      const m = v + e * 0.15, base = (s) => top(s) + lip; if (old === "swing") continue;
      span(0, l.long, l.long > 300 ? 3.6 : 2.4, (s, t) => { S.bar(RAILING, P(s, m, base(s) - 0.1), P(s, m, base(s) + 1.05), 0.09); S.bar(RAILING, P(s, m, base(s) + 1.05), P(t, m, base(t) + 1.05), 0.1, 0.07); if (l.long < 300) S.bar(RAILING, P(s, m, base(s) + 0.3), P(t, m, base(t) + 0.3), 0.05); S.bar(RAILING, P(s, m, base(s) + 0.65), P(t, m, base(t) + 0.65), 0.05); });
      if (l.long < 220 && old) span(0, l.long, 0.6, (s) => S.bar(RAILING, P(s, m, base(s)), P(s, m, base(s) + 1.02), 0.035));
    }
  }

  // Piers
  for (const s of piers) for (const { v: [v0, v1], z, rail } of decks) {
    const w = v1 - v0, c = (v0 + v1) / 2, deep = (b.depth ?? 0.8) + (b.haunch ?? 0), hi = z(s) - (rail ? 1.7 : 1.2) - deep, lo = low(s, c); if (hi - lo < 1.5) continue;
    if (b.pier === "wall") { const wides = b.twin ? [[v0 + w * 0.25, w * 0.24], [v0 + w * 0.75, w * 0.24]] : [[c, w * (b.piers.wide ?? 0.82)]]; for (const [v, wide] of wides) { const t = min(3.4, 1.1 + (hi - lo) * 0.06); S.skin(PIER, [[lo, 0.25], [hi - 1, 0], [hi + 0.05, 0]].map(([y, k]) => [[-0.5, -0.36], [0, -0.5], [0.5, -0.36], [0.5, 0.36], [0, 0.5], [-0.5, 0.36]].map(([i, j]) => P(s + i * (t + k * 2), v + j * (wide + k * 2), y)))); if (l.long > 100) upright(PIER, s, v, t + 1.8, wide + 1.8, [[lo, 0], [min(lo + 3.2, hi - 1), 0]]); } }
    else if (b.pier === "portal") { for (const e of [-1, 1]) upright(PIER, s, c + e * (w / 2 - 1.5), 2.6, 2.4, [[lo, 0.3], [hi + 0.05, 0]]); upright(PIER, s, c, 2, w - 1, [[hi - 0.9, 0], [hi + 0.06, 0]]); }
    else { const n = w > 18 ? 4 : w > 8.5 ? 3 : 2, r = min(0.75, 0.3 + w * 0.02 + (hi - lo) * 0.012); for (let i = 0; i < n; i++) round8(PIER, s, v0 + 0.9 + ((w - 1.8) * i) / (n - 1), [[lo, r], [hi + 0.05, r]], 8); upright(PIER, s, c, r * 2.1, w - 0.8, [[hi - 0.5, 0], [hi + 0.06, 0]]); }
  }
  // Banks: a wall under each end, so the deck doesn't end in the air.
  for (const { v: [v0, v1], z, rail } of decks) for (const s of [0.7, l.long - 0.7]) { const hi = z(s) - (rail ? 1.76 : 1.2), under = low(s, (v0 + v1) / 2), lo = under < 11 ? min(under, 3) : under; if (hi - under > 0.5 && hi - under < 14) upright(b.ends ?? PIER ?? GRANITE, s, (v0 + v1) / 2, 1.4, v1 - v0 - 0.1, [[lo, 0], [hi, 0]]); }

  // Arches under the deck, with posts up to it.
  for (const { t: [t0, t1], foot, ribs, rib: [wide, tall], post } of b.arches ?? []) {
    const a = t0 * l.long, c = t1 * l.long, m = (a + c) / 2, deckOf = (v) => decks.find((d) => v >= d.v[0] && v <= d.v[1]) ?? main, N = c - a > 100 ? 30 : 16;
    for (const v of ribs) {
      const d = deckOf(v), under = (s) => d.z(s) - (d.rail ? 1.76 : 1.2), crown = under(m) - 0.3 - tall, h = crown - foot, line = (s) => foot + h * (1 - ((s - m) / (c - m)) ** 2);
      sweep(b.color, a, c, (c - a) / N, (s) => { const y = line(s), k = tall * (1 + 0.35 * abs((s - m) / (c - m)) ** 2); return [[v - wide / 2, y], [v - wide / 2, min(under(s) + 0.02, y + k)], [v + wide / 2, min(under(s) + 0.02, y + k)], [v + wide / 2, y]]; });
      span(a, c, post, (s, t, i) => { if (!i) return; const y = line(s) + tall, hi = under(s); if (hi - y > 0.6) for (const e of wide > 5 ? [-1, 1] : [0]) upright(b.color, s, v + e * (wide / 2 - 0.6), min(0.9, post * 0.08), min(1.1, wide * 0.7), [[y - 0.6, 0], [hi + 0.03, 0]]); });
      for (const s of [a, c]) upright(l.long > 100 ? CONCRETE : GRANITE, s, v, l.long > 100 ? 8 : 1.6, wide + (l.long > 100 ? 2.4 : 0.8), [[low(s, v), 0.6], [foot + tall * 1.2, 0]]);
    }
    // Ties between slim ribs.
    if (ribs.length === 2 && l.long > 100) span(a, c, 11, (s, t, i) => { if (!i) return; const d = main, crown = d.z(m) - 1.5 - tall, y = foot + (crown - foot) * (1 - ((s - m) / (c - m)) ** 2) + tall / 2; S.bar(b.color, P(s, ribs[0], y), P(s, ribs[1], y), 0.6); });
  }

  /** Solid walls with round openings, [from, to, spring, top], from the ground up to the deck. One without heights is open to the sky. */
  const vaulted = (m, v0, v1, z, holes, { ring = m, cap = 0 } = {}) => {
    const N = 14, curve = ([a, c, y0, y1]) => Array.from({ length: N + 1 }, (_, i) => { const k = -cos((i / N) * PI); return [(a + c) / 2 + ((c - a) / 2) * k, y0 + (y1 - y0) * sqrt(max(0, 1 - k * k))]; });
    const wall = (s, t, lo0, lo1) => { for (const [v, e] of [[v0, -1], [v1, 1]]) { const q = [P(s, v, lo0), P(t, v, lo1), P(t, v, z(t)), P(s, v, z(s))]; S.quad(m, ...(e < 0 ? q : q.reverse())); } };
    let from = 0; for (const h of [...holes, null]) {
      const to = h ? h[0] : l.long; if (to > from + 0.05) span(from, to, 8, (s, t) => wall(s, t, low(s, 0), low(t, 0))); if (!h) break; from = h[1];
      const c = h.length > 2 && curve(h); for (let i = 0; c && i < N; i++) { const [[s, y], [t, x]] = [c[i], c[i + 1]]; wall(s, t, y, x); S.quad(ring, P(s, v0, y), P(s, v1, y), P(t, v1, x), P(t, v0, x));
        if (ring !== m) for (const [v, e] of [[v0, -1], [v1, 1]]) { const g = 1 + 1.3 / (h[1] - h[0]), k = ([a, b2]) => [(h[0] + h[1]) / 2 + (a - (h[0] + h[1]) / 2) * g, h[2] + (b2 - h[2]) * 1 + 0.65 * ((b2 - h[2]) / (h[3] - h[2]))], [A, B2] = [k(c[i]), k(c[i + 1])], w = v + e * 0.1, q = [P(s, w, y), P(t, w, x), P(B2[0], w, B2[1]), P(A[0], w, A[1])]; S.quad(ring, ...(e < 0 ? q : q.reverse())); } }
      for (const [s, e] of [[h[0], 1], [h[1], -1]]) { const q = [P(s, v0, low(s, 0)), P(s, v0, h[2] ?? z(s)), P(s, v1, h[2] ?? z(s)), P(s, v1, low(s, 0))]; S.quad(m, ...(e > 0 ? q.reverse() : q)); }
    }
    for (const s of [0, l.long]) { const q = [P(s, v0, low(s, 0)), P(s, v1, low(s, 0)), P(s, v1, z(s) - 0.05), P(s, v0, z(s) - 0.05)]; S.quad(m, ...(s ? q : q.reverse())); }
    if (cap) span(0, l.long, 8, (s, t) => !holes.some((h) => h.length < 3 && s < h[1] && t > h[0]) && S.quad(m, P(s, v0, z(s)), P(t, v0, z(t)), P(t, v1, z(t)), P(s, v1, z(s))));
  };
  /** A stone parapet with balusters between solid posts. */
  const balustrade = (z, v, posts) => { block(GRANITE, 0, l.long, 5, v - 0.28, v + 0.28, (s) => z(s) - 0.4, (s) => z(s) + 0.25); block(GRANITE, 0, l.long, 5, v - 0.3, v + 0.3, (s) => z(s) + 0.88, (s) => z(s) + 1.08); for (const s of posts) upright(GRANITE, s, v, 1.3, 0.75, [[z(s) - 0.3, 0], [z(s) + 1.16, 0]]); span(0, l.long, 0.55, (s, t) => { const c = (s + t) / 2; if (nearPier(posts, c) > 0.8) upright(GRANITE, c, v, 0.2, 0.22, [[z(c) + 0.24, 0], [z(c) + 0.89, 0]]); }); };

  if (id === "ostra-arstabron") {
    // Twenty concrete vaults, a steel arch of about 150 m over the southern channel, and four towers beside the span that once was a lift bridge.
    const { v: [v0, v1], z } = main, top = (s) => z(s) - 0.75, flip = l.spot(0)[1] < l.spot(l.long)[1], T = (t) => (flip ? t : 1 - t) * l.long, order = (a, c) => [T(a), T(c)].sort((x, y) => x - y), arch = order(...ARCH), lift = order(...LIFT), holes = [], bays = [[0, min(arch[0], lift[0])], [min(arch[1], lift[1]), max(arch[0], lift[0])], [max(arch[1], lift[1]), l.long]];
    for (const [a, c] of bays) { const n = max(1, round((c - a) / 24.5)), w = (c - a) / n; for (let i = 0; i < n; i++) { const s = a + w * (i + 0.5); if (top(s) - low(s, 0) > 9) holes.push([s - w / 2 + 2.2, s + w / 2 - 2.2, top(s) - 1.6 - min(w / 2 - 2.2, top(s) - low(s, 0) - 4), top(s) - 1.6]); } }
    vaulted(b.color, v0, v1, top, [...holes, arch, lift].sort((x, y) => x[0] - y[0]), { cap: 1 });
    const [a, c] = arch, m = (a + c) / 2, R = (c - a) / 2, lo = (s) => 9 + 34 * (1 - ((s - m) / R) ** 2), hi = (s) => lo(s) + 2.6 + 1.4 * ((s - m) / R) ** 2, G = "paint #7f9089";
    block(G, a, c, 9, v0, v1, (s) => top(s) - 1.6, top); block(G, lift[0], lift[1], 9, v0, v1, (s) => top(s) - 2, top);
    // Cyrillus Johansson, who helped to shape it, died in 1959, so the arch is one smooth rib on each side without its lattice, and the towers are blank.
    for (const v of [v0 - 0.6, v1 + 0.6]) { block(G, a, c, (c - a) / 24, v - 0.5, v + 0.5, lo, hi); span(a, c, (c - a) / 12, (s, t, i) => { if (i && abs(lo(s) - top(s)) > 1.5) S.bar(G, P(s, v, lo(s) > top(s) ? lo(s) + 0.2 : hi(s) - 0.2), P(s, v, top(s) - 0.4), 0.45); }); }
    span(a, c, (c - a) / 12, (s, t, i) => { if (i && lo(s) > top(s) + 6.5) S.bar(G, P(s, v0 - 0.5, hi(s) - 0.5), P(s, v1 + 0.5, hi(s) - 0.5), 0.6); });
    for (const s of arch) upright(CONCRETE, s, (v0 + v1) / 2, 7, v1 - v0 + 4, [[low(s, 0), 0.6], [10, 0]]);
    for (const s of lift) for (const v of [v0 - 1.4, v1 + 1.4]) upright(b.color, s + (s === lift[0] ? -2.4 : 2.4), v, 4.8, 2.8, [[low(s, 0), 0.4], [top(s) + 10, 0]]);
  } else if (b.vaults) {
    const { v: [v0, v1], z } = main, [a, c] = b.vaults.map((t) => t * l.long), top = min(z(a), z((a + c) / 2)) - 0.9; vaulted(b.color, v0, v1, (s) => z(s) - 0.05, [[a, c, max(top - (c - a) / 3.2, 6.2), top]]); if (stone) for (const v of [v0 + 0.3, v1 - 0.3]) block(GRANITE, 0, l.long, 5, v - 0.3, v + 0.3, (s) => z(s) - 0.3, (s) => z(s) + 1.05);
  }

  if (old === "norrbro") { // 1797 and 1806, granite, by Carl Fredrik Adelcrantz and Erik Palmstedt
    const { v: [v0, v1], z } = main, n = b.arches3, holes = Array.from({ length: n }, (_, i) => { const pad = 1.2, w = (l.long - pad * 2 - 3 * (n - 1)) / n, a = pad + i * (w + 3); return [a, a + w, n > 1 ? 5.9 : 6.6, min(z(a + w / 2) - 0.75, 6.4 + w * 0.42)]; });
    vaulted(GRANITE, v0, v1, (s) => z(s) - 0.05, holes, { ring: "stone #8f887b" });
    for (let i = 1; i < n; i++) { const s = holes[i][0] - 1.5; for (const e of [-1, 1]) { const v = e < 0 ? v0 : v1; S.skin(GRANITE, [[low(s, v), 0.2], [z(s) - 1.6, 0], [z(s) - 0.9, -1.2]].map(([y, k]) => { const r = 1.7 + k, q = Array.from({ length: 7 }, (_, j) => P(s + e * r * cos((j / 6) * PI), v + e * max(0.02, r * 1.25 * sin((j / 6) * PI)), y)); return q; })); } }
    const posts = [0.7, ...holes.slice(1).map((h) => h[0] - 1.5), l.long - 0.7]; for (const v of [v0 + 0.3, v1 - 0.3]) balustrade(z, v, posts);
  }
  if (old === "arch") { // One flat arch of concrete and granite
    const { v: [v0, v1], z } = main; const a = 1.5, c = l.long - 1.5, m = (a + c) / 2, top = z(m) - 0.7, foot = max(5.7, top - (c - a) * 0.13); vaulted(b.color, v0, v1, (s) => z(s) - 0.05, [[a, c, foot, top]], { ring: "stone #8f887b" });
  }
  if (old === "vasa" || old === "skeppsholm") {
    const { v: [v0, v1], z } = main, n = old === "vasa" ? 7 : 5, W = 2.4, gap = (l.long - W * (n - 1)) / n, water = old === "vasa" ? 6 : 5.2, ribs = old === "vasa" ? [v0 + 0.3, v0 + 5, v0 + 10.2, v1 - 5, v1 - 0.3] : [v0 + 0.25, (v0 + v1) / 2, v1 - 0.25];
    block(b.color, 0, l.long, 5, v0, v1, (s) => z(s) - 0.75, (s) => z(s) - 0.09, [1]);
    for (let i = 0; i < n; i++) {
      const a = i * (gap + W), c = a + gap, m = (a + c) / 2, top = (s) => z(s) - 0.7, crown = top(m) - 0.35, foot = max(water + 0.35, crown - gap * 0.12), arc = (s) => foot + (crown - foot) * (1 - ((s - m) / (gap / 2)) ** 2);
      for (const [j, v] of ribs.entries()) { span(a, c, gap / 16, (s, t, k) => { S.bar(b.color, P(s, v, arc(s)), P(t, v, arc(t)), 0.35, 0.42); if (k && top(s) - arc(s) > 0.35) S.bar(b.color, P(s, v, arc(s)), P(s, v, top(s)), 0.13); if (j === 0 || j === ribs.length - 1) if (top(s) - arc(s) > 0.5 || top(t) - arc(t) > 0.5) { S.bar(b.color, P(s, v, arc(s)), P(t, v, top(t)), 0.08); S.bar(b.color, P(s, v, top(s)), P(t, v, arc(t)), 0.08); } }); }
      if (i + 1 < n) { const s = c + W / 2, wide = v1 - v0; S.skin(GRANITE, [[low(s, 0), 0.5], [foot - 0.1, 0.25], [foot, 0]].map(([y, k]) => [[-0.5, -0.42], [0, -0.56], [0.5, -0.42], [0.5, 0.42], [0, 0.56], [-0.5, 0.42]].map(([q, r]) => P(s + q * (W + k), (v0 + v1) / 2 + r * (wide + k), y)))); upright(GRANITE, s, (v0 + v1) / 2, W - 0.3, wide - 0.1, [[foot - 0.1, 0], [z(s) - 0.7, 0]]);
        for (const [v, e] of [[v0, 1], [v1, -1]]) {
          if (old === "vasa") { const f = v + e * 0.2, y = z(s); upright(GRANITE, s, f, 1.3, 0.9, [[foot, 0], [y + 1.35, 0]]); if (i % 2 === 0) { round8("paint #4d5a54", s, f, [[y + 1.35, 0.32], [y + 1.9, 0.16], [y + 5.6, 0.09], [y + 5.7, 0.2]], 8); for (const k of [-1, 0, 1]) { const o = s + k * 0.75, h = y + (k ? 5.3 : 6); S.bar("paint #4d5a54", P(s, f, y + 5.2), P(o, f, h), 0.07); round8(LAMP, o, f, [[h, 0.1], [h + 0.18, 0.24], [h + 0.5, 0.26]], 6); round8("paint #4d5a54", o, f, [[h + 0.5, 0.3], [h + 0.75, 0.04]], 6); } } }
        } }
    }
    if (old === "skeppsholm") { // The two gilded crowns in the middle, one on each railing
      const s = l.long / 2, y = z(s) + 0.1; for (const v of [v0 + 0.15, v1 - 0.15]) { upright("stone #6e6a63", s, v, 0.9, 0.7, [[y - 0.2, 0], [y + 1.1, 0]]); round8(GOLD, s, v, [[y + 1.1, 0.42], [y + 1.3, 0.46], [y + 1.32, 0.4]], 14); for (let k = 0; k < 8; k++) { const g = (k / 8) * 2 * PI, q = (r, h) => P(s + r * cos(g), v + r * sin(g), y + h); S.bar(GOLD, q(0.4, 1.3), q(0.52, 1.6), 0.08); S.bar(GOLD, q(0.52, 1.6), q(0.36, 1.86), 0.08); S.bar(GOLD, q(0.36, 1.86), q(0.03, 1.8), 0.08); } round8(GOLD, s, v, [[y + 1.8, 0.03], [y + 1.9, 0.13], [y + 2.02, 0.13], [y + 2.12, 0.03]], 8); S.bar(GOLD, P(s, v, y + 2.1), P(s, v, y + 2.4), 0.05); S.bar(GOLD, P(s - 0.1, v, y + 2.28), P(s + 0.1, v, y + 2.28), 0.05); } }
  }
  if (old === "swing") { // 1884, two riveted trusses that also are the railings
    const { v: [v0, v1], z } = main, a = l.long / 2 - 10.4, c = l.long / 2 + 10.4; block(b.color, 0, l.long, 5, v0, v1, (s) => z(s) - 0.8, (s) => z(s) - 0.09, [1]);
    for (const v of [v0 + 0.2, v1 - 0.2]) { for (const [y, h] of [[0.1, 0.2], [1.35, 0.16]]) block(b.color, a, c, 5, v - 0.15, v + 0.15, (s) => z(s) + y, (s) => z(s) + y + h); span(a, c, 1.3, (s, t) => { S.bar(b.color, P(s, v, z(s) + 0.2), P(t, v, z(t) + 1.4), 0.1); S.bar(b.color, P(s, v, z(s) + 1.4), P(t, v, z(t) + 0.2), 0.1); S.bar(b.color, P(s, v, z(s) + 0.2), P(s, v, z(s) + 1.4), 0.12); }); for (const [q, r] of [[0, a], [c, l.long]]) block(GRANITE, q, r, 4, v - 0.2, v + 0.2, (s) => z(s) - 0.1, (s) => z(s) + 1); }
    for (const [q, r] of [[0, a + 0.6], [c - 0.6, l.long]]) block(GRANITE, q, r, 4, v0 + 0.05, v1 - 0.05, (s) => low(s, 0), (s) => z(s) - 0.78);
  }

  const out = mkdtempSync(join(tmpdir(), "bridge-")), file = join(out, "model.glb"), data = glb(S), spot = (s) => { const { lat, lon } = p.from(l.spot(s).map((v) => v * 2)); return [lat, lon].map((n) => round(n * 1e7) / 1e7); };
  // The road's line runs along the middle of the deck, which can lie to one side of the bridge's line.
  const [v0, v1] = main.v, side = (s) => { const [x, y] = l.spot(s), [c, d] = l.way(s), v = (v0 + v1) / 2, { lat, lon } = p.from([(x - d * v) * 2, (y + c * v) * 2]); return [lat, lon].map((n) => round(n * 1e7) / 1e7); }, steps = max(4, ceil(l.long / 15)), line = Array.from({ length: steps + 1 }, (_, i) => { const s = (l.long * i) / steps; return [...side(s), round(main.z(s) * 100) / 100]; });
  try {
    writeFileSync(file, data);
    await addLandmark(folder, file, { id, name: b.name, building: b.building, at, by: "jgerell", license: "ODbL-1.0", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-bridges.mjs", open: true, ...(road && { road: { height, width: round((v1 - v0 + 0.4) * 10) / 10, ends: [side(0), side(l.long)], along: line } }), notes: `Drawn in code${old ? "" : " as simple shapes"}. The line is from OpenStreetMap. ${b.set ? "Heights are estimated from the published clearance." : "Heights are the map's own estimates."} Sources are in SOURCES.md.` }, console.log);
  } finally { rmSync(out, { recursive: true }); }
  let extra; if (b.light) {
    // Only about ten detailed models fit at once, and the old town's own landmarks need them. So these plain bridges have one light shape, with simple railings.
    const model = read(`models/${id}.json`); delete model.near; writeFileSync(`${folder}models/${id}.json`, JSON.stringify(model)); for (const end of ["", "-small"]) rmSync(`${folder}near/${id}${end}.bin`, { force: true });
    extra = shape(); for (const { v: [v0, v1], z, rail } of decks) for (const v of [v0 + 0.15, v1 - 0.15]) { const y = (s) => z(s) - (rail ? 0.75 : 0.07); span(0, l.long, 14, (s, t) => { for (const h of [0.6, 1.1]) extra.bar(STEEL, P(s, v, y(s) + h), P(t, v, y(t) + h), 0.09); }); span(0, l.long, 7, (s) => extra.bar(STEEL, P(s, v, y(s)), P(s, v, y(s) + 1.1), 0.1)); }
  }
  await saveFar(id, data, l.long > 400 ? 420 : l.long > 150 ? 220 : b.light ? 160 : 110, extra);
}

// Where the steel arch and the old lift span of Östra Årstabron are, as shares of its length from the south.
const ARCH = [0.12, 0.323], LIFT = [0.7, 0.74];

/** Moves the tracks, wires' masts and trains onto the bridges whose heights are set here, and takes away the map's own posts under every one of them. */
function rails() {
  const data = read("rails.json"), REACH = 130, own = Object.keys(BRIDGES).flatMap((id) => { const b = planOf(id); return b.decks.filter((d) => d.rail || id === "skanstullsbron").map((d) => ({ ...d, l: b.l, set: Boolean(d.list && (b.set)), id })); });
  const pieces = data.tracks.map(([k, ...f]) => [k, unpack(f)]);
  // How much each bridge lifts the tracks at its two ends, so they come down evenly beyond them.
  const on = (x, y, more = 0) => { for (const o of own) { const q = o.l.beside(x, y); if (q.s > -more && q.s < o.l.long + more && q.v > o.v[0] - 1 && q.v < o.v[1] + 1 && q.off < 60) return { o, ...q }; } };
  for (const o of own) o.ends = [0, o.l.long].map((s) => { const near = pieces.flatMap(([, line]) => line.flatMap((b, i) => { const a = line[i - 1]; if (!a) return []; const [A, B] = [a, b].map((q) => o.l.beside(q[0], q[1])); if ((A.s - s) * (B.s - s) > 0 || A.s === B.s || [A, B].some((q) => q.v < o.v[0] - 6 || q.v > o.v[1] + 6 || q.off > 90)) return []; return [a[2] + ((b[2] - a[2]) * (s - A.s)) / (B.s - A.s)]; })).sort((x, y) => x - y); return near.length ? o.z(s) - near[near.length >> 1] : 0; });
  const lifted = ([x, y, z]) => { const h = on(x, y, REACH); if (!h?.o.set) return [x, y, z]; const { o, s } = h; if (s >= 0 && s <= o.l.long) return [x, y, o.z(s)]; const d = s < 0 ? -s : s - o.l.long; return [x, y, z + o.ends[s < 0 ? 0 : 1] * (0.5 + 0.5 * cos((d / REACH) * PI))]; };
  const fine = (line) => line.flatMap((a, i) => { const b = line[i + 1]; if (!b) return [a]; const n = own.some((o) => o.set && [a, b].some((q) => { const h = o.l.beside(q[0], q[1]); return h.off < 60 && h.s > -REACH - 60 && h.s < o.l.long + REACH + 60; })) || own.some((o) => dist(a, o.l.spot(o.l.long / 2)) < o.l.long + 60) ? max(1, ceil(dist(a, b) / 9)) : 1; return Array.from({ length: n }, (_, k) => a.map((v, j) => v + ((b[j] - v) * k) / n)); });
  const tracks = []; for (const [kind, line] of pieces) {
    const all = fine(line).map(lifted); let part = [all[0]], was = null; const kindAt = (a, b) => { const h = on((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return !h ? kind : { 0: 4, 1: 5, 2: 4, 3: 5 }[kind] ?? kind; };
    for (let i = 1; i < all.length; i++) { const k = kindAt(all[i - 1], all[i]); if (was !== null && k !== was) { tracks.push([was, part]); part = [all[i - 1]]; } was = k; part.push(all[i]); } tracks.push([was ?? kind, part]);
  }
  const slim = (line) => line.filter((q, i) => { const a = line[i - 1], b = line[i + 1]; if (!a || !b) return true; const t = dist(a, q) / (dist(a, b) || 1), m = a.map((v, j) => v + (b[j] - v) * t); return hypot(...m.map((v, j) => v - q[j])) > 0.02; });
  data.tracks = tracks.filter(([, l]) => l.length > 1).map(([k, l]) => [k, ...pack(slim(l))]);
  for (const r of data.routes) r.line = pack(slim(fine(unpack(r.line)).map(lifted)));
  let at = [0, 0, 0]; const spots = [], turns = []; for (let i = 0; i < data.masts.length; i += 4) { at = at.map((v, j) => v + data.masts[i + j] / 10); spots.push(lifted(at)); turns.push(data.masts[i + 3]); } const packed = pack(spots); data.masts = turns.flatMap((t, i) => [...packed.slice(i * 3, i * 3 + 3), t]);
  writeFileSync(`${folder}rails.json`, JSON.stringify(data)); console.log(`Tracks lie on ${own.length} bridges, in ${data.tracks.length} pieces.`);
}

const names = process.argv.slice(2).filter((a) => !a.startsWith("--")), only = process.argv.includes("--rails");
if (!only) for (const id of names.length ? names : Object.keys(BRIDGES)) await draw(id);
if (only || !names.length) rails();
