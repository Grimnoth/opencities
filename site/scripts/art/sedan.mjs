// Draws five landmarks of Sedan as 3D models: the castle, Église Saint-Charles-Borromée, the town hall, the Dijonval and the station. From IGN's laser scan (LiDAR HD) and openly licensed photos.
//   node site/scripts/art/sedan.mjs            Add --draft to only save the .glb files
// Spots are [x, y] in half meters east and south of the scan's northwest corner. A roof is a list of faces. Each face is laid as a flat plane through what the scan saw inside it, and faces that share a corner meet there.
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const PLACE = join(dirname(fileURLToPath(import.meta.url)), "../../../places/fr/sedan"), { PI, cos, sin, min, max, hypot, abs } = Math;
const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd";
const NOTE = "Outlines and roofs were measured in IGN's laser scan. Windows, doors, ornaments and all colors are estimated from photos.", BY = "HackTechDev";
const WALL = "ashlar #a99a7c", OLD = "ashlar #7d766a", SLATE = "slate #555a64", LAWN = "lawn #728150", PATH = "stone #a99f8a", DARK = "paint #34363a", GLASS = "slate #7f929c";

/** The tools for one landmark. `box` is [south, west, north, east], read as W by H spots of half a meter, and `MID` is where the model stands. */
async function drawing(box, W, H, MID) {
const BOX = { s: box[0], w: box[1], n: box[2], e: box[3] };
const read = async (model) => {
  const b = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `IGNF_LIDAR-HD_${model}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`, STYLES: "", CRS: "EPSG:4326", BBOX: [BOX.s, BOX.w, BOX.n, BOX.e].join(), WIDTH: W, HEIGHT: H, FORMAT: "image/x-bil;bits=32" })}`);
  if (b.length !== W * H * 4) throw new Error("The heights came back in another form.");
  return (x, y) => b.readFloatLE((max(0, min(H - 1, Math.floor(y))) * W + max(0, min(W - 1, Math.floor(x)))) * 4);
};
const [top, bare] = await Promise.all([read("MNS"), read("MNT")]), FLOOR = bare(...MID);
const s = shape(), P = ([x, y], h) => [(x - MID[0]) / 2, h - FLOOR, (y - MID[1]) / 2], key = (p) => p.slice(0, 2).join();
const inside = ([x, y], ring) => { let yes = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) yes = !yes; } return yes; };
/** Counterclockwise seen from above, which is clockwise here because y runs south. */
const wind = (ring) => (ring.reduce((t, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return t + x * b - a * y; }, 0) > 0 ? [...ring].reverse() : ring);
const circle = (x, y, r, n = 24, from = 0, till = 360) => Array.from({ length: n }, (_, i) => { const a = ((from + ((till - from) * i) / (till - from < 360 ? n - 1 : n)) * PI) / 180; return [x + r * cos(a), y + r * sin(a)]; });

/** The plane through what the scan saw inside a ring. Chimneys, trees and edges are left out in three rounds. */
function plane(ring) {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), [x0, y0] = [xs, ys].map((l) => l.reduce((a, b) => a + b, 0) / l.length); let spots = [];
  for (let x = Math.floor(min(...xs)); x <= max(...xs); x++) for (let y = Math.floor(min(...ys)); y <= max(...ys); y++) {
    const q = [x + 0.5, y + 0.5]; if (!inside(q, ring)) continue;
    const near = ring.some(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length], l = hypot(c - a, d - b), t = max(0, min(1, ((q[0] - a) * (c - a) + (q[1] - b) * (d - b)) / l ** 2)); return hypot(q[0] - a - t * (c - a), q[1] - b - t * (d - b)) < 1.6; });
    if (!near) spots.push([q[0] - x0, q[1] - y0, top(...q)]);
  }
  if (spots.length < 6) return null;
  const mid = [...spots].sort((a, b) => a[2] - b[2])[spots.length >> 1][2]; let fit = [0, 0, mid], keep = 5;
  for (let round = 0; round < 4; round++, keep = max(0.5, keep / 2)) {
    const use = spots.filter(([x, y, h]) => abs(h - fit[0] * x - fit[1] * y - fit[2]) < keep); if (use.length < 6) break;
    const m = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; for (const [x, y, h] of use) { const v = [x, y, 1]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m[i][j] += v[i] * v[j]; m[i][3] += v[i] * h; } }
    for (let i = 0; i < 3; i++) { const k = m[i][i] || 1e-9; for (let j = i; j < 4; j++) m[i][j] /= k; for (let r = 0; r < 3; r++) if (r !== i) { const f = m[r][i]; for (let j = i; j < 4; j++) m[r][j] -= f * m[i][j]; } }
    fit = m.map((r) => r[3]);
  }
  return ([x, y]) => fit[0] * (x - x0) + fit[1] * (y - y0) + fit[2];
}

const drawn = [];
/** A solid: faces on top and upright walls below their outer edges. A corner can carry its own height as a third number. */
function solid(faces, { roof = SLATE, wall = WALL, down, lift = 0 } = {}) {
  const rings = faces.map(wind), seen = new Map();
  for (const ring of rings) { const fit = plane(ring); for (const p of ring) { const l = seen.get(key(p)) ?? seen.set(key(p), []).get(key(p)); if (p[2]) l.fixed = p[2]; else if (fit) l.push(fit(p)); } }
  const high = (p) => { const l = seen.get(key(p)); return (l.fixed ?? (l.length ? l.reduce((a, b) => a + b, 0) / l.length : top(...p))) + lift; };
  const edges = new Set(rings.flatMap((r) => r.map((p, i) => `${key(p)}>${key(r[(i + 1) % r.length])}`)));
  const foot = down ?? min(...rings.flat().flatMap(([x, y]) => [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].map(([a, b]) => bare(x + a, y + b)))) - 1;
  for (const r of rings) {
    // Every face here is convex or nearly so, so a fan from its middle covers it.
    const c = [r.reduce((t, p) => t + p[0], 0) / r.length, r.reduce((t, p) => t + p[1], 0) / r.length], ch = r.length > 4 ? r.reduce((t, p) => t + high(p), 0) / r.length : 0;
    if (r.length === 3) s.tri(roof, ...r.map((p) => P(p, high(p)))); else if (r.length === 4) s.quad(roof, ...r.map((p) => P(p, high(p)))); else r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.tri(roof, P(c, ch), P(p, high(p)), P(q, high(q))); });
    r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if (!edges.has(`${key(q)}>${key(p)}`)) s.quad(wall, P(p, foot), P(q, foot), P(q, high(q)), P(p, high(p))); });
    drawn.push([r, r.map(high)]);
  }
  return high;
}
/** Two rows of corners, joined into a strip of faces. */
const strip = (a, b) => a.slice(1).map((p, i) => [a[i], p, b[i + 1], b[i]]);
/** A cone, such as the slate cap of a turret. */
function cone(x, y, r, eave, tip, { base = eave, wall = WALL } = {}) {
  const ring = wind(circle(x, y, r)), over = wind(circle(x, y, r + 0.6)), P0 = P([x, y], tip);
  if (base < eave) ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; s.quad(wall, P(p, base), P(q, base), P(q, eave), P(p, eave)); });
  over.forEach((p, i) => { const q = over[(i + 1) % over.length]; s.tri(SLATE, P(p, eave), P(q, eave), P0); s.tri(SLATE, P(q, eave), P(p, eave), P([x, y], eave)); });
}
/** A stone wall along a line, from its foot to a little above the ground behind it. The map's ground needs a step of 2 m to climb, so the wall is thick enough to hide that slope. */
function rampart(line, { face = 3.6, thick = 6, over = 0.8, material = OLD } = {}) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / 12)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [d[1], -d[0]], at = (k, o) => [a[0] + (d[0] * l * k) / n + out[0] * o, a[1] + (d[1] * l * k) / n + out[1] * o];
    const levels = Array.from({ length: n + 1 }, (_, k) => { const low = min(...[3, 5, 7].map((o) => bare(...at(k, o)))), up = [3, 5, 7, 9].map((o) => bare(...at(k, -o))).sort((x, y) => x - y)[2]; return [low - 1, up + over]; });
    for (let k = 0; k < n; k++) {
      const [f0, h0] = levels[k], [f1, h1] = levels[k + 1]; if (min(h0 - f0, h1 - f1) < 4.5) continue;
      const [A, B, C, D] = [at(k, face), at(k + 1, face), at(k + 1, face - thick), at(k, face - thick)];
      s.quad(material, P(B, f1), P(A, f0), P(A, h0), P(B, h1)); s.quad(material, P(D, f0), P(C, f1), P(C, h1), P(D, h0)); s.quad(material, P(A, h0), P(D, h0), P(C, h1), P(B, h1));
      s.quad(material, P(A, f0), P(D, f0), P(D, h0), P(A, h0)); s.quad(material, P(C, f1), P(B, f1), P(B, h1), P(C, h1));
    }
  }
}
/** A dark opening on a wall that runs from a to b, `t` of the way along. The wall's outside is on the left of a to b, seen on the map with south down. */
function pane(a, b, t, w, z0, z1, { arch = false, material = DARK, out = 0.2 } = {}) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [d[1], -d[0]], c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], at = (k, h) => P([c[0] + d[0] * k + n[0] * out, c[1] + d[1] * k + n[1] * out], h);
  s.quad(material, at(w, z0), at(-w, z0), at(-w, z1), at(w, z1));
  if (arch) for (let i = 0; i < 8; i++) { const [p, q] = [(i * PI) / 8, ((i + 1) * PI) / 8]; s.tri(material, at(0, z1), at(-w * cos(p), z1 + (w / 2) * sin(p)), at(-w * cos(q), z1 + (w / 2) * sin(q))); }
}

/** Rows of openings along a wall from a to b: `n` of them, each half `w` wide, from z0 to z1 above the floor. */
const row = (a, b, n, w, z0, z1, o) => { for (let i = 0; i < n; i++) pane(a, b, (i + 0.5) / n, w, FLOOR + z0, FLOOR + z1, o); };
/** A cornice or a string course: a thin bar in front of a wall. */
const band = (a, b, z, h, material, out = 0.35) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * out, -(b[0] - a[0]) / l * out], q = [a[0] + n[0], a[1] + n[1]], r = [b[0] + n[0], b[1] + n[1]]; s.bar(material, P(q, FLOOR + z), P(r, FLOOR + z), 0.7, h); };
/** An upright prism on a ring, with a flat top. */
const prism = (ring, z0, z1, material, roof = material) => { const r = wind(ring); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.quad(material, P(p, FLOOR + z0), P(q, FLOOR + z0), P(q, FLOOR + z1), P(p, FLOOR + z1)); }); const c = [r.reduce((t, p) => t + p[0], 0) / r.length, r.reduce((t, p) => t + p[1], 0) / r.length]; r.forEach((p, i) => s.tri(roof, P(c, FLOOR + z1), P(p, FLOOR + z1), P(r[(i + 1) % r.length], FLOOR + z1))); };
/** Rings of one shape at growing heights, such as a slate dome: a list of [radius, height]. */
const dome = (x, y, list, material, n = 8, turn = 22.5) => s.skin(material, list.map(([r, z]) => wind(circle(x, y, r * 2, n, turn, turn + 360)).map((p) => P(p, FLOOR + z))));
/** Height above the floor, for corners that carry their own. */
const up = (x, y, z) => [x, y, FLOOR + z];
async function finish(o) {
  const miss = [];
  for (const [r, h] of drawn) for (const [a, b, c] of r.length === 3 ? [[0, 1, 2]] : r.length === 4 ? [[0, 1, 2], [0, 2, 3]] : []) {
    const [A, B, C] = [r[a], r[b], r[c]], det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]), xs = [A[0], B[0], C[0]], ys = [A[1], B[1], C[1]];
    for (let x = Math.floor(min(...xs)); x < max(...xs); x++) for (let y = Math.floor(min(...ys)); y < max(...ys); y++) { const p = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / det, q = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / det; if (p >= 0 && q >= 0 && p + q <= 1) miss.push(abs(p * h[a] + q * h[b] + (1 - p - q) * h[c] - top(x, y))); }
  }
  miss.sort((a, b) => a - b); console.log(`${o.name}: usually ${miss[miss.length >> 1].toFixed(2)} m from the scan, 9 in 10 within ${miss[Math.floor(miss.length * 0.9)].toFixed(2)} m.`);
  const file = join(tmpdir(), `sedan-${o.id}.glb`); writeFileSync(file, glb(s)); if (process.argv.includes("--draft")) return;
  await addLandmark(PLACE, file, { by: BY, at: [BOX.n - (MID[1] / H) * (BOX.n - BOX.s), BOX.w + (MID[0] / W) * (BOX.e - BOX.w)], source: SCAN, license: "ODbL-1.0", credit: "IGN, LiDAR HD", terrainFit: true, notes: NOTE, ...o }, console.log);
}
return { FLOOR, solid, strip, cone, rampart, pane, circle, row, band, prism, dome, up, finish };
}

{ // ==== The castle.
const { solid, strip, cone, rampart, pane, circle, finish } = await drawing([49.6998, 4.9455, 49.7042, 4.9528], 1051, 978, [540, 540]);
// ---- The bastion under the west side. The bare ground has a false slope here.
solid([[[332, 560], [413, 422], [425, 428], [420, 440], [438, 446], [430, 475], [411, 492], [405, 515]], [[332, 560], [405, 515], [424, 545], [452, 562], [430, 568], [406, 600]]], { roof: LAWN, wall: OLD, lift: 0.7 });

// ---- The terraces on top of the great ramparts, from the northern tip clockwise.
const EAST_OUT = [[566, 299], [579, 306], [590, 329], [607, 355], [623, 377], [640, 400], [648, 425], [655, 452], [662, 472]], EAST_IN = [[556, 310], [571, 372], [583, 370], [593, 381], [615, 400], [623, 413], [630, 440], [638, 470], [637, 480]];
solid(strip(EAST_OUT, EAST_IN), { roof: LAWN });
solid([[[662, 472], [668, 478], [684, 512], [650, 519], [637, 512], [637, 480]], [[684, 512], [700, 540], [697, 552], [686, 547], [650, 519]]], { roof: LAWN });
solid([[[668, 478], [686, 476], [703, 520], [700, 540], [684, 512]]].map((r) => r.map(([x, y]) => [x, y, 189.5])), { roof: LAWN });
solid([[[566, 299], [556, 310], [548, 335], [571, 372]], [[548, 335], [529, 372], [560, 400], [571, 372]], [[529, 372], [505, 432], [521, 455], [560, 400]], [[505, 432], [485, 465], [500, 476], [521, 455]]], { roof: LAWN });
solid([[[485, 465], [470, 469], [477, 479], [482, 483], [500, 476]], [[470, 469], [428, 478], [431, 491], [477, 479]], [[428, 478], [418, 484], [414, 503], [430, 502], [431, 491]]], { roof: PATH });
// The lower terrace inside, with the round tower of the oldest castle under it.
solid([[[431, 491], [477, 479], [482, 483], [500, 484], [497, 500], [478, 520], [468, 524], [450, 515], [430, 502]]], { roof: PATH });

// ---- The curved west wing, the two round towers and the tower that turns the corner.
const WEST_OUT = [[414, 503], [414, 512], [418, 521], [424, 532], [432, 541], [443, 550], [462, 565]], WEST_TOP = [[421, 505], [425, 513], [431, 521], [438, 528], [446, 536], [456, 546], [477, 567]], WEST_IN = [[431, 502], [434, 508], [441, 514], [449, 522], [458, 531], [477, 550], [486, 558]];
solid([...strip(WEST_OUT, WEST_TOP), ...strip(WEST_TOP, WEST_IN), [WEST_OUT[0], WEST_TOP[0], WEST_IN[0]]]);
{ const ring = [[462, 565], ...circle(473, 580, 12.5, 14, 195, 10).map((p) => [+p[0].toFixed(1), +p[1].toFixed(1)]), [485, 572]], tip = [478, 572, 189.3]; solid(ring.slice(1).map((p, i) => [[...ring[i], 184.6], [...p, 184.6], tip])); cone(476, 577, 3.2, 187.4, 190.4, { base: 186 }); }
solid([...strip([[484, 584], [494, 589], [505, 592]], [[479, 568], [492, 577], [505, 585]]), ...strip([[479, 568], [492, 577], [505, 585]], [[486, 558], [494, 566], [504, 574]])]);
{ const ring = [[504, 574], [505, 597], [513, 600], [525, 601], [528, 592], [541, 574], [530, 570], [519, 557]], tip = [519, 581, 191.4]; solid(ring.map((p, i) => [p, ring[(i + 1) % ring.length], tip])); }
cone(519, 582, 6.2, 189.5, 197.5, { base: 184 });

// ---- The wing into the courtyard, and the long south wing with its turret.
solid([[[518, 557], [546, 537], [551, 549], [528, 566]], [[528, 566], [551, 549], [559, 559], [540, 573]], [[518, 557], [528, 566], [540, 573], [528, 571]]]);
const LONG = { out: [[525, 599], [574, 647], [583, 652]], ridge: [[526, 578], [588, 643], [591, 646]], in: [[541, 573], [598, 634], [598, 634]] };
solid([[LONG.out[0], LONG.out[1], LONG.ridge[1], LONG.ridge[0]], [LONG.ridge[0], LONG.ridge[1], LONG.in[1], LONG.in[0]], [LONG.out[1], [583, 651], LONG.ridge[1]], [[583, 651], LONG.in[1], LONG.ridge[1]]]);
cone(580.5, 647, 4.6, 187.6, 195.6, { base: 178.5 });

// ---- The twin towers in the south, the southeast curtain with its three steps, and the round tower in the east.
const TWINS = [[591, 648], [591, 660], ...circle(602, 660, 10.5, 9, 165, 15), [616, 655], ...circle(627, 648, 11, 9, 140, -20), [637, 640]].map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]);
solid([[...TWINS, [622, 638], [604, 647]]], { roof: LAWN });
const CURTAIN = [[[604, 647], [612, 636], [650, 607], [672, 580], [700, 555]], [[622, 638], [630, 630], [660, 603], [684, 580], [704, 562]], [[637, 640], [656, 624], [676, 600], [690, 584], [702, 575]]];
solid(strip(CURTAIN[0], CURTAIN[1]), { roof: LAWN }); solid(strip(CURTAIN[1], CURTAIN[2]), { roof: LAWN });
solid(strip([[599, 635], [612, 622], [645, 602], [665, 583], [664, 572]], [[604, 647], [612, 636], [650, 607], [672, 580], [676, 562]]), { roof: PATH });
solid([[[676, 562], [686, 547], [697, 552], [700, 555], [672, 580]]], { roof: LAWN });
solid([circle(706, 558, 18, 32)], { roof: LAWN, lift: 0.3 });

// ---- The east side of the courtyard: the tall wing along the rampart, its pavilion, the wing behind it and the hotel's lower roof.
const TALL = { out: [[595, 379], [609, 396], [622, 412], [630, 440], [638, 470], [636, 513]], ridge: [[590, 387], [601, 402], [611, 418], [618, 442], [626, 472], [625, 512]], in: [[583, 397], [593, 409], [601, 422], [607, 445], [613, 474], [613, 518]] };
solid([...strip(TALL.out, TALL.ridge), ...strip(TALL.ridge, TALL.in), [TALL.out.at(-1), TALL.ridge.at(-1), TALL.in.at(-1)], [TALL.out[0], TALL.ridge[0], TALL.in[0]]]);
solid([[[573, 376], [584, 371], [593, 382], [588, 380], [577, 374]], [[571, 378], [577, 374], [586, 385], [581, 390]], [[577, 374], [584, 371], [593, 383], [586, 385]]]);
solid([[[570, 393], [577, 387], [584, 392], [583, 403], [578, 406]]]);
solid([[[636, 512], [687, 547], [673, 549], [660, 540], [636, 521]], [[636, 521], [660, 540], [646, 548], [645, 532], [628, 526]], [[660, 540], [673, 549], [673, 564], [646, 548]], [[673, 549], [687, 547], [673, 564]]]);
solid([[[592, 535], [611, 535], [611, 569], [592, 569]], [[611, 535], [630, 538], [630, 569], [611, 569]]], { roof: GLASS });
solid([[[630, 540], [645, 541], [646, 549], [673, 564], [665, 573], [648, 571], [630, 568]]], { roof: "metal #8c9095" });
solid([[[572, 398], [584, 408], [536, 479], [519, 466]]]);
// The old chapel in the courtyard.
solid([[[485, 535], [492, 543], [508, 531], [500, 518]]].map((r) => r.map(([x, y]) => [x, y, 177])), { roof: PATH });

// ---- The bastions around it: the outline on OpenStreetMap, from the southwest corner on, wherever the ground falls away outside.
rampart([[332, 560], [413, 422]].reverse()); rampart([[332, 560], [406, 600], [430, 568], [604, 705], [588, 740], [641, 801], [700, 676], [672, 660], [720, 575], [750, 577], [782, 593], [800, 583], [850, 560]].reverse());
rampart([[662, 471], [712, 460], [747, 390], [800, 418], [845, 446]]); rampart([[593, 316], [633, 298], [565, 128]].reverse()); rampart([[552, 302], [512, 276], [515, 243], [498, 233], [505, 160], [565, 128]]);

// ---- Openings, by eye from photos: a row of windows under the long roof, slits below, and the great arch between the twin towers.
for (let i = 0; i < 7; i++) pane(LONG.out[1], LONG.out[0], 0.12 + i * 0.125, 0.9, 183.6, 185.2); for (const t of [0.2, 0.47, 0.66, 0.88]) pane(LONG.out[1], LONG.out[0], t, 0.6, 180, 180.8);
for (let i = 1; i < WEST_OUT.length; i++) { const n = i === 6 ? 3 : 1; for (let k = 0; k < n; k++) pane(WEST_OUT[i], WEST_OUT[i - 1], (k + 0.5) / n, 0.8, 182, 183.6); }
for (let i = 0; i < 5; i++) for (const z of [175, 180]) pane(TALL.in[i], TALL.in[i + 1], 0.5, 1.3, z, z + 2.4), pane(TALL.in[i], TALL.in[i + 1], 0.15, 1.3, z, z + 2.4);
for (let i = 0; i < 9; i++) for (const z of [175, 180]) pane([541, 573], [598, 634], 0.08 + i * 0.105, 1.2, z, z + 2.2);
pane([619, 657], [612, 662], 0.5, 4.2, 172, 179, { arch: true, out: 1.4 });
for (const [a, b] of [[[478, 592], [471, 592.5]], [[608, 669.5], [600, 670.5]], [[634, 657], [628, 659]]]) pane(a, b, 0.5, 0.6, 179, 180.6, { out: 0.6 });

await finish({ building: "w91317950", id: "chateau-fort", name: "Château fort de Sedan", hollow: true, replaces: ["w91309777", "w91319109", "w91316035", "w91318418"],
  notes: "Outlines, roofs and terraces were measured in IGN's laser scan. The bastion walls follow OpenStreetMap and stand where the scan's ground drops. Windows, the arch between the twin towers, the tips of the turrets and all colors are estimated from photos. The vaulted entrance is left out." });
}

{ // ==== Église Saint-Charles-Borromée. `at` counts half meters along the ridge toward the front, and across it toward the northeast.
const { solid, pane, circle, row, band, prism, dome, cone, up, FLOOR, finish } = await drawing([49.700607302158275, 4.94614207147814, 49.70136269784173, 4.94730792852186], 168, 168, [85, 84]);
const at = (u, v) => [57 + 0.643 * u + 0.766 * v, 53 + 0.766 * u - 0.643 * v], stone = { wall: "ashlar #c3b28c", roof: SLATE }, rough = { wall: "ashlar #a08a62", roof: SLATE }, ZINC = "metal #a3a9ad", DOOR = "paint #9a4327", TRIM = "stone #cfc09d", GRID = "paint #3b3f46";
// The choir: a fan of slate around the end of the ridge, over low chapels.
const tip = up(57, 53, 24.4), fan = [at(6, 17), [67, 36], [55, 30], [35, 47], [35, 57], [41, 67], at(6, -17)]; solid(fan.slice(1).map((p, i) => [fan[i], p, tip]), rough);
for (const k of [1, -1]) {
  solid([[at(0, 0), at(40, 0), at(40, 13 * k), at(3, 13 * k)], [at(3, 13 * k), at(40, 13 * k), at(40, 17 * k), at(6, 17 * k)]], rough); solid([[at(6, 16 * k), at(40, 16 * k), at(40, 24 * k), at(6, 24 * k)]], { ...rough, roof: ZINC });
  solid([[at(40, 0), at(88, 0), at(88, 13 * k), at(40, 13 * k)], [at(40, 13 * k), at(88, 13 * k), at(88, 23 * k), at(40, 23 * k)]], rough);
  const side = k > 0 ? [at(40, 23), at(86, 23)] : [at(86, -23), at(40, -23)]; row(...side, 4, 1.25, 3, 7.6, { arch: true, material: GRID }); band(...side, 10.2, 0.5, TRIM);
}
// The front between the towers, its pediment, and the slate box with the clock and the lantern.
const F = 101.5, [L, R] = [at(F, 8.5), at(F, -8.5)]; prism([at(86, 8.5), L, R, at(86, -8.5)], -1, 18.6, stone.wall);
solid([[at(86, 0), up(...at(F, 0), 22.6), up(...L, 18.6), at(86, 8.5)], [at(86, 0), at(86, -8.5), up(...R, 18.6), up(...at(F, 0), 22.6)]].map((r, i) => r.map((p) => p.length === 3 ? p : up(...p, p[0] === at(86, 0)[0] && p[1] === at(86, 0)[1] ? 22.6 : 18.6))), stone);
prism([at(92, 3.4), at(98.5, 3.4), at(98.5, -3.4), at(92, -3.4)], 18, 24.4, SLATE); for (const a of [0, 90, 180, 270]) { const q = ((a + 45) * PI) / 180, c = at(95.2, 0); prism(circle(c[0] + 2 * cos(q), c[1] + 2 * sin(q), 0.45, 6), 24.4, 26.2, SLATE); } dome(...at(95.2, 0), [[1.4, 26.2], [1.25, 26.8], [0.6, 27.4], [0.12, 27.7], [0.05, 29]], SLATE);
pane(at(98.5, 3.4), at(98.5, -3.4), 0.5, 0.75, FLOOR + 22, FLOOR + 23.5, { material: "paint #d9c89a" });
{ const c = (h, w, z0, z1, o) => pane(L, R, h, w, FLOOR + z0, FLOOR + z1, o); c(0.5, 1.35, 0.6, 5.2, { material: DOOR }); c(0.5, 1.35, 5.2, 5.4, { arch: true, material: GRID }); for (let i = -4; i <= 4; i++) { const h = 0.42, z = 12.8 + i * h; c(0.5, Math.sqrt(max(0.02, 1.9 ** 2 - (i * h) ** 2)), z - h / 2, z + h / 2, { material: "paint #4a3836" }); } }
for (const [z, h] of [[8.6, 0.4], [18.5, 0.6]]) band(L, R, z, h, TRIM);
// Two towers: square stone to 26 m, an eight-sided slate belfry, and a dome with a ball.
for (const [v0, v1] of [[24.5, 8.5], [-8.5, -24.5]]) {
  const c = at(94.3, (v0 + v1) / 2), r = [at(86, v0), at(102.5, v0), at(102.5, v1), at(86, v1)]; prism(r, -1, 26, stone.wall, SLATE);
  const faces = [[r[1], r[2]], [r[0], r[1]], [r[2], r[3]], [r[3], r[0]]]; for (const [a, b] of faces) { for (const [z, h] of [[17.4, 0.5], [26, 0.6]]) band(a, b, z, h, TRIM); row(a, b, 1, 1.15, 19, 23, { arch: true, material: "paint #3a3431" }); }
  const [a, b] = faces[0]; band(a, b, 8.6, 0.4, TRIM); row(a, b, 1, 0.95, 0.6, 3.6, { material: DOOR }); row(a, b, 1, 0.95, 3.7, 4.4, { arch: true, material: GRID }); row(a, b, 1, 0.95, 11, 15, { material: GRID });
  dome(...c, [[3.9, 26.2], [3.3, 27.2], [3.1, 27.4], [3.1, 32.6], [3.5, 32.8], [3.4, 33.3], [2.9, 34.8], [1.8, 35.9], [0.5, 36.5], [0.15, 37.4]], SLATE); dome(...c, [[0.1, 37.2], [0.45, 37.6], [0.45, 38], [0.1, 38.4], [0.05, 40]], "gold #b08d3c");
  for (let i = 0; i < 4; i++) { const q = (i * PI) / 2, p = [c[0] + 5.85 * cos(q) - 2 * sin(q), c[1] + 5.85 * sin(q) + 2 * cos(q)], o = [c[0] + 5.85 * cos(q) + 2 * sin(q), c[1] + 5.85 * sin(q) - 2 * cos(q)]; row(o, p, 1, 0.7, 28.2, 31, { arch: true, material: "paint #24262a" }); }
}
await finish({ building: "w91308071", id: "eglise-saint-charles-borromee", name: "Église Saint-Charles-Borromée" });
}

{ // ==== The town hall on Place Turenne.
const { solid, row, band, prism, circle, up, finish } = await drawing([49.70319120143885, 4.942945380985427, 49.70369479856115, 4.943722619014573], 112, 112, [55, 68]);
const how = { wall: "ashlar #bfa777", roof: SLATE }, TRIM = "stone #d8bd85", GRID = "paint #5a6066", [A, B, C, D] = [[28, 66], [71, 48.5], [83, 77.5], [40, 95]], [r1, r2] = [[45, 77], [66, 68]], rear = [46, 50], join = [54, 72];
solid([[A, D, r1], [D, C, r2, r1], [C, B, r2], [B, A, r1, r2]], how); solid([[[31, 45], [53, 36.5], rear], [[31, 45], rear, join, [40, 66]], [[53, 36.5], [63, 56], join, rear]], how);
solid([[[37, 17], [44, 19], [49, 24], [56, 41], [47, 39]]], { ...how, roof: "metal #8c9095" });
// The front, a step ahead of the rest, under its pediment.
const on = (t, o = 0) => [D[0] + (C[0] - D[0]) * t + 0.38 * o, D[1] + (C[1] - D[1]) * t - 0 + 0.92 * o], [P0, P1] = [on(0.26, 2), on(0.76, 2)], peak = up(...on(0.51, 2), 17.6); prism([on(0.26, -2), P0, P1, on(0.76, -2)], -1, 14, how.wall);
solid([[up(...P0, 14.2), peak, up(...on(0.51, -20), 17.6), up(...on(0.26, -14), 14.2)], [peak, up(...P1, 14.2), up(...on(0.76, -14), 14.2), up(...on(0.51, -20), 17.6)]], how);
const walls = [[C, D], [D, A], [B, C], [P1, P0]];
for (const [a, b] of walls) { band(a, b, 13.9, 0.6, TRIM); band(a, b, 6.6, 0.4, TRIM); }
row(P1, P0, 3, 1.35, 0.2, 3.9, { arch: true }); row(P1, P0, 3, 1.25, 7.8, 10.6, { arch: true, material: GRID });
for (const [a, b] of [[C, on(0.76)], [on(0.26), D]]) { row(a, b, 1, 0.75, 1, 3.4, { material: GRID }); row(a, b, 1, 0.7, 4.4, 5, { arch: true, material: GRID }); row(a, b, 1, 0.75, 7.8, 10, { material: GRID }); row(a, b, 1, 0.65, 11.2, 11.9, { arch: true, material: GRID }); }
for (const [a, b] of [[D, A], [B, C]]) for (const z of [1, 7.8]) row(a, b, 4, 0.7, z, z + 2.6, { material: GRID });
prism(circle(...on(0.51, -1), 1.3, 8), 17, 18.8, "stone #8a8d90");
await finish({ building: "w91316938", id: "hotel-de-ville", name: "Hôtel de Ville", notes: `${NOTE} The carvings, the clock and the flags are left out.` });
}

{ // ==== The Dijonval, the old royal cloth manufacture around its long court.
const { solid, strip, row, band, prism, dome, circle, cone, up, FLOOR, finish } = await drawing([49.70534244604317, 4.937969486467731, 49.70645755395683, 4.93969051353227], 248, 248, [110, 120]);
const VIOLET = "slate #5d5359", how = { wall: "ashlar #c0b192", roof: VIOLET }, TRIM = "stone #dbc89c", GRID = "paint #6b7076";
const N = [95, 57], E = [190, 143], S = [172, 157], W = [82, 70], [r1, r2] = [[95, 70], [178, 145]]; solid([[N, E, r2, r1], [r1, r2, S, [161, 142.5], [96, 85], W], [N, r1, W], [E, S, r2]], how);
// The two quarter rounds, and the long wings from them.
solid(strip([[82, 70], [81, 79], [77, 91], [78, 103]], [[90, 77], [86, 83], [84, 92], [87, 101]]).concat(strip([[90, 77], [86, 83], [84, 92], [87, 101]], [[96, 86], [92, 90], [91, 96], [95, 101]])), how);
solid(strip([[161, 143], [156, 147], [150, 147], [142, 146]], [[168, 150], [160, 154], [150, 155], [141, 154]]).concat(strip([[168, 150], [160, 154], [150, 155], [141, 154]], [[173, 157], [163, 161], [152, 162], [145, 162]])), how);
const west = [[78, 103], [-7, 194]], westIn = [[95, 101], [7, 199]], east = [[142, 146], [48, 238]], eastOut = [[145, 162], [54, 249]];
solid([[west[0], west[1], [0, 197], [86, 102]], [[86, 102], [0, 197], westIn[1], westIn[0]]], how); solid([[east[0], east[1], [51, 243], [143, 154]], [[143, 154], [51, 243], eastOut[1], eastOut[0]]], how);
// The middle: a pediment to the court, and the bell turret over the ridge.
const [p, q] = [[119.5, 104], [133.5, 116.5]], peak = up(126.5, 110.2, 18.8); solid([[up(...p, 14.6), peak, up(134, 102, 18.8), up(124, 99, 14.6)], [peak, up(...q, 14.6), up(138, 112, 14.6), up(134, 102, 18.8)]], how);
{ const c = [137, 105]; prism([[-3, -2.6], [2.8, -2.6 + 5.4], [0.2, 5.6], [-5.6, 0.2]].map(([a, b]) => [c[0] + a + 1.4, c[1] + b - 1.4]), 17, 21.6, VIOLET); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + 0.1; prism(circle(c[0] + 2 * cos(a), c[1] + 2 * sin(a), 0.4, 6), 21.6, 24, "paint #8a9096"); } dome(...c, [[1.5, 24], [1.2, 24.8], [0.5, 25.6], [0.2, 27], [0.05, 30]], VIOLET); }
// Windows: three floors in the middle, two in the wings.
const court = [[161, 142.5], [96, 85]], street = [N, E]; for (const z of [1, 5.4, 9.8]) { row(...court, 15, 0.65, z, z + 2.2, { material: GRID }); row(...street, 23, 0.65, z, z + 2.2, { material: GRID }); }
for (const [a, b, n] of [[westIn[0], westIn[1], 26], [west[1], west[0], 26], [east[1], east[0], 26], [eastOut[0], eastOut[1], 26]]) { for (const z of [0.9, 4.9]) row(a, b, n, 0.6, z, z + 2.2, { material: GRID }); band(a, b, 4.2, 0.3, TRIM, 0.1); }
row(q, p, 1, 1.4, 0.2, 2.8, { arch: true, out: 1 }); band(...court, 14.2, 0.5, TRIM); band(...street, 14.2, 0.5, TRIM);
await finish({ building: "w91320005", id: "dijonval", name: "Le Dijonval", hollow: true });
}

{ // ==== The station. The square is on the northeast, and the tracks on the southwest.
const { solid, row, band, prism, pane, up, FLOOR, finish } = await drawing([49.69436043165467, 4.929467244968771, 49.69543956834532, 4.9311327550312285], 240, 240, [127, 92]);
const how = { wall: "ashlar #cbbfa5", roof: SLATE }, TRIM = "stone #d9cfb8", GRID = "paint #dfe1de", BLUE = "metal #6f8796", [A, B, C, D] = [[99, 91], [119, 63], [157, 91], [136, 118]], [r1, r2] = [[117, 81], [139, 97]];
solid([[A, B, r1], [B, C, r2, r1], [C, D, r2], [D, A, r1, r2]], how);
solid([[[47, 54], [60, 35], [62, 50]], [[60, 35], [113, 71], [106, 81], [62, 50]], [[62, 50], [106, 81], [100, 91], [47, 54]]], how); solid([[[149, 95], [209, 136], [188, 136], [143, 105]], [[143, 105], [188, 136], [196, 156], [136, 115]], [[209, 136], [196, 156], [188, 136]]], how);
// The canopy along the first track.
solid([[[47, 55], [195, 157], [189, 164], [41, 62]]].map((r) => r.map(([x, y]) => up(x, y, 4.9))), { roof: BLUE, wall: BLUE, down: FLOOR + 4.4 }); for (let i = 0; i <= 10; i++) { const [x, y] = [42 + i * 14.6, 61.5 + i * 10.1]; prism([[x, y], [x + 0.5, y], [x + 0.5, y + 0.5], [x, y + 0.5]], -0.5, 4.5, "metal #4f7f9c"); }
const front = [B, C], back = [D, A]; for (const [a, b] of [front, back, [A, B], [C, D]]) { band(a, b, 12.9, 0.7, TRIM); band(a, b, 6.4, 0.4, TRIM); }
row(...front, 5, 1.2, 0.3, 3.8, { arch: true, material: GRID }); row(...front, 5, 0.75, 8, 10.8); row(...back, 5, 1.2, 0.3, 3.4, { material: GRID }); row(...back, 5, 0.75, 8, 10.8);
for (const [a, b] of [[[60, 35], [113, 71]], [[149, 95], [209, 136]]]) { row(a, b, 6, 1.15, 0.4, 3.8, { arch: true, material: GRID }); band(a, b, 7.2, 0.5, TRIM); }
for (const [a, b] of [[[100, 91], [47, 54]], [[196, 156], [136, 115]]]) row(a, b, 6, 1.15, 0.3, 3.4, { material: GRID });
{ const m = [138, 77]; prism([[133.5, 75.5], [136, 72], [142.5, 76.7], [140, 80.2]], 12.8, 16.6, "stone #d9cfb8", SLATE); pane([136, 72], [142.5, 76.7], 0.5, 0.7, FLOOR + 14.2, FLOOR + 15.6, { material: "paint #ecebe4" }); void m; }
for (const [x, y] of [[104, 87], [116, 67], [153, 92], [139, 111]]) prism([[x - 1, y - 1], [x + 1, y - 1], [x + 1, y + 1], [x - 1, y + 1]], 12, 18, "brick #9b6a52");
await finish({ building: "w531733184", id: "gare", name: "Gare de Sedan", notes: `${NOTE} The station's sign is left out.` });
}

if (!process.argv.includes("--draft")) {
  // The command credits the drawings' own license. The scan's is another one.
  const own = join(PLACE, "place.json"), place = JSON.parse(readFileSync(own, "utf8"));
  for (const q of place.sources) if (q.url === SCAN) Object.assign(q, { license: "Licence Ouverte 2.0", used: "Shapes of roofs, and the landmarks" });
  writeFileSync(own, `${JSON.stringify(place, null, 2)}\n`);
}
