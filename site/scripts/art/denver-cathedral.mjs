// The Cathedral Basilica of the Immaculate Conception in Denver: two open bell towers with stone spires, a rose window over three deep doors, and a green tile roof in the shape of a cross.
//   BY=your-github-username node site/scripts/art/denver-cathedral.mjs places/us/denver
// Run it again after `npm run new`. With `--save file.glb` it only writes the drawing, to look at.
// Every wall, ledge, roof, turret and pinnacle stands where the 2020 laser scan of the US Geological Survey has it (CO_DRCOG_2_2020, public domain). Its last points on the spires are at 61.7 m, so their tips follow the published 210 feet: https://npgallery.nps.gov/GetAsset/6cbb7d20-84f1-4975-8d7c-5bf675120c6a
// Drawn after openly licensed photos on Wikimedia Commons (listed in places/us/denver/SOURCES.md), at likely sizes: doors, tracery, arcades, crockets and colors. The low rooms around the altar can't be seen well in any of them, so their windows are estimated.
// x runs east from the middle of the nave, y north, and z up from the street in front.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { lathe, ngon, pinnacle, tracery } from "./college-kit.mjs";
import { hood } from "./church-kit.mjs";
import { around, box, london, mix, moved, side } from "./london-kit.mjs";
import { bow } from "./masonry.mjs";

const { PI, abs, cos, sin, sign } = Math;
const AT = [39.740412, -104.981972];
const S = { wall: "ashlar #b9af9d", trim: "stone #c4baa8", shade: "stone #8d8575", roof: "tile #6f9156", flat: "lead #8b8c88", glass: "glass #38424a", door: "metal #8a6a33", dark: "stone #4b473f", iron: "metal #2c2e30" };

/** A pointed opening, with tracery and a stone lip. */
const lancet = (d, f, u, { w, y, h, rise = w * 0.85, lights = 2, deep = 0.5, transom = 0, wheel = true, lip = 0.16 }) => ({ u0: u - w / 2, u1: u + w / 2, y0: y, y1: y + h, deep, arch: true, rise, side: S.trim, fill: tracery(d, f, { lights, m: S.trim, glass: S.glass, transom, wheel, bar: 0.15 }), lip });
const cut = (d, f, a, b, y0, y1, holes = []) => {
  d.k.wall(S.wall, f, a, b, y0, y1, 0, holes);
  for (const h of holes) if (h.lip) { hood(d, f, (h.u0 + h.u1) / 2, h.y1, (h.u1 - h.u0) / 2, h.rise, S.trim, h.lip, 0.16); d.k.block(S.trim, f, h.u0 - 0.15, h.u1 + 0.15, h.y0 - 0.25, h.y0, 0, 0.16); }
};
/** A row of small pointed arches on shafts, standing on a wall. */
function arcade(d, f, a, b, y0, y1, n, out = 0.22) {
  const { k } = d, step = (b - a) / n, r = step / 2 - 0.07, rise = r * 1.35, spring = y1 - rise - 0.12;
  k.pane(S.shade, f, a, b, y0, y1, 0.02);
  for (let i = 0; i <= n; i++) k.block(S.trim, f, a + step * i - 0.07, a + step * i + 0.07, y0, spring, 0, out);
  for (let i = 0; i < n; i++) { const c = a + step * (i + 0.5); for (let j = 0; j < 6; j++) { const [p, q] = [j, j + 1].map((t) => { const [x, y] = bow(r, rise, t / 6); return [c + x, spring + y]; }); k.s.quad(S.trim, f.at(...p, out), f.at(...q, out), f.at(q[0], y1, out), f.at(p[0], y1, out)); } }
  for (let i = 0; i <= n; i++) k.pane(S.trim, f, a + step * i - 0.07, a + step * i + 0.07, spring, y1, out);
  k.s.quad(S.trim, f.at(a, y1, out), f.at(b, y1, out), f.at(b, y1, 0), f.at(a, y1, 0));
}
/** The open stone railing along a roof edge, on a carved ledge. */
function railing(d, f, a, b, z, high = 1.3) {
  d.run(S.trim, f, a, b, [[0, z - 0.75], [0.12, z - 0.7], [0.16, z - 0.35], [0.42, z - 0.12], [0.42, z], [-0.3, z + 0.02]]);
  d.curb(S.trim, f, a, b, z, z + 0.16, -0.05, 0.28); d.curb(S.trim, f, a, b, z + high - 0.3, z + high, -0.07, 0.32);
  const n = Math.max(1, Math.round((b - a) / 0.42)); for (let i = 0; i <= n; i++) { const u = mix(a + 0.07, b - 0.07, i / n); d.curb(S.trim, f, u - 0.07, u + 0.07, z + 0.16, z + high - 0.3, 0.02, 0.2); }
}
/** Small leaves up the edge of a spire. */
const crockets = (d, [x0, y0, z0], [x1, y1, z1], n, size) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, q = size * mix(1, 0.6, t), x = mix(x0, x1, t), y = mix(y0, y1, t), z = mix(z0, z1, t); d.k.square(S.trim, x, y, [[q * 0.35, z - q * 0.5], [q * 0.6, z + q * 0.1], [q * 0.2, z + q * 0.55]]); } };
const cross = (d, x, y, z, h) => { d.box(S.trim, x - 0.12, x + 0.12, y - 0.1, y + 0.1, z, z + h); d.box(S.trim, x - h * 0.27, x + h * 0.27, y - 0.09, y + 0.09, z + h * 0.55, z + h * 0.55 + 0.24); };

/** A pair of buttresses at one end of a tower's side. Each step is [top, how far it stands out], and slopes back to the next. */
function pier(d, f, u, w, steps, foot = -1.5) {
  const { k } = d; let y = foot;
  steps.forEach(([top, out], i) => {
    const next = steps[i + 1]?.[1] ?? 0, up = top + (out - next) * 1.5;
    k.block(S.wall, f, u - w / 2, u + w / 2, y, top, -0.05, out);
    k.s.quad(S.trim, f.at(u - w / 2 - 0.06, top - 0.05, out + 0.1), f.at(u + w / 2 + 0.06, top - 0.05, out + 0.1), f.at(u + w / 2 + 0.06, up, next), f.at(u - w / 2 - 0.06, up, next));
    k.block(S.trim, f, u - w / 2 - 0.06, u + w / 2 + 0.06, top - 0.25, top - 0.05, 0, out + 0.1);
    for (const g of [-1, 1]) { const q = [f.at(u + (g * w) / 2, top, out), f.at(u + (g * w) / 2, top, next), f.at(u + (g * w) / 2, up, next)]; k.s.tri(S.wall, ...(g > 0 ? q : q.reverse())); }
    y = top;
  });
}

/** One bell tower. `g` is -1 for the west one and 1 for the east one. */
function tower(d, g) {
  const { k } = d, c = [g * 8.4, -26.1], r = 3.25, plan = box(c[0] - r, c[0] + r, c[1] - r, c[1] + r), L = r * 2, w = 1.3;
  around(plan).forEach((f, i) => {
    const south = i === 0, outer = i === (g > 0 ? 1 : 3), inner = i === (g > 0 ? 3 : 1), foot = -1.5, holes = [];
    if (outer) holes.push(lancet(d, f, L / 2, { w: 2.7, y: 4.6, h: 5.6, lights: 3 }));
    if (south) holes.push(...door(d, f, L / 2, 1.05, 0.62, 5.2, 7.9));
    // Two tall windows under one arch.
    if (south || outer) for (const e of [-1, 1]) holes.push(lancet(d, f, L / 2 + e * 0.93, { w: 1.25, y: 13.2, h: 4.9, lights: 1, wheel: false, deep: 0.75 }));
    // The bells hang behind two open arches on every side.
    const bell = [-1, 1].map((e) => ({ u0: L / 2 + e * 0.98 - 0.72, u1: L / 2 + e * 0.98 + 0.72, y0: 26.2, y1: 33, deep: 0.8, arch: true, rise: 1.15, side: S.trim }));
    cut(d, f, 0, L, foot, 35.2, [...holes, ...bell]);
    // The same wall seen from inside, between the open arches of the other sides.
    const back = side(f.plan(L - 0.8, -0.8), f.plan(0.8, -0.8)); k.wall(S.shade, back, 0, back.long, 24.6, 35, 0, bell.map((h) => ({ ...h, u0: L - h.u1 - 0.8, u1: L - h.u0 - 0.8, deep: 0, side: S.shade })));
    if (south || outer) { d.k.hoop(S.trim, f, [L / 2, 19.05], [[0.55, 0.02], [0.55, 0.12], [0.4, 0.12], [0.4, 0.02]], 14); k.slab(S.dark, f, Array.from({ length: 10 }, (_, j) => [L / 2 + 0.4 * cos((j / 5) * PI), 19.05 + 0.4 * sin((j / 5) * PI)]), 0, 0.03); hood(d, f, L / 2, 20.05, 1.85, 2.3, S.trim, 0.3, 0.3); for (const u of [-1.85, 0, 1.85]) shaft(d, f, L / 2 + u, 13, 17.6, 0.12, 0.1); }
    for (const h of bell) hood(d, f, (h.u0 + h.u1) / 2, h.y1, 0.78, 1.2, S.trim, 0.25, 0.22);
    for (const u of [-1.76, 0, 1.76]) shaft(d, f, L / 2 + u, 26.2, 31.8, 0.13, 0.12);
    if (south) arcade(d, f, w, L - w, 9, 10.85, 4);
    const [a, b] = [w - 0.2, L - w + 0.2];
    if (south || outer) d.run(S.trim, f, a, b, [[0, 11], [0.3, 11.2], [0.3, 11.35], [0, 12.1]]);
    for (const y of [20.5, 23.6, 25.9]) if (!(inner && y < 21)) d.run(S.trim, f, a, b, [[0, y - 0.15], [0.26, y], [0.26, y + 0.12], [0, y + 0.45]]);
    if (south || outer) d.band(f, 0, L, 4.6, 4.8, 0.15, S.trim);
    arcade(d, f, w - 0.1, L - w + 0.1, 33.6, 34.75, 7, 0.14); d.cornice(f, 0, L, 35.35, { out: 0.45, h: 0.55, m: S.trim, ends: [1, 1] });
    // Buttresses at both corners. They get thinner toward the top.
    const low = [[4.7, 1.35], [10.9, 1.2], [20.5, 0.95], [23.7, 0.85], [30.4, 0.7], [34.6, 0.5]], high = [[20.5, 0.95], [23.7, 0.85], [30.4, 0.7], [34.6, 0.5]];
    for (const u of [w / 2, L - w / 2]) pier(d, f, u, w, south || outer ? low : high, south || outer ? -1.5 : 11);
  });
  k.lid(S.flat, plan, 25.9); k.lid(S.dark, plan, 35, true); k.lid(S.flat, plan, 35.3);
  // Bells on a frame, seen through the arches.
  d.box(S.iron, c[0] - 2.4, c[0] + 2.4, c[1] - 0.12, c[1] + 0.12, 30.6, 30.85); for (const u of [-1, 1]) k.turned("metal #6d5a35", c[0] + u, c[1], [[0.75, 28.9], [0.62, 29.2], [0.45, 29.9], [0.2, 30.3], [0.05, 30.6]], 12);

  // The eight-sided room under the spire, open on four sides, with a gable over each opening.
  const o = 2.45, eight = ngon(c, o, 8, 0);
  around(eight).forEach((f, i) => {
    const main = i % 2 === 0, m = f.long / 2;
    if (!main) { k.pane(S.wall, f, 0, f.long, 35.3, 42.6, 0); return; }
    const h = { u0: m - 0.5, u1: m + 0.5, y0: 36.6, y1: 41, deep: 0.5, arch: true, rise: 0.95, side: S.trim }, back = side(f.plan(f.long - 0.2, -0.5), f.plan(0.2, -0.5));
    k.wall(S.wall, f, 0, f.long, 35.3, 41.4, 0, [h]); k.wall(S.shade, back, 0, back.long, 35.3, 41.4, 0, [{ ...h, u0: m - 0.7, u1: m + 0.3, deep: 0, side: S.shade }]);
    hood(d, f, m, 41, 0.5, 0.95, S.trim, 0.2, 0.2);
    k.slab(S.wall, f, [[0, 41.4], [f.long, 41.4], [m, 43.5]], -0.7, 0.08);
    for (const e of [0, f.long]) { const q = (u, z) => { const [x, y, n] = f.at(u, z, -0.2); return [x, -n, y]; }; d.bar(S.trim, q(e, 41.45), q(m, 43.65), 0.65, 0.16); const p = f.plan(e, 0.02); k.square(S.wall, ...p, [[0.27, 35.3], [0.27, 41.3]]); pinnacle(d, p, 0.24, 41.1, 2.6, S.trim); }
    pinnacle(d, f.plan(m, -0.1), 0.12, 43.4, 1.3, S.trim);
  });
  k.lid(S.dark, eight, 42.4, true);
  // Pinnacles on the four corners, with gables of their own.
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const p = [c[0] + x * 2.95, c[1] + y * 2.95], q = 0.72, sq = box(p[0] - q, p[0] + q, p[1] - q, p[1] + q);
    for (const f of around(sq)) { k.pane(S.wall, f, 0, q * 2, 35.3, 41.2, 0); k.slab(S.trim, f, [[-0.05, 41.1], [q * 2 + 0.05, 41.1], [q, 42.5]], -0.3, 0.08); k.pane(S.shade, f, q - 0.3, q + 0.3, 38.9, 40.7, 0.02); k.block(S.wall, f, q - 0.4, q + 0.4, 35.3, 38, 0, 0.28); k.slab(S.trim, f, [[q - 0.48, 37.95], [q + 0.48, 37.95], [q, 38.8]], 0, 0.36); }
    lathe(d, S.wall, p, 8, [[0.62, 41.3], [0.09, 45.5]], 0); ngon(p, 0.62, 8, 0).forEach((e, i) => { if (i % 2) crockets(d, [...e, 41.9], [...p, 45.5], 6, 0.2); }); k.square(S.trim, ...p, [[0.08, 45.3], [0.26, 45.6], [0.06, 46]]);
  }
  // The spire, with leaves along its eight edges.
  const base = 2.5, z0 = 42.3, z1 = 63.1, tip = [...c, z1]; lathe(d, S.wall, c, 8, [[base, z0], [0.14, z1]], 0);
  for (const p of ngon(c, base, 8, 0)) { d.bar(S.trim, [...p, z0], [...ngon(c, 0.14, 8, 0)[0].map((_, j) => c[j]), z1], 0.17); crockets(d, [...p, z0], tip, 17, 0.52); }
  k.square(S.trim, ...c, [[0.14, z1 - 0.3], [0.42, z1], [0.16, z1 + 0.35], [0.03, 64]]);
}
/** A thin round shaft in front of a wall, with a capital. */
function shaft(d, f, u, y0, y1, r, out) { const [x, y] = f.plan(u, out); d.k.turned(S.trim, x, y, [[r * 1.5, y0], [r * 1.5, y0 + 0.15], [r, y0 + 0.22], [r, y1 - 0.3], [r * 1.7, y1 - 0.02], [r * 1.7, y1]], 7); }

/** A deep doorway: four arches, each further in, over bronze doors. Returns the opening for the wall. `r` is half the door's width. */
function door(d, f, u, r, ring, spring, crown) {
  const { k } = d, n = 4, step = ring / n + 0.12, foot = 1.7, far = r + step * n, tall = (q) => (crown - spring) * (0.45 + (0.55 * (q - r)) / (far - r)), deep = 0.42;
  for (let i = 0; i < n; i++) {
    const [o, q] = [far - step * i, far - step * (i + 1)], e = 0.35 - deep * i, line = (w) => Array.from({ length: 13 }, (_, j) => { const [x, y] = bow(w, tall(w) + 0.0, j / 12); return [u + x, spring + y]; }), A = line(o), B = line(q);
    for (let j = 0; j < 12; j++) { k.s.quad(S.trim, f.at(...B[j], e), f.at(...B[j + 1], e), f.at(...A[j + 1], e), f.at(...A[j], e)); k.s.quad(S.trim, f.at(...B[j], e - deep), f.at(...B[j + 1], e - deep), f.at(...B[j + 1], e), f.at(...B[j], e)); }
    for (const g of [-1, 1]) { const [a, b] = g > 0 ? [u + q, u + o] : [u - o, u - q]; k.block(S.wall, f, a, b, foot - 0.2, spring, e - deep, e); shaft(d, f, u + g * (q + 0.06), foot, spring, 0.09, e + 0.02); }
  }
  const e = 0.35 - deep * n, top = Array.from({ length: 13 }, (_, j) => { const [x, y] = bow(r, tall(r), j / 12); return [u + x, spring + y]; });
  k.slab(S.trim, f, [[u - r, spring - 0.55], [u + r, spring - 0.55], ...top.slice(1, -1).reverse(), [u - r, spring]].filter(([, y], i, l) => i < 2 || y > spring || i === l.length - 1), e - 0.1, e + 0.03);
  for (const g of [-1, 1]) { k.block(S.door, f, u + (g * r) / 2 - r / 2 + 0.03, u + (g * r) / 2 + r / 2 - 0.03, foot, spring - 0.6, e - 0.1, e); for (const y of [0.22, 0.55]) k.block("metal #a5824a", f, u + (g * r) / 2 - r * 0.32, u + (g * r) / 2 + r * 0.32, mix(foot, spring, y) - 0.1, mix(foot, spring, y) + 0.75, e, e + 0.04); }
  k.pane(S.dark, f, u - r - 0.1, u + r + 0.1, foot - 0.1, spring, e - 0.08);
  k.pane(S.trim, f, u - far, u + far, foot - 1.9, foot, 0.36);
  // The steep gable over the arches, with leaves up its edges. It is cut out around the outermost arch.
  const peak = crown + 2, half = far + 0.35, y0 = spring + 0.6, out = Array.from({ length: 13 }, (_, j) => { const [x, y] = bow(far, tall(far), j / 12); return [u + x, spring + y]; }), edge = ([x]) => peak - ((peak - y0) * abs(x - u)) / half;
  for (let j = 0; j < 12; j++) { const [p, q] = [out[j], out[j + 1]], [a, b] = [p, q].map((v) => [v[0], Math.max(v[1], edge(v))]); k.s.quad(S.wall, f.at(...p, 0.36), f.at(...q, 0.36), f.at(...b, 0.36), f.at(...a, 0.36)); }
  for (const g of [-1, 1]) { const q = (x, z) => { const [a, b, c] = f.at(x, z, 0.15); return [a, -c, b]; }, a = q(u + g * half, y0), b = q(u, peak); k.block(S.wall, f, u + (g > 0 ? far : -half), u + (g > 0 ? half : -far), foot - 1.9, y0, 0, 0.36); d.bar(S.trim, a, b, 0.5, 0.18); crockets(d, a, b, 6, 0.3); }
  k.square(S.trim, ...f.plan(u, 0.15), [[0.1, peak], [0.1, peak + 0.5], [0.28, peak + 0.7], [0.05, peak + 1.05]]);
  return [{ u0: u - far, u1: u + far, y0: -1.5, y1: spring + tall(far), deep: 0, arch: true, rise: tall(far) }];
}

/** The front between the towers: the middle door, a row of arches, the rose window, a gallery and a gable. */
function front(d) {
  const { k } = d, low = side([-5.2, -29.35], [5.2, -29.35]), f = side([-5.2, -28.7], [5.2, -28.7]), m = 5.2;
  k.wall(S.wall, low, 0, 10.4, -1.5, 8.9, 0, door(d, low, m, 1.15, 0.72, 5.2, 8.1)); k.lid(S.trim, box(-5.2, 5.2, -29.35, -28.6), 8.9); k.pane(S.wall, f, 0, 10.4, 8.8, 10.9, 0);
  for (const g of [-1, 1]) { const p = low.plan(m + g * 2.65, 0.35); k.square(S.wall, ...p, [[0.32, -1.5], [0.32, 7.6]]); pinnacle(d, p, 0.34, 7.6, 4, S.trim); k.block(S.trim, low, m + g * 2.65 - 0.4, m + g * 2.65 + 0.4, 5.3, 5.5, 0, 0.75); }
  arcade(d, f, 0.9, 9.5, 8.95, 10.9, 9, 0.28); d.run(S.trim, f, 0, 10.4, [[0, 10.9], [0.55, 11.1], [0.55, 11.3], [0, 12]]);
  // The rose stands under a wide arch.
  const y = 15.75, R = 3.55, ring = (r, n = 40) => Array.from({ length: n + 1 }, (_, i) => [m + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);
  const half = [R + 0.02], hole = { u0: m - half[0], u1: m + half[0], y0: y - R - 0.02, y1: y + R + 0.02, deep: 0.8, arch: true, rise: R + 0.02, side: S.trim };
  k.wall(S.wall, f, 0, 10.4, 10.9, 21.6, 0, [hole]);
  const e = -0.75, at = (r, a) => [m + r * cos(a), y + r * sin(a)], q = ([u, z], o) => { const [x, h, n] = f.at(u, z, o); return [x, -n, h]; };
  k.pane(S.trim, f, hole.u0, hole.u1, hole.y0, y, e + 0.1); k.slab(S.glass, f, ring(R - 0.3, 36).slice(0, -1), e, e + 0.14);
  k.hoop(S.trim, f, [m, y], [[R, e + 0.12], [R - 0.05, e + 0.5], [R - 0.35, e + 0.42], [R - 0.42, e + 0.14]], 40); k.hoop(S.trim, f, [m, y], [[R + 0.55, 0], [R + 0.5, 0.25], [R + 0.05, 0.25], [R, 0]], 24, 0, 0.5);
  for (const g of [-1, 1]) for (const u of [R + 0.15, R + 0.42]) shaft(d, f, m + g * u, 12, y, 0.12, 0.12);
  // Its tracery: a flower in the middle, eight round lights around it, and small ones between their outer edges.
  const loop = (c, r, w = 0.1, n = 14) => k.hoop(S.trim, f, c, [[r + w, e + 0.15], [r + w * 0.6, e + 0.3], [r - w * 0.4, e + 0.3], [r - w, e + 0.15]], n);
  loop([m, y], 1.02, 0.12, 24); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + PI / 8, b = a + PI / 8; loop(at(0.62, a), 0.24, 0.045, 8); loop(at(2.02, a), 0.72, 0.1); for (let j = 0; j < 4; j++) { const t = (j / 4) * 2 * PI + a, p = at(2.02, a); loop([p[0] + 0.33 * cos(t), p[1] + 0.33 * sin(t)], 0.25, 0.04, 8); } loop(at(2.83, b), 0.3, 0.07, 10); d.bar(S.trim, q(at(1.12, b), e + 0.22), q(at(2.5, b), e + 0.22), 0.12, 0.14); }
  railing(d, f, 0.6, 9.8, 20.4, 1.35); k.lid(S.flat, box(-5.2, 5.2, -28.7, -27.4), 20.5);
  // The gable, with a stone flower and a cross.
  const b = side([-5, -28.1], [5, -28.1]); k.slab(S.wall, b, [[0, 20.4], [10, 20.4], [10, 22.6], [5, 25.9], [0, 22.6]], -0.7, 0);
  roundel(d, b, 5, 23.5, 1); for (const g of [0, 10]) { const p = (u, z) => { const [x, h, n] = b.at(u, z, -0.35); return [x, -n, h]; }; d.bar(S.trim, p(g, 22.7), p(5, 26), 0.95, 0.24); crockets(d, p(g, 22.9), p(5, 26.2), 9, 0.26); } cross(d, 0, -28.45, 26, 1.75);
}
/** A round stone flower in a gable. */
function roundel(d, f, u, y, r) { const { k } = d; k.slab(S.shade, f, Array.from({ length: 20 }, (_, i) => [u + r * cos((i / 10) * PI), y + r * sin((i / 10) * PI)]), 0, 0.03); k.hoop(S.trim, f, [u, y], [[r + 0.28, 0], [r + 0.22, 0.2], [r, 0.2], [r - 0.06, 0.03]], 24); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + PI / 6; k.hoop(S.trim, f, [u + r * 0.58 * cos(a), y + r * 0.58 * sin(a)], [[r * 0.36, 0.03], [r * 0.32, 0.14], [r * 0.25, 0.14], [r * 0.22, 0.03]], 9); } k.hoop(S.trim, f, [u, y], [[r * 0.2, 0.03], [r * 0.18, 0.16], [0.01, 0.16]], 8); }

/** Windows of a wall between buttresses at the spots in `edges`, with a pinnacle on each buttress. */
function bayed(d, f, edges, foot, eave, win, { out = 0.6, low = foot, tall = 3.2, ends = [true, true] } = {}) {
  const holes = win ? edges.slice(1).map((b, i) => lancet(d, f, (b + edges[i]) / 2, { ...win, w: Math.min(win.w, b - edges[i] - 1.1) })) : [];
  cut(d, f, 0, f.long, foot, eave, holes); railing(d, f, 0, f.long, eave);
  edges.forEach((u, i) => { if ((i === 0 && !ends[0]) || (i === edges.length - 1 && !ends[1])) return; const v = Math.min(f.long - 0.35, Math.max(0.35, u)); pier(d, f, v, 0.7, [[mix(low, eave, 0.55), out], [eave - 1.6, out * 0.65]], low); k2(d, f, v, eave, tall); });
}
const k2 = (d, f, u, z, tall) => { d.k.block(S.trim, f, u - 0.26, u + 0.26, z - 1.3, z + 0.2, 0, 0.5); const p = f.plan(u, 0.18); pinnacle(d, p, 0.27, z, tall, S.trim, Math.atan2(f.t[1], f.t[0])); };

/** An eight-sided stair turret that carries the gallery around itself. */
function turret(d, [x, y], foot, r = 1.75, thin = 1.28) {
  const { k } = d, c = [x, y]; lathe(d, S.wall, c, 8, [[r, foot], [r, 19.6]]); lathe(d, S.trim, c, 8, [[r, 19.5], [r + 0.15, 19.75], [r + 0.5, 20.2], [r + 0.5, 20.4], [thin, 20.42]]);
  for (const f of around(ngon(c, r + 0.2, 8))) { d.curb(S.trim, f, 0, f.long, 20.4, 20.55, -0.05, 0.25); d.curb(S.trim, f, 0, f.long, 21.4, 21.7, -0.05, 0.28); for (const t of [0.05, 0.35, 0.65, 0.95]) d.curb(S.trim, f, f.long * t - 0.07, f.long * t + 0.07, 20.55, 21.4, 0, 0.2); }
  lathe(d, S.wall, c, 8, [[thin, 20.4], [thin, 26.2]]); lathe(d, S.trim, c, 8, [[thin, 23.5], [thin + 0.12, 23.6], [thin + 0.12, 23.75], [thin, 23.85]]); lathe(d, S.trim, c, 8, [[thin, 26], [thin + 0.2, 26.3], [thin + 0.2, 26.7], [thin + 0.05, 26.9]]);
  for (const f of around(ngon(c, thin, 8))) for (const t of [0.3, 0.7]) k.pane(S.shade, f, f.long * t - 0.13, f.long * t + 0.13, 24.1, 25.8, 0.02);
}

function draw(d) {
  const { k } = d, EAVE = 20.4, N = 7.3, RIDGE = 25.4, X = 16.9, [T0, T1] = [-5.1, 8.9];
  for (const g of [-1, 1]) {
    // The nave: high windows over an aisle with its own.
    const wall = (a, b, x) => (g > 0 ? side([x, a], [x, b]) : side([-x, b], [-x, a])), on = (list, a, b) => (g > 0 ? list.map((y) => y - a) : list.map((y) => b - y).reverse());
    const top = wall(-22.6, T0, N), piers = [-22.2, -17.5, -12.95, -8.9, T0 + 0.2], big = { w: 2.8, y: 13.6, h: 5.8, lights: 4, transom: 0.28 };
    bayed(d, top, on(piers, -22.6, T0), 12.3, EAVE, big, { ends: g > 0 ? [false, false] : [false, false], low: 12.3 });
    const aisle = wall(-22.8, -9.2, 10), low = [-22.4, -17.5, -12.95, -9.4];
    bayed(d, aisle, on(low, -22.8, -9.2), -1.5, 12.6, { w: 2.3, y: 4.9, h: 6.2, lights: 3 }, { out: 1, low: -1.5, tall: 2.9, ends: g > 0 ? [false, true] : [true, false] });
    d.roof(S.flat, [g * 7.2, -22.8, 13], [g * 10, -22.8, 12.62], [g * 10, -9, 12.62], [g * 7.2, -9, 13]);
    // A low chapel in the corner before each arm of the cross.
    const room = g > 0 ? [side([9.9, -9.5], [X - 0.3, -9.5]), side([X - 0.3, -9.5], [X - 0.3, T0])] : [side([0.3 - X, -9.5], [-9.9, -9.5]), side([0.3 - X, T0], [0.3 - X, -9.5])];
    bayed(d, room[0], [0, room[0].long / 2, room[0].long], -1.5, 12.6, { w: 1.9, y: 4.9, h: 6.2, lights: 2 }, { out: 0.5, low: -1.5, tall: 2.6, ends: g > 0 ? [true, true] : [true, true] }); bayed(d, room[1], [0, room[1].long], -1.5, 12.6, { w: 2.2, y: 4.9, h: 6.2, lights: 3 }, { ends: [false, false] });
    d.roof(S.flat, [g * 7, -9.5, 12.65], [g * (X - 0.3), -9.5, 12.65], [g * (X - 0.3), T0, 12.75], [g * 7, T0, 12.75]);

    // One arm of the cross: a great window, a gallery, and a gable between two turrets.
    const end = wall(T0, T1, X), m = end.long / 2, great = lancet(d, end, m, { w: 7, y: 3.6, h: 15.3, rise: 6.3, lights: 4, deep: 0.8, transom: 0.28, lip: 0.35 });
    cut(d, end, 0, end.long, -1.5, EAVE, [great]); flame(d, end, m, 3.5, 12.6, 6.3); railing(d, end, 1, end.long - 1, EAVE); d.band(end, 0, end.long, 1.6, 1.85, 0.2, S.trim); d.run(S.trim, end, 1, end.long - 1, [[0, 2.9], [0.3, 3.05], [0.3, 3.2], [0, 3.5]]);
    const f = wall(T0, T1, X - 1.15), a = 1.2, b = f.long - 1.2; k.slab(S.wall, f, [[a, EAVE], [b, EAVE], [b, 23.2], [m + 3.1, 23.2], [m, 25.9], [m - 3.1, 23.2], [a, 23.2]], -0.7, 0);
    roundel(d, f, m, 23.6, 1.15); for (const e of [-1, 1]) { const q = (u, z) => { const [x, h, n] = f.at(u, z, -0.35); return [x, -n, h]; }; d.bar(S.trim, q(m + e * 3.1, 23.3), q(m, 26), 0.9, 0.22); crockets(d, q(m + e * 3.1, 23.4), q(m, 26.2), 7, 0.24); d.curb(S.trim, f, e > 0 ? m + 3.1 : a, e > 0 ? b : m - 3.1, 23.2, 23.4, -0.8, 0.12); k.square(S.wall, ...f.plan(m + e * 3.35, 0.05), [[0.3, EAVE], [0.3, 23.4]]); pinnacle(d, f.plan(m + e * 3.35, 0.05), 0.3, 23.3, 3.1, S.trim); }
    { const [x, y] = f.plan(m, -0.35); k.square(S.trim, x, y, [[0.12, 25.9], [0.12, 26.8], [0.32, 27], [0.05, 27.5]]); }
    d.roof(S.flat, [g * (X - 1.2), T0, EAVE + 0.05], [g * X, T0, EAVE + 0.05], [g * X, T1, EAVE + 0.05], [g * (X - 1.2), T1, EAVE + 0.05]);
    for (const y of [T0 + 0.75, T1 - 0.75]) turret(d, [g * (X - 0.55), y], -1.5);
    // The arm's own sides, with two high windows each.
    for (const [y, s] of [[T0, -1], [T1, 1]]) { const [p, q] = [g * N, g * (X - 1.6)], w = (s < 0) === (g > 0) ? side([p, y], [q, y]) : side([q, y], [p, y]); bayed(d, w, [0.2, w.long / 2, w.long - 0.4], 12.4, EAVE, { ...big, w: 2.5, lights: 3 }, { ends: [false, false], low: 12.4 }); }

    // The altar's end: a high wall, then a many-sided end.
    const c = wall(T1, 14.4, N - 0.4), wide = bayed(d, c, [0, c.long], 12.4, EAVE, { ...big, w: 3.4 }, { ends: [false, false] }); turret(d, [g * 6.75, 14.5], 12.4, 1.6, 1.2);
    // The lower rooms beside it.
    const low2 = g > 0 ? [[X - 0.3, T1], [X - 0.3, 10.6], [11.9, 13.4], [11.9, 15.2]] : [[-11.9, 15.2], [-11.9, 13.4], [0.3 - X, 10.6], [0.3 - X, T1]];
    for (let i = 0; i < 3; i++) lowWall(d, side(low2[i], low2[i + 1])); k.lid(S.flat, g > 0 ? [[6, T1], ...low2, [6, 15.2]] : [[-6, 15.2], ...low2, [-6, T1]], 12.62);
    // Small gabled vents in the roof.
    for (const y of [-19.6, -6.9]) vent(d, g, y);
  }
  // The ends of the high wall and the low rooms, both with seven sides.
  const turn = (r, n, i) => { const a = (i / n) * PI, q = i === 0 || i === n ? r : r / cos(PI / n / 2); return [q * cos(a), 15.2 + q * sin(a)]; }, apse = (r, n) => Array.from({ length: n + 1 }, (_, i) => turn(r, n, i)), hi = apse(6.7, 7), lo = apse(11.9, 7);
  for (let i = 0; i < 7; i++) {
    const f = side(hi[i], hi[i + 1]); cut(d, f, 0, f.long, 12.4, EAVE, [lancet(d, f, f.long / 2, { w: 1.75, y: 13.6, h: 5.8, lights: 2, transom: 0.28 })]); railing(d, f, 0, f.long, EAVE); if (i) { pier(d, f, 0.05, 0.6, [[17, 0.5], [18.8, 0.3]], 12.4); k2(d, f, 0.05, EAVE, 3.2); }
    lowWall(d, side(lo[i], lo[i + 1]), i > 0); d.roof(S.roof, [hi[i][0] * 0.96, 15.2 + (hi[i][1] - 15.2) * 0.96, EAVE + 0.6], [hi[i + 1][0] * 0.96, 15.2 + (hi[i + 1][1] - 15.2) * 0.96, EAVE + 0.6], [0, 15.2, RIDGE]);
  }
  k.lid(S.flat, lo, 12.62);
  // The green tile roof, in the shape of a cross.
  const low = EAVE + 0.6, v = 6.9, mid = (T0 + T1) / 2, h = (T1 - T0) / 2 - 0.4;
  for (const g of [-1, 1]) {
    d.roof(S.roof, [g * v, -28, low], [g * v, mid - h, low], [0, mid, RIDGE], [0, -28, RIDGE]); d.roof(S.roof, [g * v, mid + h, low], [g * v * 0.96, 15.2, low], [0, 15.2, RIDGE], [0, mid, RIDGE]);
    for (const s of [-1, 1]) d.roof(S.roof, [g * v, mid + s * h, low], [g * (X - 1.2), mid + s * h, low], [g * (X - 1.2), mid, RIDGE], [0, mid, RIDGE]);
    d.bar(S.roof, [0, mid, RIDGE], [g * (X - 1.6), mid, RIDGE], 0.35, 0.22);
    for (const y of [[-28, T0], [T1, 15.2]]) d.roof(S.flat, [g * N, y[0], EAVE + 0.03], [g * N, y[1], EAVE + 0.03], [g * (v - 0.5), y[1], EAVE + 0.7], [g * (v - 0.5), y[0], EAVE + 0.7]);
    for (const s of [-1, 1]) d.roof(S.flat, [g * N, mid + s * (h + 0.4), EAVE + 0.03], [g * (X - 1), mid + s * (h + 0.4), EAVE + 0.03], [g * (X - 1), mid + s * (h - 0.4), EAVE + 0.6], [g * N, mid + s * (h - 0.4), EAVE + 0.6]);
  }
  d.bar(S.roof, [0, -28, RIDGE], [0, 15.2, RIDGE], 0.35, 0.22);
  tower(d, -1); tower(d, 1); front(d);
  // Granite steps down to the sidewalk, with lamps beside the doors.
  for (let i = 0; i < 9; i++) d.box("granite #a39d94", -13, 13, -32.9 + i * 0.32, -29, -1, 0.1 + (i + 1) * 0.178);
  for (const x of [-10.9, -5.8, 5.8, 10.9]) { const y = -32.2; d.box("granite #a39d94", x - 0.35, x + 0.35, y - 0.35, y + 0.9, -1, 1.1); d.pole?.(x, y, 1.1, 3.3); k.square(S.iron, x, y, [[0.12, 1.1], [0.05, 1.5], [0.05, 3], [0.16, 3.05]]); k.square("lamp #e9dcc0", x, y, [[0.14, 3.05], [0.18, 3.6]]); k.square(S.iron, x, y, [[0.22, 3.6], [0.05, 3.95]]); }
}
/** A low wall with a tall window and a small one under it. */
function lowWall(d, f, edge = false) { const L = f.long, holes = L > 2.4 ? [lancet(d, f, L / 2, { w: Math.min(1.9, L - 1.2), y: 5.2, h: 5.8, lights: 2 }), { u0: L / 2 - 0.55, u1: L / 2 + 0.55, y0: 1.6, y1: 3.4, deep: 0.35, fill: (h, e) => d.k.pane(S.glass, f, h.u0, h.u1, h.y0, h.y1, e) }] : []; cut(d, f, 0, L, -1.5, 12.6, holes); d.band(f, 0, L, 4.5, 4.7, 0.15, S.trim); railing(d, f, 0, L, 12.6); if (edge) { pier(d, f, 0.05, 0.7, [[6.5, 0.9], [11, 0.6]]); k2(d, f, 0.05, 12.6, 2.7); } }
/** Flowing lines of stone in the top of the great window. */
function flame(d, f, u, r, foot, rise) {
  const e = -0.62, q = (x, y) => { const [a, b, c] = f.at(u + x, foot + y, e); return [a, -c, b]; }, line = (pts) => pts.slice(1).forEach((p, i) => d.bar(S.trim, q(...pts[i]), q(...p), 0.16, 0.2));
  for (const g of [-1, 1]) { line([[g * 1.75, 0], [g * 1.7, 1.2], [g * 1.1, 2.4], [g * 0.35, 3.3], [0, 4.1]]); line([[0, 0], [g * 0.5, 1.2], [g * 1.2, 2.2], [g * 1.9, 3]]); line([[g * 1.75, 0.6], [g * 2.4, 1.4], [g * 2.8, 2.2]]); for (const x of [0.88, 2.55]) d.k.hoop(S.trim, moved(f, e), [u + g * x, foot + 0.55], [[0.5, 0], [0.45, 0.12], [0.36, 0.12]], 10); }
  d.k.hoop(S.trim, moved(f, e), [u, foot + 4.35], [[0.78, 0], [0.7, 0.14], [0.58, 0.14]], 14);
}
/** A small vent with its own gable, on one side of the nave's roof. */
function vent(d, g, y) { const z = (x) => 25.4 - ((25.4 - 21) * abs(x)) / 6.9, x = 5.9, f = g > 0 ? side([x, y - 0.8], [x, y + 0.8]) : side([-x, y + 0.8], [-x, y - 0.8]), top = 23.8; d.k.slab(S.trim, f, [[0, z(x) - 0.2], [1.6, z(x) - 0.2], [0.8, top]], -0.15, 0); d.k.slab(S.dark, f, [[0.5, z(x)], [1.1, z(x)], [0.8, top - 0.75]], 0, 0.02); const ridge = ((25.4 - top) * 6.9) / 4.4; for (const s of [-1, 1]) d.roof(S.roof, [g * (x + 0.12), y + s * 0.92, z(x) - 0.25], [g * (x + 0.12), y, top + 0.05], [g * ridge, y, top + 0.05]); }

const [where, out] = process.argv.slice(2), d = london(); draw(d); const file = d.save();
if (where === "--save") writeFileSync(out, file);
else {
  const dir = mkdtempSync(join(tmpdir(), "denver-")); writeFileSync(join(dir, "model.glb"), file);
  await addLandmark(where, join(dir, "model.glb"), { building: "w91933848", name: "Cathedral Basilica of the Immaculate Conception", id: "cathedral-basilica", at: AT, by: process.env.BY, source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", notes: "The walls, ledges, roofs, turrets and towers were measured from the 2020 laser scan of the US Geological Survey. The tips of the spires follow the height of 210 feet in the National Register. The doors, tracery, carving and colors were drawn after openly licensed photos, at likely sizes. The windows of the low rooms around the altar are estimated." }, console.log);
  rmSync(dir, { recursive: true });
}
