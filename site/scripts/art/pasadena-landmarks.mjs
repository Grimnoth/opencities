// Pasadena City Hall, the Castle Green, the Gamble House, the Huntington Art Gallery, Beckman Auditorium and the Rose Bowl.
// Original geometry from OpenStreetMap outlines, the 2023 USGS laser scan (CA_LosAngeles_1_B23), written descriptions and roof colors in the USDA's public domain aerial photo.
// Written sources: https://pcad.lib.washington.edu/building/2385 and https://www.waterandpower.org/Museum2/Pasadena_City_Hall.html (City Hall), https://auditoriums.caltech.edu/beckman-auditorium and https://www.laconservancy.org/locations/beckman-auditorium-caltech (Beckman Auditorium).
// Run after npm run measure, because the Rose Bowl's field needs heights above the sea: node site/scripts/art/pasadena-landmarks.mjs places/us/pasadena [id ...]
// Only save .glb files: GLB=/folder node site/scripts/art/pasadena-landmarks.mjs [id ...]
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, max, min, round, hypot, floor } = Math, rad = (d) => (d * PI) / 180;
const circle = (x, n, r, count = 24, from = 0) => Array.from({ length: count }, (_, i) => { const a = rad(from) + (i * 2 * PI) / count; return [x + r * cos(a), n + r * sin(a)]; });
const GLASS = "glass #46525a";

/** Drawing tools shared by these buildings. Plans are [east, north] in meters, counterclockwise. */
function kit(k) {
  const { s } = k;
  const win = (f, u, y, wide, tall, { trim, arch = false, deep = 0.3, lights = 2, open = false, bars = 0 } = {}) => ({ u0: u - wide / 2, u1: u + wide / 2, y0: y, y1: y + tall, deep, arch, side: trim, open, fill(h, d) {
    if (open) return;
    const top = arch ? h.y1 - wide / 2 : h.y1;
    k.pane(GLASS, f, h.u0, h.u1, y, top, d);
    if (arch) for (let i = 0; i < 10; i++) { const [a, b] = [i, i + 1].map((q) => bow(wide / 2, wide / 2, q / 10)); s.tri(GLASS, f.at(u, top, d), f.at(u + b[0], top + b[1], d), f.at(u + a[0], top + a[1], d)); }
    for (let i = 1; i < lights; i++) { const at = h.u0 + (i * wide) / lights; k.pane(trim, f, at - 0.05, at + 0.05, y, top, d + 0.03); }
    for (let i = 1; i <= bars; i++) { const at = y + (i * (top - y)) / (bars + (arch ? 0 : 1)); k.pane(trim, f, h.u0, h.u1, at - 0.04, at + 0.04, d + 0.03); }
  } });
  return { win,
    /** Walls around a plan. `rows` lists [bottom, width, height, options], repeated about every `pitch` meters. `skip` leaves a window out. */
    walls(m, plan, y0, y1, rows = [], pitch = 4, trim = m, skip = () => false) {
      for (const f of sides(plan)) {
        const n = floor(f.long / pitch + 0.25), step = f.long / max(1, n), holes = [];
        for (const [y, w, h, o] of rows) for (let i = 0; i < n; i++) { const u = -f.long / 2 + step * (i + 0.5); if (w < step - 0.2 && !skip(f, u, y)) holes.push(win(f, u, y, w, h, { trim, ...o })); }
        k.wall(m, f, -f.long / 2, f.long / 2, y0, y1, 0, holes);
      }
    },
    /** A tiled roof with four slopes and its eaves. `cut` is how far the ridge stops from each end, 0 for a gable. */
    hip(m, under, x0, x1, y0, y1, eave, top, { along = x1 - x0 > y1 - y0 ? "x" : "y", cut, ridge, thick = 0.25, wall } = {}) {
      const X = along === "x", half = X ? (y1 - y0) / 2 : (x1 - x0) / 2, [c0, c1] = [cut ?? half, cut ?? half].flat(), c = ridge ?? (X ? (y0 + y1) / 2 : (x0 + x1) / 2), p = (x, y, h) => [x, h, -y];
      const A = X ? p(x0 + c0, c, top) : p(c, y0 + c0, top), B = X ? p(x1 - c1, c, top) : p(c, y1 - c1, top), [a, b, d, e] = [p(x0, y0, eave), p(x1, y0, eave), p(x1, y1, eave), p(x0, y1, eave)];
      const end = (cutting) => (cutting ? m : wall ?? m);
      if (X) { s.quad(m, a, b, B, A); s.quad(m, d, e, A, B); s.tri(end(c1), b, d, B); s.tri(end(c0), e, a, A); }
      else { s.quad(m, b, d, B, A); s.quad(m, e, a, A, B); s.tri(end(c0), a, b, A); s.tri(end(c1), d, e, B); }
      const q = box(x0, x1, y0, y1);
      s.skin(under, [lift(q, eave - thick), lift(q, eave)], { cap: false }); k.lid(under, q, eave - thick, true);
    },
    /** A roof with one slope: a flat piece through four [x, y, height] corners, with its underside. */
    slope(m, pts, thick = 0.2) { const t = pts.map(([x, y, h]) => [x, h, -y]), b = pts.map(([x, y, h]) => [x, h - thick, -y]); s.quad(m, ...t); s.quad(m, ...[...b].reverse()); t.forEach((q, i) => { const j = (i + 1) % 4; s.quad(m, b[i], b[j], t[j], t[i]); }); },
    /** A plain block over a plan. */
    solid(m, plan, y0, y1, lid = m) { s.skin(m, [lift(plan, y0), lift(plan, y1)], { cap: false }); k.lid(lid, plan, y1); if (y0 > 0.5) k.lid(m, plan, y0, true); },
    cornice(m, plan, y, out = 0.45, high = 0.7) { k.ledge(m, plan, [[0, y - high], [out * 0.45, y - high * 0.6], [out, y - high * 0.25], [out, y]]); k.ledge(m, plan, [[out, y], [-0.05, y + 0.02]]); },
    parapet(m, plan, y0, y1, thick = 0.35) { s.skin(m, [lift(plan, y0), lift(plan, y1)], { cap: false }); const q = grow(plan, -thick); s.skin(m, [lift(q, y1), lift(q, y0)], { cap: false }); k.ledge(m, plan, [[0, y1], [-thick, y1]]); },
  };
}

// ---------- Pasadena City Hall ----------
/** Heights are above the sidewalk on Garfield Avenue, 263.2 m above the sea. The courtyard is 1 m higher, and the street 3 to 4 m lower at the two ends.
 * Plans and heights are from the laser scan. Openings, columns and ornament follow two photos, listed in SOURCES.md, which show the west and south sides. */
function cityHall(k) {
  const { s } = k, d = kit(k), WALL = "paint #ddd0b5", TRIM = "stone #e6dcc8", CARVED = "stone #d6c5b3", TILE = "slate #8a4b3a", SCALES = ["#704034", "#683a2f", "#794739", "#61352b"].map((c) => `paint ${c}`), FLOOR = "stone #c2b28f", LEAD = "lead #8e9289", COPPER = "copper #6f8778", PATINA = "copper #93a08d", BELL = "stone #8f8d87", IRON = "stone #5a5a56", DARK = "plain #4d463b", INSIDE = "paint #a2957f";
  const X = -25.95, Y = -1.15, E = 0.5;
  /** A plan with each side moved by its own distance. */
  const shift = (plan, by) => plan.map((p, i) => {
    const line = (j) => { const a = plan.at(j), b = plan[(j + 1 + plan.length) % plan.length], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = by((j + plan.length) % plan.length, [t[1], -t[0]]); return { t, o: [a[0] + t[1] * e, a[1] - t[0] * e] }; };
    const [m, n] = [line(i - 1), line(i)], c = m.t[0] * n.t[1] - m.t[1] * n.t[0];
    if (Math.abs(c) < 1e-6) return n.o;
    const q = ((n.o[0] - m.o[0]) * n.t[1] - (n.o[1] - m.o[1]) * n.t[0]) / c; return [m.o[0] + m.t[0] * q, m.o[1] + m.t[1] * q];
  });
  /** Stone courses with deep joints, laid over a wall between its openings. */
  const courses = (m, f, u0, u1, y0, y1, holes = [], out = 0.13) => {
    const n = round((y1 - y0) / 0.62), high = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const a = y0 + i * high + 0.07, b = a + high - 0.14; let u = u0;
      for (const h of [...holes.filter((h) => h.y0 < b && h.y1 > a && h.u1 > u0 && h.u0 < u1).sort((p, q) => p.u0 - q.u0), { u0: u1, u1 }]) { if (h.u0 - u > 0.1) k.block(m, f, u, h.u0, a, b, 0, out); u = max(u, h.u1); }
    }
  };
  /** A low open railing of stone along part of a side. */
  const rail = (m, f, u0, u1, y0, y1, d0 = -0.35, d1 = 0) => {
    k.block(m, f, u0, u1, y0, y0 + 0.2, d0, d1); k.block(m, f, u0, u1, y1 - 0.18, y1, d0 - 0.04, d1 + 0.04);
    k.row(m, f, u0, u1, 0.36, 0.17, y0 + 0.2, y1 - 0.18, (d0 + d1) / 2 - 0.09, (d0 + d1) / 2 + 0.09);
  };
  /** A flat band around an arch. */
  const hoop = (m, f, u, spring, r, wide, out, foot) => { k.hoop(m, f, [u, spring], [[r + wide, 0], [r + wide, out], [r, out], [r, 0]], 20, 0, 0.5); if (foot !== undefined) for (const e of [-1, 1]) k.block(m, f, u + (e < 0 ? -r - wide : r), u + (e < 0 ? -r : r + wide), foot, spring, 0, out); };
  const urn = (m, x, y, h, size, n = 10) => k.turned(m, x, y, [[0.32, 0], [0.32, 0.08], [0.14, 0.14], [0.4, 0.36], [0.42, 0.5], [0.24, 0.68], [0.14, 0.72], [0.2, 0.8], [0.03, 1]].map(([r, y1]) => [r * size * 0.62, h + y1 * size]), n);
  const chamfer = (plan, i, c) => { const a = plan.at(i - 1), p = plan[i], b = plan[(i + 1) % plan.length], to = (q) => { const l = hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * c) / l, p[1] + ((q[1] - p[1]) * c) / l]; }; return [...plan.slice(0, i), to(a), to(b), ...plan.slice(i + 1)]; };

  // The two halves of the U: three floors, the top one set back behind a low wall with railings.
  const stairs = [[-12.6, 33.6], [21.3, 33.9], [-12.4, -35], [21.4, -35.1]], walks = [box(-20, -15.6, 11, 30), box(-20, -15.6, -31, -13), box(-9, 17, 36.9, 41.2), box(-8.4, 17, -42.4, -38.3)];
  const half = (plan, street, ridge, ends) => {
    const list = sides(plan), out = (i) => street(list[i]), top = shift(plan, (i) => (out(i) ? -0.8 : 0)), eave = shift(plan, (i) => (out(i) ? -0.4 : E));
    for (const [i, f] of list.entries()) {
      if (f.out[0] === 0 && Math.abs(f.mid[1] - Y) < 13) continue; // It stands against the tower.
      const L = f.long, slant = Math.abs(f.out[0]) > 0.1 && Math.abs(f.out[1]) > 0.1, west = f.out[0] < -0.9 && f.mid[0] < -30, windows = [];
      // Where the windows start and stop. The first four meters beside the tower are plain.
      const free = west ? 4.3 : 0, side = f.mid[1] > Y ? -1 : 1, a = -L / 2 + (side > 0 ? 0 : free) + 1, b = L / 2 - (side > 0 ? free : 0) - 1, n = slant || b - a < 2 ? 0 : max(1, round((b - a) / 3.85)), step = (b - a) / max(1, n);
      for (let j = 0; j < n; j++) { const u = a + step * (j + 0.5), [x, , z] = f.at(u, 0, 0.6), hid = stairs.some(([p, q]) => Math.abs(x - p) < 4.8 && Math.abs(-z - q) < 4.8), walk = walks.some((w) => within([x, -z], w)); if (!hid) windows.push({ u, walk, j }); }
      const holes = windows.filter((w) => !w.walk).flatMap(({ u }) => [d.win(f, u, 2.2, 1.75, 3.9, { trim: TRIM, bars: 3, lights: 3 }), d.win(f, u, 8, 1.5, 2.4, { trim: TRIM, bars: 2, lights: 2 })]);
      if (!out(i)) {
        k.wall(WALL, f, -L / 2, L / 2, -5.5, 15.2, 0, [...holes, ...windows.map(({ u }) => d.win(f, u, 13, 1.3, 1.5, { trim: TRIM, bars: 1 }))]);
        k.mould(TRIM, f, -L / 2, L / 2, [[0, 14.8], [0.2, 15], [0.35, 15.2]]); continue;
      }
      k.wall(WALL, f, -L / 2, L / 2, -5.5, 12, 0, holes);
      if (slant) courses(WALL, f, -L / 2, L / 2, -5.5, 10.7); else { const [p, q] = side > 0 === west ? [1.1, west ? free - 0.4 : 1.1] : [west ? free - 0.4 : 1.1, 1.1]; courses(WALL, f, -L / 2, -L / 2 + p, -5.5, 10.7, holes); courses(WALL, f, L / 2 - q, L / 2, -5.5, 10.7, holes); }
      // A carved band, brackets and the main cornice.
      k.pane(CARVED, f, -L / 2, L / 2, 10.95, 11.45, 0.05); k.row(CARVED, f, -L / 2 + 0.2, L / 2 - 0.2, 1.93, 0.75, 10.98, 11.4, 0.05, 0.14); k.row(TRIM, f, -L / 2, L / 2, 0.96, 0.4, 11.5, 11.72, 0, 0.42);
      // Windows: a sill each, a frame of blocks around every other one on the ground floor, and a gable over one in each front.
      for (const { u, j } of windows) {
        for (const [y, w] of [[2.2, 1.75], [8, 1.5]]) k.block(TRIM, f, u - w / 2 - 0.18, u + w / 2 + 0.18, y - 0.2, y, 0, 0.14);
        if (j % 2) for (let c = 0; c < 6; c++) for (const e of [-1, 1]) { const w = c % 2 ? 0.28 : 0.45, [p, q] = e < 0 ? [u - 0.875 - w, u - 0.875] : [u + 0.875, u + 0.875 + w]; k.block(TRIM, f, p, q, 2.24 + c * 0.65, 2.8 + c * 0.65, 0, 0.09); }
        if (west && j === (side > 0 ? n - 2 : 1)) { k.block(TRIM, f, u - 1.45, u + 1.45, 6.3, 6.55, 0, 0.3); k.slab(TRIM, f, [[u - 1.5, 6.55], [u + 1.5, 6.55], [u, 7.35]], 0, 0.28); }
        rail(TRIM, f, u - 1.05, u + 1.05, 0.95, 1.85, 0.12, 0.42); k.row(TRIM, f, u - 1.25, u + 1.25, 2.3, 0.3, 0.3, 1.95, 0, 0.46);
        // The opening in the low wall in front of each top window.
        k.pane(CARVED, f, u - 1.1, u + 1.1, 12.45, 13.12, 0.01); k.row(TRIM, f, u - 1.1, u + 1.1, 0.27, 0.15, 12.45, 13.12, 0, 0.07);
      }
      k.wall(WALL, f, -L / 2, L / 2, 12, 13.4, 0);
    }
    // The cornice runs along the street sides, and stops at the court.
    for (const [i, f] of list.entries()) if (out(i)) { const [p, q] = [i - 1, i + 1].map((j) => (out((j + list.length) % list.length) ? 0.42 : 0)), L = f.long; k.mould(TRIM, f, -L / 2 - p, L / 2 + q, [[0, 11.45], [0.14, 11.7], [0.5, 11.78], [0.62, 12.02], [0, 12.08]]); k.mould(TRIM, f, -L / 2, L / 2, [[0, 13.22], [0.08, 13.25], [0.08, 13.4], [-0.4, 13.42]]); }
    // The set-back top floor and its flat walk.
    k.lid(LEAD, plan, 12.6);
    for (const [i, f] of sides(top).entries()) {
      if (!out(i)) continue;
      const g = list[i], shiftU = (f.mid[0] - g.mid[0]) * -g.out[1] + (f.mid[1] - g.mid[1]) * g.out[0], L = g.long, slant = Math.abs(f.out[0]) > 0.1 && Math.abs(f.out[1]) > 0.1, west = f.out[0] < -0.9, free = west ? 4.3 : 0, side = f.mid[1] > Y ? -1 : 1, a = -L / 2 + (side > 0 ? 0 : free) + 1, b = L / 2 - (side > 0 ? free : 0) - 1, n = slant || b - a < 2 ? 0 : max(1, round((b - a) / 3.85));
      k.wall(WALL, f, -f.long / 2, f.long / 2, 12.6, 15.25, 0, Array.from({ length: n }, (_, j) => d.win(f, a + ((b - a) / n) * (j + 0.5) - shiftU, 13.55, 1.3, 1.4, { trim: TRIM, bars: 1, lights: 2, deep: 0.2 })));
      k.mould(TRIM, f, -f.long / 2, f.long / 2, [[0, 14.95], [0.12, 15], [0.18, 15.2], [0.4, 15.3]]);
    }
    // One tile roof with a ridge at 18 m that turns the corners. `ends` pairs each corner of the eaves with a spot on the ridge.
    const at = (i) => { const [x, y] = eave[i]; return [x, 15.3, -y]; }, top3 = (i) => [ridge[i][0], 18, -ridge[i][1]];
    eave.forEach((_, i) => { const j = (i + 1) % eave.length, [p, q] = [ends[i], ends[j]]; if (p === undefined || q === undefined) return; if (p === q) s.tri(TILE, at(i), at(j), top3(p)); else s.quad(TILE, at(i), at(j), top3(q), top3(p)); });
    s.skin(TRIM, [lift(eave, 15.12), lift(eave, 15.3)], { cap: false }); k.lid(TRIM, eave, 15.12, true);
    for (let i = 0; i + 1 < ridge.length; i++) s.bar(TILE, top3(i), top3(i + 1), 0.3, 0.22);
  };
  {
    // Counterclockwise from the tower's court side. The four outer corners are cut off.
    let n = [[-19.8, 10.2], [-19.8, 41], [28.2, 41], [28.2, 34.8], [39.5, 34.8], [39.5, 52.9], [-31.6, 52.9], [-31.6, 10.2]]; n = chamfer(chamfer(chamfer(n, 6, 2.6), 5, 2.4), 4, 2.4);
    let m = [[-31.6, -12.4], [-31.6, -53.8], [40.2, -53.8], [40.2, -35.2], [28.6, -35.2], [28.6, -42.3], [-19.8, -42.3], [-19.8, -12.4]]; m = chamfer(chamfer(chamfer(m, 3, 2.4), 2, 2.4), 1, 2.6);
    const street = (f) => f.mid[0] < -30.5 || Math.abs(f.mid[1] - Y) > 49 || f.mid[0] > 38 || (f.mid[0] > 30 && Math.abs(f.mid[1] - Y) < 40);
    half(n, street, [[-25.25, 10.2], [-25.25, 46.5], [33.4, 46.5], [33.4, 40.6]], [0, 1, 2, 3, 3, 3, 2, 2, 1, 1, 0]);
    half(m, street, [[-25.25, -12.4], [-25.25, -47.6], [34, -47.6], [34, -41]], [0, 1, 1, 2, 2, 3, 3, 3, 2, 1, 0]);
  }
  // The covered walks around the court, with a lean-to roof of their own.
  const walk = (plan, top) => { for (const f of sides(plan)) { const n = floor(f.long / 4.2), step = f.long / max(1, n), holes = []; for (let i = 0; i < n; i++) { const u = -f.long / 2 + step * (i + 0.5); holes.push(d.win(f, u, 1, 2.9, 4.9, { arch: true, open: false, deep: 0.55, trim: TRIM, lights: 1 }), d.win(f, u, 7.2, 1.4, 2.6, { trim: TRIM, bars: 1 })); } k.wall(WALL, f, -f.long / 2, f.long / 2, 0, top, 0, holes); k.mould(TRIM, f, -f.long / 2, f.long / 2, [[0, 6.3], [0.18, 6.4], [0.18, 6.7], [0, 6.8]]); } };
  for (const w of walks) walk(w, 11.2);
  d.slope(TILE, [[-15.2, 10.5, 11.2], [-15.2, 30, 11.2], [-20, 30, 12.3], [-20, 10.5, 12.3]]); d.slope(TILE, [[-15.2, -31, 11.2], [-15.2, -12, 11.2], [-20, -12, 12.3], [-20, -31, 12.3]]);
  d.slope(TILE, [[-9.5, 36.5, 11.2], [17.5, 36.5, 11.2], [17.5, 41.2, 12.3], [-9.5, 41.2, 12.3]]); d.slope(TILE, [[17.5, -37.9, 11.2], [-9, -37.9, 11.2], [-9, -42.5, 12.3], [17.5, -42.5, 12.3]]);
  // The open arcade on Euclid Avenue.
  { const p = box(24.7, 30.7, -31, 30.8); for (const f of sides(p)) { const long = f.long > 20, n = long ? 13 : 1, step = f.long / n, holes = []; for (let i = 0; i < n; i++) holes.push(d.win(f, -f.long / 2 + step * (i + 0.5), i === 6 ? 0.9 : 1, long ? 3.2 : 2.8, long ? 4.9 : 4.4, { arch: true, open: true, deep: 0.7, trim: TRIM })); k.wall(WALL, f, -f.long / 2, f.long / 2, -1, 6.8, 0, holes); k.wall(WALL, { ...f, at: (u, y, o = 0) => f.at(-u, y, -0.7 - o) }, -f.long / 2, f.long / 2, 0.9, 6.3, 0, holes.map((h) => ({ ...h, u0: -h.u1, u1: -h.u0, deep: 0, fill: undefined }))); }
    k.lid(FLOOR, p, 1); k.lid(TRIM, grow(p, -0.7), 6.3, true); k.lid(LEAD, p, 6.8); d.parapet(TRIM, p, 6.8, 7.9, 0.3); k.ledge(TRIM, p, [[0, 6.2], [0.3, 6.5], [0.3, 6.8], [0, 6.9]]); }
  // Floor of the court, with its paths left plain.
  k.lid(FLOOR, box(-15.6, 24.7, -38.3, 36.9), 0.98);
  // Four stair towers, in the corners of the court: a bell-shaped stone roof and a dark open lantern.
  for (const [x, y] of stairs) {
    const h = 4.05, p = [[x - h + 1, y - h], [x + h - 1, y - h], [x + h, y - h + 1], [x + h, y + h - 1], [x + h - 1, y + h], [x - h + 1, y + h], [x - h, y + h - 1], [x - h, y - h + 1]];
    d.walls(WALL, p, -3, 18.6, [[2, 1.1, 2.4, {}], [7.4, 1.1, 2.6, { arch: true }], [13.2, 1.5, 3.4, { arch: true }]], 4, TRIM); d.cornice(TRIM, p, 18.9, 0.4, 0.8); k.lid(LEAD, p, 18.88);
    for (const [i, q] of grow(p, -0.1).entries()) { k.square(TRIM, ...q, [[0.28, 18.9], [0.28, 19.7]]); urn(TRIM, ...q, 19.7, 1.5, i % 2 ? 6 : 8); }
    k.turned(BELL, x, y, [[4, 18.9], [3.95, 19.3], [3.55, 20.2], [3.1, 21.1], [2.6, 21.9], [2.3, 22.4], [2.65, 22.5], [2.65, 22.8], [2.05, 22.85]], 8);
    for (let i = 0; i < 8; i++) { const a = rad(22.5 + i * 45); s.bar(BELL, [x + 4 * cos(a), 19.35, -(y + 4 * sin(a))], [x + 2.45 * cos(a), 22.35, -(y + 2.45 * sin(a))], 0.24, 0.2); k.turned(IRON, x + 1.62 * cos(a), y + 1.62 * sin(a), [[0.3, 22.8], [0.3, 23.2], [0.2, 23.3], [0.18, 25.5], [0.28, 25.8]], 8); }
    k.turned(IRON, x, y, [[1.85, 22.8], [1.85, 23.15], [1.3, 23.2]], 8); k.lid(DARK, circle(x, y, 1.8, 8, 22.5), 25.75, true); k.turned(IRON, x, y, [[1.8, 25.75], [1.85, 26.2], [2.15, 26.3], [2.15, 26.55], [1.8, 26.6]], 8);
    k.turned(BELL, x, y, [[1.8, 26.6], [1.72, 27.1], [1.4, 27.8], [0.85, 28.35], [0.3, 28.6], [0.45, 28.8], [0.22, 29], [0.42, 29.5], [0.18, 29.9], [0.3, 30.2], [0.1, 30.6], [0.16, 30.8], [0.03, 31.4]], 16);
  }

  // ----- The great tower. `X` and `Y` are its middle. -----
  const at = (r, a) => [X + r * cos(rad(a)), Y + r * sin(rad(a))], quarter = (list) => [0, 1, 2, 3].flatMap((q) => list.map(([a, b]) => { const c = [1, 0, -1, 0][q], e = [0, 1, 0, -1][q]; return [X + a * c - b * e, Y + a * e + b * c]; }));
  // First three floors: a square block with a porch on both fronts, cut by one wide passage and two narrow ones.
  const [WX, EX] = [-37.9, -14.1];
  const plan = (out, wide, step, broad) => {
    const up = [], down = [];
    // From the bottom right corner up to the top right one, going out over the porch and back.
    const steps = broad ? [[EX, broad], [EX + step, broad], [EX + step, wide], [EX + out, wide]] : [[EX, wide], [EX + out, wide]];
    for (const [x, w] of steps) up.push([x, Y - w]); for (const [x, w] of steps.toReversed()) up.push([x, Y + w]);
    for (const [x, w] of steps) down.push([WX + EX - x, Y + w]); for (const [x, w] of steps.toReversed()) down.push([WX + EX - x, Y - w]);
    return [[WX, -12.4], [EX, -12.4], ...up, [EX, 10.2], [WX, 10.2], ...down];
  };
  const body = plan(1.6, 2.75), entab = plan(2.5, 4.35, 1.3, 6.2), attic = plan(2.1, 4.2, 1.1, 6.05);
  for (const f of sides(body)) {
    const front = Math.abs(f.out[0]) > 0.9, e = Math.sign(f.out[0]), wide = f.long > 5 && f.long < 6, holes = [];
    if (front && wide) holes.push({ u0: -2.3, u1: 2.3, y0: 1, y1: 10.05, arch: true, open: true, deep: e < 0 ? EX - WX + 3.2 : 0, side: INSIDE });
    else if (front) { const u = (Math.sign(f.mid[1] - Y) * 8.4 + Y - f.mid[1]) * e; holes.push({ u0: u - 0.98, u1: u + 0.98, y0: 1, y1: 5.5, open: true, deep: e < 0 ? EX - WX : 0, side: INSIDE }, d.win(f, u, 7.75, 1.5, 2.4, { trim: TRIM, bars: 2, lights: 2 })); k.hoop(CARVED, f, [u, 6.9], [[0.62, 0], [0.62, 0.16], [0.4, 0.2], [0.02, 0.26]], 20); }
    else if (f.long > 15) for (const u of [-9.6, 9.6]) for (const [y, w, h] of [[2.2, 1.6, 3.9], [8, 1.4, 2.4]]) holes.push(d.win(f, u, y, w, h, { trim: TRIM, bars: 2 }));
    k.wall(WALL, f, -f.long / 2, f.long / 2, -1, 10.5, 0, holes);
    if (wide && front) { hoop(TRIM, f, 0, 7.75, 2.3, 0.42, 0.14, 1); k.slab(CARVED, f, [[-0.42, 10], [0.42, 10], [0.55, 10.5], [-0.55, 10.5]], 0, 0.5); } else courses(WALL, f, -f.long / 2, f.long / 2, 0.4, 10.4, holes);
  }
  k.lid(FLOOR, box(WX - 1.6, EX + 1.6, Y - 2.3, Y + 2.3), 1); for (const t of [-8.4, 8.4]) k.lid(FLOOR, box(WX, EX, Y + t - 0.98, Y + t + 0.98), 1);
  k.lid(TRIM, entab, 10.4, true); s.skin(TRIM, [lift(entab, 10.4), lift(entab, 11.6)], { cap: false });
  for (const f of sides(entab)) if (f.long > 1) { k.pane(CARVED, f, -f.long / 2, f.long / 2, 10.95, 11.45, 0.03); k.row(CARVED, f, -f.long / 2, f.long / 2, 1.6, 0.8, 10.98, 11.42, 0.03, 0.14); k.row(TRIM, f, -f.long / 2, f.long / 2, 0.9, 0.38, 11.5, 11.72, 0, 0.4); }
  k.ledge(TRIM, entab, [[0, 11.45], [0.14, 11.7], [0.5, 11.78], [0.6, 12.02], [-0.6, 12.1]]);
  s.skin(WALL, [lift(attic, 12), lift(attic, 15.35)], { cap: false }); k.lid(FLOOR, attic, 15.35); k.ledge(TRIM, attic, [[0, 15], [0.18, 15.15], [0.18, 15.4], [-0.1, 15.42]]);
  for (const f of sides(attic)) {
    const L = f.long, front = Math.abs(f.out[0]) > 0.9; if (Math.abs(f.out[1]) > 0.9 && L > 15) { for (const e of [-1, 1]) rail(TRIM, f, e < 0 ? -L / 2 : 5.8, e < 0 ? -5.8 : L / 2, 15.4, 16.6); continue; }
    if (L < 3) { k.block(WALL, f, -L / 2, L / 2, 15.4, 16.6, -0.4, 0); continue; }
    rail(TRIM, f, -L / 2 + 0.9, L / 2 - 0.9, 15.4, 16.6); for (const e of [-1, 1]) k.block(WALL, f, e < 0 ? -L / 2 : L / 2 - 0.9, e < 0 ? -L / 2 + 0.9 : L / 2, 15.4, 16.65, -0.5, 0.04);
    // Carved panels with garlands beside the porch.
    if (front && L < 6.5 && Math.abs(f.mid[1] - Y) > 5) { const u = (Math.sign(f.mid[1] - Y) * 8.4 + Y - f.mid[1]) * Math.sign(f.out[0]); k.block(CARVED, f, u - 1, u + 1, 13.1, 14.6, 0, 0.07); for (const e of [-0.44, 0.44]) k.hoop(CARVED, f, [u + e, 14.35], [[0.42, 0.07], [0.38, 0.18], [0.24, 0.18], [0.2, 0.07]], 10, 0.5, 1); for (const e of [-0.86, 0, 0.86]) k.block(CARVED, f, u + e - 0.09, u + e + 0.09, 13.5, 14.45, 0.07, 0.19); }
  }
  for (const x of [WX + 1, EX - 1]) for (const y of [-11.4, 9.2]) { k.square(TRIM, x, y, [[0.8, 15.4], [0.8, 16.75], [0.95, 16.8], [0.95, 16.95]]); k.turned(CARVED, x, y, [[0.75, 16.95], [0.72, 17.4], [0.5, 17.8], [0.2, 18.1], [0.02, 18.15]], 12); }
  // Porches: two pairs of columns cut like the wall's courses, the inner ones farther out.
  for (const e of [-1, 1]) for (const [t, out] of [[3.45, 1.7], [5.35, 0.45]]) for (const m of [-1, 1]) {
    const x = (e < 0 ? WX : EX) + e * out, y = Y + m * t, drums = Array.from({ length: 12 }, (_, i) => { const r = 0.76 - 0.008 * i, y0 = 2.45 + i * 0.6; return [[r - 0.07, y0], [r, y0 + 0.05], [r, y0 + 0.52], [r - 0.07, y0 + 0.57]]; }).flat();
    d.solid(TRIM, box(x - 0.92, x + 0.92, y - 0.92, y + 0.92), -1, 2.1); k.turned(TRIM, x, y, [[0.92, 2.1], [0.92, 2.25], [0.8, 2.4], ...drums, [0.68, 9.75], [0.9, 10], [0.9, 10.1]], 18); d.solid(TRIM, box(x - 0.92, x + 0.92, y - 0.92, y + 0.92), 10.1, 10.42);
  }
  // The gable over the way in, with the carved shield and urns above it, on Garfield Avenue only.
  { const f = sides(entab).find((q) => q.out[0] < -0.9 && q.long > 8 && q.long < 9), g = { ...f, at: (u, y, o = 0) => f.at(u, y, o - 0.25) };
    k.slab(TRIM, f, [[-4.35, 12.05], [4.35, 12.05], [0, 13.75]], -0.7, 0); k.slab(CARVED, f, [[-2.6, 12.2], [2.6, 12.2], [0, 13.25]], 0, 0.16);
    k.slab(TRIM, f, [[-4.95, 12.06], [0, 13.72], [4.95, 12.06], [4.95, 12.36], [0, 14.05], [-4.95, 12.36]], -0.7, 0.5);
    const both = (l) => [...l, ...l.filter(([u]) => u).map(([u, y]) => [-u, y]).toReversed()], ball = (u, y, r, d1 = 0.35) => k.hoop(CARVED, g, [u, y], [[r, -0.6], [r, 0], [r * 0.8, d1 * 0.65], [r * 0.45, d1 * 0.95], [0.02, d1]], 12);
    for (const e of [-1, 1]) { const spot = (u) => (([x, , z]) => [x, -z])(f.at(e * u, 0, -0.45)); urn(CARVED, ...spot(2.95), 13.05, 2.7, 14); k.turned(CARVED, ...spot(1.75), [[0.22, 13.5], [0.3, 14], [0.36, 16], [0.44, 16.3], [0.3, 16.5], [0.05, 16.8]], 10); }
    k.slab(CARVED, g, both([[0, 13.8], [1.5, 13.7], [2.1, 14.2], [2, 14.9], [2.3, 15.5], [2.1, 16.2], [2.2, 16.8], [1.7, 17.4], [1.2, 17.6], [1, 18.1], [0.6, 18.25]]), -0.75, 0);
    k.slab(CARVED, g, both([[0, 14.2], [0.75, 14.6], [1.1, 15.3], [1, 16.4], [1.15, 17], [0.6, 17.2]]), 0, 0.3); k.slab(TRIM, g, both([[0, 14.5], [0.6, 14.8], [0.85, 15.4], [0.78, 16.4], [0.4, 16.85]]), 0.3, 0.4);
    ball(0, 17.35, 0.48, 0.6); for (const e of [-1, 1]) for (const [u, y, r, h] of [[1.5, 14.2, 0.62, 0.2], [1.75, 15.1, 0.6, 0.28], [1.6, 16, 0.6, 0.18], [1.65, 16.75, 0.58, 0.3], [0.95, 17.45, 0.6, 0.22], [2.4, 14, 0.45, 0.2]]) ball(e * u, y, r, h);
    k.slab(CARVED, g, both([[0, 18.1], [0.7, 18.1], [0.95, 18.8], [0.55, 18.65], [0.3, 18.95]]), -0.6, 0.2); }
  // Steps on Garfield Avenue.
  { for (const [x, h] of [[-43.6, 0.15], [-43, 0.3], [-42.4, 0.45]]) d.solid(FLOOR, box(x, WX, -12, 9.8), -1, h); for (const [x, h] of [[-41.2, 0.64], [-40.8, 0.82], [-40.4, 1]]) d.solid(FLOOR, box(x, WX, Y - 2.5, Y + 2.5), -1, h); for (const t of [-8.4, 8.4]) for (const [x, h] of [[-39.1, 0.64], [-38.7, 0.82], [-38.3, 1]]) d.solid(FLOOR, box(x, WX, Y + t - 1.6, Y + t + 1.6), -1, h); }
  // The links to the wings, with two tall pointed pylons each.
  for (const m of [-1, 1]) {
    const a = Y + m * 9.5, b = Y + m * 15.4, p = box(-31, -20.5, min(a, b), max(a, b)); d.solid(WALL, p, 12, 19.35, LEAD); k.ledge(TRIM, p, [[0, 18.9], [0.15, 19.05], [0.15, 19.35], [-0.2, 19.38]]);
    for (const x of [-30.25, -21.6]) { const y = Y + m * 13; k.square(WALL, x, y, [[1.47, 11.9], [1.47, 19.85], [1.55, 19.9], [1.55, 20.1], [1.3, 20.2], [0.85, 21], [0.8, 21.1], [0.36, 24.5], [0.45, 24.6], [0.45, 24.75]]); urn(TRIM, x, y, 24.75, 1.65, 12); }
  }
  // Fourth floor: the foot of the open stage, with a tall pedestal under each pair of columns.
  const bow4 = (r, half) => [[r * Math.SQRT1_2 + half * Math.SQRT1_2, r * Math.SQRT1_2 - half * Math.SQRT1_2], [r * Math.SQRT1_2 - half * Math.SQRT1_2, r * Math.SQRT1_2 + half * Math.SQRT1_2]];
  /** The plan of the stage: four flat fronts, piers that step forward beside them, and hollow sides between. */
  const stage = (flat, pier, t0, t1, hollow, back) => quarter([[flat, -t0], [flat, t0], [pier, t0], [pier, t1], ...(back ? [[back, t1]] : []), ...bow4(hollow, 1.7), ...(back ? [[t1, back]] : []), [t1, pier], [t0, pier]]);
  const foot = stage(9.9, 11.3, 2.75, 6, 10.9), wall5 = stage(9.7, 10, 2.7, 5.75, 10.6), over = stage(10, 11.1, 2.75, 5.9, 10.95);
  const isHollow = (f) => Math.abs(Math.abs(f.out[0]) - Math.abs(f.out[1])) < 0.02 && f.long > 3, isFront = (f) => f.long > 5 && f.long < 6.3;
  for (const f of sides(foot)) k.wall(WALL, f, -f.long / 2, f.long / 2, 15.3, 20.3, 0, isHollow(f) ? [d.win(f, 0, 16.9, 1.7, 1.2, { trim: TRIM, bars: 1 })] : []);
  k.lid(FLOOR, foot, 20.3); k.ledge(TRIM, foot, [[0, 16.2], [0.12, 16.1], [0.12, 15.35]].toReversed());
  for (let q = 0; q < 4; q++) for (const m of [-1, 1]) {
    const c = [1, 0, -1, 0][q], e = [0, 1, 0, -1][q], put = (a, b) => [X + a * c - b * e, Y + a * e + b * c], part = (a0, a1, b0, b1) => { const l = [put(a0, b0), put(a1, b0), put(a1, b1), put(a0, b1)]; return l; }, [b0, b1] = m > 0 ? [2.75, 6] : [-6, -2.75], ped = part(9.2, 11.3, b0, b1);
    d.solid(WALL, ped, 20.2, 22.2); k.ledge(TRIM, ped, [[0, 21.8], [0.12, 21.95], [0.12, 22.2], [-0.3, 22.25]]);
    for (const b of [3.55, 5.1]) k.turned(TRIM, ...put(10.55, m * b), [[0.74, 22.2], [0.74, 22.4], [0.6, 22.6], [0.6, 23], [0.57, 26], [0.5, 29.5], [0.54, 29.55], [0.54, 29.7], [0.66, 30.05], [0.76, 30.15], [0.76, 30.35]], 20);
  }
  // Fifth stage: four great arches and four narrow ones with a square window above, all open to the air.
  { const inner = quarter([[8.6, -3.562], [8.6, 3.562]]);
    const front = () => [{ u0: -2.05, u1: 2.05, y0: 20.3, y1: 28.5, arch: true, open: true, deep: 1.1, side: TRIM }], side = () => [{ u0: -1.05, u1: 1.05, y0: 20.3, y1: 26.1, arch: true, open: true, deep: 2, side: TRIM }, { u0: -0.85, u1: 0.85, y0: 28, y1: 30, deep: 2, side: TRIM }];
    for (const f of sides(wall5)) {
      const holes = isFront(f) ? front() : isHollow(f) ? side() : [], L = f.long; k.wall(WALL, f, -L / 2, L / 2, 20.3, 30.35, 0, holes);
      if (isFront(f)) { hoop(TRIM, f, 0, 26.45, 2.05, 0.35, 0.12, 20.3); hoop(TRIM, f, 0, 26.45, 2.4, 0.4, 0.22); k.slab(CARVED, f, [[-0.3, 28.4], [0.3, 28.4], [0.5, 29.9], [-0.5, 29.9]], 0, 0.45); rail(TRIM, f, -2.05, 2.05, 20.3, 21.45, -0.45, -0.1); }
      if (isHollow(f)) { hoop(TRIM, f, 0, 25.05, 1.05, 0.3, 0.12, 20.3); rail(TRIM, f, -1.05, 1.05, 20.3, 21.3, -0.45, -0.1); for (const [y0, y1] of [[27.65, 27.85], [30, 30.15]]) k.block(TRIM, f, -1.15, 1.15, y0, y1, 0, 0.14); for (const e of [-1, 1]) k.block(TRIM, f, e < 0 ? -1.75 : 1.4, e < 0 ? -1.4 : 1.75, 20.3, 30.2, 0, 0.16); }
    }
    for (const [i, f] of sides(inner).entries()) k.wall(INSIDE, { ...f, at: (u, y, o = 0) => f.at(-u, y, -o) }, -f.long / 2, f.long / 2, 20.3, 30.35, 0, (i % 2 ? side() : front()).map((h) => ({ ...h, u0: -h.u1, u1: -h.u0, deep: 0 })));
    k.lid(DARK, inner, 30.3, true); }
  k.lid(TRIM, over, 30.35, true); s.skin(TRIM, [lift(over, 30.35), lift(over, 31.4)], { cap: false }); k.ledge(TRIM, over, [[0, 30.8], [0.08, 30.85], [0.08, 31], [0.2, 31.1], [0.5, 31.35], [0.62, 31.7], [-0.5, 31.85]]); k.lid(FLOOR, over, 31.8);
  for (const f of sides(over)) if (f.long > 2) k.row(TRIM, f, -f.long / 2, f.long / 2, 0.36, 0.2, 31.05, 31.25, 0.05, 0.28);
  for (const f of sides(shift(over, () => -0.25))) if (isFront(f) || isHollow(f)) rail(TRIM, f, -f.long / 2, f.long / 2, 31.8, 33.55); else if (f.long > 1.2) k.block(TRIM, f, -f.long / 2, f.long / 2, 31.8, 33.55, -0.5, 0);
  for (let q = 0; q < 4; q++) for (const m of [-1, 1]) {
    const c = [1, 0, -1, 0][q], e = [0, 1, 0, -1][q], put = (a, b) => [X + a * c - b * e, Y + a * e + b * c], [x, y] = put(9.8, m * 4.45);
    k.square(TRIM, x, y, [[1.12, 31.8], [1.12, 33.5], [1.22, 33.6], [1.22, 33.75], [0.85, 33.85], [0.8, 34.4], [0.62, 34.75], [0.56, 34.9], [0.3, 37.1], [0.36, 37.2], [0.3, 37.35]], q * 90); k.turned(TRIM, x, y, [[0.2, 37.35], [0.33, 37.65], [0.25, 37.95], [0.02, 38.15]], 10);
  }
  /** A round wall with arches: each one takes a stretch of angles, and the wall is cut along the curve. `only` keeps a band beside each arch. */
  const ring = (m, r, inner, y0, y1, arches, only) => {
    const N = 192, step = 360 / N, w = (q, a, y) => { const [e, n] = at(q, a); return [e, y, -n]; }, off = (a, mid) => Math.abs(((a - mid + 540) % 360) - 180);
    const open = (a) => { for (const [mid, half, foot, spring, rise] of arches) { const g = off(a, mid); if (g <= half + 1e-6) return [foot, spring + rise * Math.sqrt(max(0, 1 - (g / half) ** 2))]; } return undefined; };
    const crown = (a) => { if (!only) return y1; const [mid, half, , spring, rise] = arches.toSorted((p, q) => off(a, p[0]) - off(a, q[0]))[0], g = off(a, mid) / (half + only[0]); return spring + (rise + only[1]) * Math.sqrt(max(0, 1 - g * g)); };
    for (let i = 0; i < N; i++) {
      const a = i * step, b = a + step, mid = open(a + step / 2), pa = open(a), pb = open(b); if (only && !arches.some((q) => off(a + step / 2, q[0]) < q[1] + only[0])) continue;
      const strip = (l0, l1, h0, h1) => { s.quad(m, w(r, a, l0), w(r, b, l1), w(r, b, h1), w(r, a, h0)); if (!only) s.quad(m, w(inner, b, l1), w(inner, a, l0), w(inner, a, h0), w(inner, b, h1)); else s.quad(m, w(r, a, h0), w(r, b, h1), w(inner, b, h1), w(inner, a, h0)); }, [t0, t1] = [crown(a), crown(b)];
      if (!mid) { strip(y0, y0, t0, t1); if (only) for (const [q, g, y] of [[a, a - step / 2, t0], [b, b + step / 2, t1]]) if (open(g) === undefined && !arches.some((z) => off(g, z[0]) < z[1] + only[0])) (q === a ? s.quad(m, w(inner, q, y0), w(r, q, y0), w(r, q, y), w(inner, q, y)) : s.quad(m, w(r, q, y0), w(inner, q, y0), w(inner, q, y), w(r, q, y))); continue; }
      const f = mid[0], h0 = pa?.[1] ?? mid[1], h1 = pb?.[1] ?? mid[1];
      if (f > y0) { strip(y0, y0, f, f); s.quad(m, w(r, a, f), w(r, b, f), w(inner, b, f), w(inner, a, f)); }
      strip(h0, h1, t0, t1); s.quad(m, w(inner, a, h0), w(inner, b, h1), w(r, b, h1), w(r, a, h0));
      for (const [q, y, edge] of [[a, h0, !open(a - step / 2)], [b, h1, !open(b + step / 2)]]) if (edge) (q === a ? s.quad(m, w(r, q, f), w(inner, q, f), w(inner, q, y), w(r, q, y)) : s.quad(m, w(inner, q, f), w(r, q, f), w(r, q, y), w(inner, q, y)));
    }
  };
  // Sixth stage: a round wall with eight arched openings, and flat strips between them.
  { const arches = Array.from({ length: 8 }, (_, i) => [i * 45, 7.5, 32.4, 37.3, 1.2]);
    ring(WALL, 8.95, 8.1, 31.8, 39.3, arches); ring(TRIM, 9.07, 8.9, 32.4, 39, arches, [1.875, 0.32]);
    for (let i = 0; i < 8; i++) for (const o of [14.5, 18.5, 26.5, 30.5]) { const a = rad(i * 45 + o), t = 0.2, p = [[8.85, -t], [9.1, -t], [9.1, t], [8.85, t]].map(([r, g]) => [X + r * cos(a) - g * sin(a), Y + r * sin(a) + g * cos(a)]); d.solid(TRIM, p, 31.9, 38.9); }
    s.skin(DARK, [lift(circle(X, Y, 7.95, 48), 31.8), lift(circle(X, Y, 7.95, 48), 39.3)], { cap: false });
    k.ledge(TRIM, circle(X, Y, 8.95, 96), [[0, 38.6], [0.12, 38.7], [0.12, 38.9], [0.3, 39.2], [0.55, 39.4], [0.6, 39.8], [-0.1, 39.9], [-0.1, 40.35], [-0.6, 40.4]]);
    for (let i = 0; i < 8; i++) { const a = 22.5 + i * 45, [x, y] = at(8.85, a); k.square(TRIM, x, y, [[0.6, 39.8], [0.6, 40.7], [0.42, 40.85], [0.3, 41.1]], a); urn(TRIM, x, y, 41.1, 1.95, 10); } }
  // The dome, with rows of small tiles in four shades and no ribs. The scan gives its curve.
  { const curve = [[8.6, 40.3], [8.5, 41.3], [8.26, 42.5], [7.97, 43.5], [7.6, 44.5], [7.05, 45.5], [6.35, 46.5], [5.9, 47], [5.35, 47.5], [4.75, 48], [4.2, 48.4]], rows = [];
    for (let j = 0; j + 1 < curve.length; j++) { const [[r0, h0], [r1, h1]] = [curve[j], curve[j + 1]], n = max(1, round(hypot(r1 - r0, h1 - h0) / 0.36)); for (let i = 0; i < n; i++) rows.push([r0 + ((r1 - r0) * i) / n, h0 + ((h1 - h0) * i) / n]); }
    rows.push(curve.at(-1));
    const N = 96, w = (r, h, i) => { const [e, n] = at(r, (i * 360) / N); return [e, h, -n]; };
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) { const o = i + (j % 2) / 2, [[r0, h0], [r1, h1]] = [rows[j], rows[j + 1]]; s.quad(SCALES[(i * 7 + j * 5 + ((i * j) % 3)) % 4], w(r0 + 0.05, h0, o), w(r0 + 0.05, h0, o + 1), w(r1, h1 + 0.03, o + 1), w(r1, h1 + 0.03, o)); } }
  // The lantern, all in green copper: a flared foot, a railing, eight posts and a ribbed cap under a stone urn.
  k.turned(COPPER, X, Y, [[4.45, 48.25], [4.45, 48.5], [4.1, 48.8], [3.95, 49.3], [3.95, 49.6], [2.6, 49.65]], 48);
  { const eight = (r) => circle(X, Y, r / cos(PI / 8), 8, 22.5); for (const f of sides(eight(3.6))) { const L = f.long / 2; rail(PATINA, f, -L + 0.3, L - 0.3, 49.6, 51.1, -0.22, 0); }
    for (let i = 0; i < 8; i++) { const a = 22.5 + i * 45; k.square(PATINA, ...at(3.78, a), [[0.3, 49.6], [0.3, 51.2], [0.1, 51.35]], a); k.square(COPPER, ...at(2.95, a), [[0.42, 49.6], [0.42, 50.4], [0.33, 50.5], [0.33, 54.5], [0.44, 54.7], [0.44, 54.9]], a); }
    const p = eight(2.75); k.lid(DARK, p, 54.5, true); s.skin(COPPER, [lift(p, 54.3), lift(p, 55)], { cap: false }); k.ledge(COPPER, p, [[0, 54.8], [0.3, 54.95], [0.62, 55.15], [0.62, 55.45], [-0.3, 55.6]]);
    k.turned(PATINA, X, Y, [[2.6, 55.5], [2.6, 55.9], [2.4, 56], [2.32, 56.5], [2.05, 57.2], [1.6, 57.8], [1.05, 58.25], [0.5, 58.45]], 32);
    for (let i = 0; i < 16; i++) for (const [[r0, h0], [r1, h1]] of [[[2.42, 56], [2.34, 56.5]], [[2.34, 56.5], [2.07, 57.2]], [[2.07, 57.2], [1.62, 57.8]], [[1.62, 57.8], [1.07, 58.25]]]) { const [p0, p1] = [[r0, h0], [r1, h1]].map(([r, h]) => { const [e, n] = at(r, i * 22.5); return [e, h, -n]; }); s.bar(COPPER, p0, p1, 0.13, 0.12); }
    k.turned(BELL, X, Y, [[0.62, 58.4], [0.62, 58.65], [0.36, 58.9], [0.62, 59.3], [0.88, 59.9], [0.82, 60.5], [0.45, 61], [0.24, 61.15], [0.24, 61.35], [0.42, 61.6], [0.42, 61.95], [0.22, 62.35], [0.04, 62.8]], 20); }
  return [34.14766, -118.14358];
}
function within([x, y], r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }

// ---------- The Castle Green ----------
function castle(k) {
  const { s } = k, d = kit(k), WALL = "paint #dccba6", TRIM = "stone #ece2ca", TILE = "slate #b36a55", FLAT = "concrete #c8b68e", PALE = "concrete #d5d3cc";
  const rows = (top) => { const out = [[1, 1.6, 3.2, { arch: true, bars: 1 }]]; for (let y = 5.6; y + 2.4 < top - 0.4; y += 3.75) out.push([y, 1.15, 2, { bars: 1 }]); return out; };
  const north = box(-22.4, -5.8, 12, 34.2), south = box(-22.4, -6.4, -21, -11.2), middle = box(-22.5, -6.7, -11.3, 12.2);
  for (const [p, top] of [[north, 23.6], [south, 23.6], [middle, 27.4]]) { d.walls(WALL, p, -0.5, top, rows(top), 3.2, TRIM); k.lid(FLAT, p, top); d.cornice(TRIM, p, top, 0.6, 0.9); d.parapet(TRIM, p, top, top + 0.7, 0.3); k.ledge(TRIM, p, [[0, 4.9], [0.15, 5], [0.15, 5.2], [0, 5.3]]); }
  // Pent roofs of tile along the east side, the stairs' roof, and the low pale roof over the middle.
  d.slope(TILE, [[-5.4, 12.8, 22.7], [-5.4, 22.6, 22.7], [-11, 22.6, 24.5], [-11, 12.8, 24.5]]); d.slope(TILE, [[-6, -20.6, 22.7], [-6, -11, 22.7], [-11, -11, 24.5], [-11, -20.6, 24.5]]);
  d.solid(WALL, box(-19.8, -11.8, 16.2, 24), 23.6, 25.2, FLAT); d.hip(PALE, TRIM, -21.8, -7.4, -10.5, 11.4, 27.7, 29.8, { cut: 0.01 });
  // Two small domed turrets.
  for (const y of [8.9, -7.4]) { const p = circle(-9.4, y, 2.75, 16, 11.25); d.walls(WALL, p, 27.4, 29.2, [[27.9, 0.6, 1, { arch: true, lights: 1 }]], 1.1, TRIM); d.cornice(TRIM, p, 29.4, 0.35, 0.5); k.turned(TILE, -9.4, y, [[2.95, 29.4], [2.75, 30.1], [2.2, 30.9], [1.4, 31.5], [0.6, 31.8], [0.12, 31.9], [0.03, 32.1]], 24); }
  // The two round towers on the south side, seven floors under low domes.
  for (const [x, y] of [[-20.4, -26.1], [-9.4, -25.9]]) {
    const p = circle(x, y, 5.1, 20, 9);
    d.walls(WALL, p, -0.5, 25.4, [[1, 1.05, 3.1, { arch: true, lights: 1 }], ...[5.6, 9.35, 13.1, 16.85].map((h) => [h, 0.95, 2.1, { lights: 1, bars: 1 }]), [20.9, 1.1, 3.3, { arch: true, lights: 1 }]], 1.5, TRIM);
    for (const h of [5, 20.3]) k.ledge(TRIM, p, [[0, h - 0.2], [0.25, h], [0.25, h + 0.2], [0, h + 0.3]]);
    k.ledge(TRIM, p, [[0, 25], [0.3, 25.5], [0.55, 25.8], [0.55, 26.1], [0, 26.15]]);
    k.turned(TILE, x, y, [[5.65, 26.1], [4.9, 26.45], [3.7, 27], [2.3, 27.7], [1, 28.1], [0.25, 28.2], [0.2, 28.6], [0.03, 28.9]], 32);
  }
  // Verandas: open arches under a flat roof, on the south and the east, and the round one on the west.
  const porch = (p, y1, n) => { for (const f of sides(p)) { const c = max(1, round(f.long / n)), step = f.long / c, holes = []; for (let i = 0; i < c && f.long > 1; i++) holes.push(d.win(f, -f.long / 2 + step * (i + 0.5), 0.6, step - 0.75, min(y1 - 1.5, 4.2), { arch: true, open: true, deep: 0.4, trim: TRIM })); k.wall(WALL, f, -f.long / 2, f.long / 2, -0.5, y1 - 0.4, 0, holes); } k.lid(FLAT, p, 0.6); k.lid(TRIM, p, y1 - 0.6, true); k.lid(TILE, p, y1 - 0.4); d.parapet(TRIM, p, y1 - 0.4, y1 + 0.3, 0.3); d.cornice(TRIM, p, y1 - 0.3, 0.3, 0.5); };
  porch(box(-20.4, -8.3, -35.2, -30.6), 5.5, 3); porch(box(-6.7, -2.3, 0.4, 25), 6, 3.5); porch(box(-6.4, -2.3, -22.4, -6.4), 6, 3.2);
  { const p = [...circle(-23.4, 9.6, 8.1, 28).filter(([x]) => x < -22.4), [-22.3, 1.6], [-22.3, 17.6]].sort((a, b) => Math.atan2(a[1] - 9.6, a[0] + 23.4 + 1e-9) - Math.atan2(b[1] - 9.6, b[0] + 23.4 + 1e-9)); d.walls(WALL, p, -0.5, 6.1, [[0.8, 1.3, 3.6, { arch: true }]], 1.75, TRIM); k.lid(FLAT, p, 6.1); d.cornice(TRIM, p, 6.2, 0.3, 0.5); d.parapet(TRIM, p, 6.2, 6.9, 0.25); }
  // What is left of the covered bridge that crossed Raymond Avenue: arches below, a walkway above, a tile roof and a domed pavilion.
  { const y0 = -5.6, y1 = -0.4, FLOOR = 4.7;
    for (const [f, a, b] of [[{ at: (u, h, o = 0) => [u, h, -(y0 - o)] }, -2.3, 23], [{ at: (u, h, o = 0) => [-u, h, -(y1 + o)] }, -23, 2.3]]) { const n = 6, step = (b - a) / n, holes = []; for (let i = 0; i < n; i++) { const u = a + step * (i + 0.5); holes.push(d.win(f, u, 0.05, 3, 4, { arch: true, open: true, deep: 0.5, trim: TRIM })); for (const o of [-1.05, 1.05]) holes.push(d.win(f, u + o, 5.6, 1.4, 2.4, { arch: true, open: true, deep: 0.3, trim: TRIM })); } k.wall(WALL, f, a, b, -0.3, 8.6, 0, holes); k.mould(TRIM, f, a, b, [[0, FLOOR - 0.3], [0.2, FLOOR - 0.1], [0.2, FLOOR + 0.2], [0, FLOOR + 0.3]]); }
    k.lid(TRIM, box(-2.3, 23, y0 + 0.3, y1 - 0.3), FLOOR - 0.2, true); k.lid(FLAT, box(-2.3, 23, y0 + 0.3, y1 - 0.3), FLOOR);
    d.hip(TILE, TRIM, -6.7, 24.2, y0 - 0.4, y1 + 0.4, 8.85, 9.9, { cut: 0 }); d.hip(TILE, TRIM, 8.4, 13.5, y0 - 1.3, y1 + 1.3, 8.85, 9.9, { cut: 0, along: "y" });
    const p = circle(27.2, -2.9, 4, 8, 22.5); for (const f of sides(p)) { k.wall(WALL, f, -f.long / 2, f.long / 2, -0.3, 9.9, 0, [d.win(f, 0, 0.05, 2.1, 3.9, { arch: true, open: true, deep: 0.4, trim: TRIM }), d.win(f, 0, 5.6, 1.9, 3, { arch: true, open: true, deep: 0.3, trim: TRIM })]); k.mould(TRIM, f, -f.long / 2, f.long / 2, [[0, FLOOR - 0.3], [0.2, FLOOR - 0.1], [0.2, FLOOR + 0.2], [0, FLOOR + 0.3]]); }
    k.lid(TRIM, grow(p, -0.3), FLOOR - 0.2, true); k.lid(FLAT, grow(p, -0.3), FLOOR); d.cornice(TRIM, p, 10.1, 0.35, 0.6); k.turned(TILE, 27.2, -2.9, [[4.5, 10.1], [3.8, 10.8], [2.9, 11.7], [1.8, 12.7], [0.7, 13.2], [0.2, 13.4], [0.2, 13.8], [0.03, 14.3]], 24); }
  return [34.14397, -118.14929];
}

// ---------- The Gamble House ----------
/** Broad, low gables with deep eaves. Drawn along its own walls, then turned. */
function gamble(k) {
  const { s } = k, d = kit(k), WALL = "wood #63553f", BEAM = "wood #4e3f30", ENDS = "wood #8d7455", SASH = "wood #8b3f24", ROOF = "slate #746b60", BRICK = "brick #8d5a45", STACK = "brick #ad8262", FLOOR = "brick #96664e", SHADE = "wood #40362a", STONE = "stone #b5a88f";
  const lit = { bars: 0, deep: 0.18, lights: 3 }, rows = [[1.1, 2, 1.7, lit], [4, 1.8, 1.35, lit]];
  // The terrace on the garden side, about 1 m up.
  { const p = [[-17.2, -1], [-9, -1], [-9, 13.6], [-6, 15.2], [-10.5, 14.6], [-15, 10.8], [-17.4, 5]]; s.skin(BRICK, [lift(p, -0.4), lift(p, 1)], { cap: false }); k.lid(FLOOR, p, 0.8); d.parapet(BRICK, p, 0.8, 1.4, 0.4); }
  const house = [[-12.5, -11.6], [-3, -11.6], [-3, -14.6], [6.3, -14.6], [6.3, -10], [10.9, -10], [10.9, -2.4], [8.3, -2.4], [8.3, 7.8], [2, 7.8], [2, 12.8], [-8.4, 12.8], [-8.4, 5], [-12.5, 5]];
  // The street front has its own windows: [meters right of the wall's middle, sill, width, height, lights].
  const front = (f) => (f.out[0] < 0.9 ? undefined : Math.abs(f.mid[0] - 10.9) < 0.1 ? [[-0.1, 4, 3.1, 1.3, 5], [-0.8, 1.2, 2.6, 1.3, 5], [2.4, 1.9, 1.1, 0.8, 2]] : Math.abs(f.mid[0] - 8.3) < 0.1 ? [[-1.9, 3.95, 2.8, 1.25, 5], [3, 3.95, 2.75, 1.25, 5], [1.5, 0.3, 0.85, 2, 1], [3.9, 1.6, 1.1, 0.7, 2]] : undefined);
  for (const f of sides(house)) {
    const own = front(f), n = floor(f.long / 3.2 + 0.25), step = f.long / max(1, n), holes = own ? own.map(([u, y, w, h, lights]) => d.win(f, u, y, w, h, { trim: SASH, deep: 0.18, lights })) : rows.flatMap(([y, w, h, o]) => (w < step - 0.2 ? Array.from({ length: n }, (_, i) => d.win(f, -f.long / 2 + step * (i + 0.5), y, w, h, { trim: SASH, ...o })) : []));
    k.wall(WALL, f, -f.long / 2, f.long / 2, -0.8, 6.3, 0, holes);
    // A red-brown frame and a sill beam around each window.
    for (const h of holes) for (const [u0, u1, y0, y1] of [[h.u0 - 0.1, h.u1 + 0.1, h.y1 - 0.04, h.y1 + 0.1], [h.u0 - 0.1, h.u1 + 0.1, h.y0, h.y0 + 0.1], [h.u0 - 0.1, h.u0 + 0.05, h.y0, h.y1], [h.u1 - 0.05, h.u1 + 0.1, h.y0, h.y1]]) k.block(SASH, f, u0, u1, y0, y1, 0, 0.05);
    for (const h of holes) k.block(BEAM, f, h.u0 - 0.2, h.u1 + 0.2, h.y0 - 0.16, h.y0, 0, 0.12);
  }
  k.lid(SHADE, house, 6.25); k.ledge(STONE, house, [[0.12, -0.8], [0.12, 0.2], [0, 0.3]]);
  /** A gable with exposed beam ends under its eaves. `axis` is the way its ridge runs. The wall stands `deep` meters back from the roof's edge. */
  const gable = (x0, x1, y0, y1, eave, top, axis, ridge, deep = 1.5) => {
    const X = axis === "x", c = ridge ?? (X ? (y0 + y1) / 2 : (x0 + x1) / 2), thick = 0.22;
    if (X) { d.slope(ROOF, [[x0, y0, eave], [x1, y0, eave], [x1, c, top], [x0, c, top]], thick); d.slope(ROOF, [[x0, c, top], [x1, c, top], [x1, y1, eave], [x0, y1, eave]], thick); }
    else { d.slope(ROOF, [[x0, y0, eave], [c, y0, top], [c, y1, top], [x0, y1, eave]], thick); d.slope(ROOF, [[c, y0, top], [x1, y0, eave], [x1, y1, eave], [c, y1, top]], thick); }
    // The walls that close the gable, set back under the eaves, and the board along each sloping edge.
    { const [q0, q1, e0, e1] = X ? [y0, y1, x0, x1] : [x0, x1, y0, y1], under = (q) => eave - thick + (top - eave) * (q < c ? (q - q0) / (c - q0) : (q1 - q) / (q1 - c)), at = (q, e, h) => (X ? [e, h, -q] : [q, h, -e]), a = q0 + deep, b = q1 - deep, low = eave - 0.5;
      for (const e of [e0 + deep, e1 - deep]) { const face = [at(a, e, low), at(b, e, low), at(b, e, under(b)), at(c, e, top - thick), at(a, e, under(a))]; for (const l of [face, [...face].reverse()]) for (let i = 1; i < 4; i++) s.tri(WALL, l[0], l[i], l[i + 1]); }
      for (const q of [a, b]) { const l = [at(q, e0 + deep, low), at(q, e1 - deep, low), at(q, e1 - deep, under(q)), at(q, e0 + deep, under(q))]; s.quad(WALL, ...l); s.quad(WALL, ...l.toReversed()); }
      for (const e of [e0, e1]) for (const q of [q0, q1]) s.bar(ENDS, at(q, e, eave - 0.14), at(c, e, top - 0.14), 0.1, 0.3); }
    const n = round((X ? x1 - x0 : y1 - y0) / 0.95), low = eave - 0.32;
    for (let i = 0; i <= n; i++) { const t = (X ? x0 : y0) + 0.12 + ((X ? x1 - x0 : y1 - y0) - 0.24) * (i / n); for (const e of X ? [y0, y1] : [x0, x1]) { const w = Math.sign(e - c), at = (o) => (X ? [t, low, -(e + w * o)] : [e + w * o, low, -t]); s.bar(ENDS, at(-1.5), at(0.22), 0.13, 0.17); } }
    // Heavy beams that hold up the open ends of the gable.
    for (const q of [-0.72, 0, 0.72]) for (const e of X ? [x0, x1] : [y0, y1]) { const w = e === (X ? x0 : y0) ? -1 : 1, half = ((X ? y1 - y0 : x1 - x0) / 2) * q, up = top - (top - eave) * Math.abs(q) - 0.38, at = (o) => (X ? [e + w * o, up, -(c + half)] : [c + half, up, -(e + w * o)]); s.bar(BEAM, at(-1.7), at(0.2), 0.2, 0.28); }
  };
  gable(-9.8, 11.9, 3.5, 13.9, 6.45, 8.7, "y", 1, 3); gable(1.4, 12.4, 7.6, 17.2, 6.45, 7.05, "y", 7.4, 4); gable(-13.4, 12.4, -12.3, -0.6, 6.6, 8.05, "x"); gable(-3.2, 7.6, -15.9, -8, 6.6, 7.6, "y"); gable(-13.4, -7, -2, 6.1, 6.35, 7, "x");
  // The sleeping porch at the north end: a floor and a roof on posts, open on all sides, over a paved terrace with a low wall.
  { const [x0, x1, y0, y1] = [2, 11.1, 7.8, 16.2]; d.solid(BEAM, box(x0, x1, y0, y1), 3.05, 3.4, SHADE); d.solid(FLOOR, box(x0, 12.5, y0 + 0.05, 17.3), -0.95, 0.2);
    for (const x of [x0 + 0.3, 6.6, x1 - 0.3]) for (const y of [y0 + 0.3, 12, y1 - 0.3]) s.bar(BEAM, [x, 0.2, -y], [x, 6.4, -y], 0.3);
    for (let y = y0 + 0.4; y < y1; y += 0.95) s.bar(ENDS, [x1 - 0.8, 3.12, -y], [x1 + 0.55, 3.12, -y], 0.14, 0.2);
    for (const h of [3.7, 3.98, 4.26, 4.5]) for (const [a, b] of [[[x1, y0], [x1, y1]], [[x0, y1], [x1, y1]], [[x0, 12.8], [x0, y1]]]) s.bar(BEAM, [a[0], h, -a[1]], [b[0], h, -b[1]], 0.07, 0.17);
    for (const y of [y0 + 0.3, 12, y1 - 0.3]) s.bar(BEAM, [x0, 6.2, -y], [x1 + 0.9, 6.2, -y], 0.2, 0.3);
    d.solid(STONE, box(12.2, 12.6, 7.8, 17.4), -1, 0.95); d.solid(STONE, box(2, 12.6, 17, 17.4), -1, 0.95); }
  // The attic room, open to the breeze on all sides.
  const top = box(-3.9, 5.2, -4.4, 6.5); d.walls(WALL, top, 6.5, 9.15, [[7.6, 1.8, 1.15, lit]], 2.15, SASH); gable(-4.9, 6.2, -5.4, 7.4, 9.2, 10.5, "y", undefined, 1);
  for (const [x, y, w, l, h] of [[-5, -6.4, 0.9, 1.4, 10.4], [2.3, -8.2, 0.9, 1.4, 10.3], [2.8, 6.2, 1, 1.6, 11.8]]) { d.solid(STACK, box(x - w / 2, x + w / 2, y - l / 2, y + l / 2), 6, h - 0.25); d.solid(STONE, box(x - w / 2 - 0.12, x + w / 2 + 0.12, y - l / 2 - 0.12, y + l / 2 + 0.12), h - 0.25, h); }
  // Broad brick steps and the wide front door on the east side, with three leaves and lights above and beside them.
  d.solid(FLOOR, box(8.3, 11.4, -2.4, 5.6), -1, 0.2); d.solid(FLOOR, box(11.4, 12.2, -1.6, 5.4), -1.2, -0.05); d.solid(FLOOR, box(12.2, 13, -1.6, 5.4), -1.4, -0.3);
  { const f = sides(house).find((q) => q.out[0] > 0.9 && Math.abs(q.mid[0] - 8.3) < 0.1), c = -2.4; k.block(SASH, f, c - 1.75, c + 1.75, 0.2, 2.95, 0, 0.08); for (const [u, w, y, h] of [[-1.3, 0.55, 0.9, 1.4], [0, 0.95, 0.7, 1.6], [1.3, 0.55, 0.9, 1.4], [-1.1, 0.8, 2.5, 0.3], [0, 0.95, 2.5, 0.3], [1.1, 0.8, 2.5, 0.3]]) k.pane("glass #a98a4f", f, c + u - w / 2, c + u + w / 2, y, y + h, 0.1); }
  k.turn(-24.5);
  return [34.15163, -118.16092];
}

// ---------- The Huntington Art Gallery ----------
function huntington(k) {
  const { s } = k, d = kit(k), WALL = "paint #e3dccb", TRIM = "stone #efe9db", TILE = "slate #b06a4e", FLAT = "concrete #cfcbc0", FLOOR = "brick #b0705a";
  const rows = [[0.7, 1.5, 3.4, { bars: 3 }], [6.1, 1.3, 2.5, { bars: 2 }]], E = 1.1;
  const west = box(-22.3, -11.5, -19.8, 19.6), east = box(15, 25.8, -19.8, 19.4), center = box(-11.6, 15.1, -13, 0.2), north = [[-9.6, 0], [12.2, 0], [12.2, 2.6], [10.2, 4.6], [9.2, 5.3], [-6.5, 5.3], [-7.6, 4.6], [-9.6, 2.6]];
  for (const p of [west, east]) { d.walls(WALL, p, -1, 10.3, rows, 3.9, TRIM, (f, u) => { const [x, , z] = f.at(u, 0, 0.5); return x > -12 && x < 15.5 && -z > -13 && -z < 0.5; }); k.ledge(TRIM, p, [[0, 5.2], [0.15, 5.3], [0.15, 5.55], [0, 5.6]]); k.ledge(TRIM, p, [[0, 9.6], [0.25, 10], [0.25, 10.4]]); }
  d.hip(TILE, TRIM, -22.3 - E, -11.5 + E, -19.8 - E, 19.6 + E, 10.65, 13); d.hip(TILE, TRIM, 15 - E, 25.8 + E, -19.8 - E, 19.4 + E, 10.65, 13);
  d.walls(WALL, center, -1, 12, [...rows], 3.8, TRIM); d.hip(TILE, TRIM, -12.2, 15.7, -13.9, 0.6, 12.35, 15.2, { cut: 7 });
  d.walls(WALL, north, -1, 10.9, rows, 3.6, TRIM); k.lid(FLAT, north, 10.6); d.cornice(TRIM, north, 10.7, 0.35, 0.7); d.parapet(TRIM, north, 10.7, 11.8, 0.3);
  // The portico that looks over the lawn: columns two floors high, with a balcony between them.
  const FRONT = -15.6; d.solid(FLOOR, box(-11.5, 15, -17.6, -13), -1, 0.2); d.solid(TRIM, box(-11.5, 15, FRONT, -13), 9.3, 10.4, FLAT); k.ledge(TRIM, box(-11.5, 15, FRONT, -13), [[0, 9.9], [0.3, 10.2], [0.3, 10.5], [0, 10.55]]);
  for (let i = 0; i <= 6; i++) k.turned(TRIM, -10.7 + (i * 24.9) / 6, FRONT + 0.6, [[0.6, 0.2], [0.6, 0.5], [0.48, 0.7], [0.42, 8.5], [0.62, 9.1], [0.62, 9.3]], 16);
  d.solid(TRIM, box(-10, 13.5, FRONT + 1.1, -13), 5.1, 5.5);
  // Tiled terrace with a low balustrade on both sides of the steps.
  d.solid(FLOOR, box(-24, 27.5, -28, -17.6), -1.4, 0.1); for (const [a, b] of [[-24, -5], [8.5, 27.5]]) d.solid(TRIM, box(a, b, -28, -27.7), 0.1, 0.95); d.solid(TRIM, box(-4.5, 8, -29.2, -28), -1.6, -0.25);
  // The loggia on the east side, the north porch, the wing toward the west and its small annex.
  const posts = (p, y1, n) => { for (const f of sides(p)) { const c = max(1, round(f.long / n)), step = f.long / c, holes = Array.from({ length: c }, (_, i) => d.win(f, -f.long / 2 + step * (i + 0.5), 0.2, step - 0.8, y1 - 1.5, { open: true, deep: 0.5, trim: TRIM })); k.wall(TRIM, f, -f.long / 2, f.long / 2, -1, y1 - 0.5, 0, holes); } k.lid(FLOOR, p, 0.2); k.lid(TRIM, p, y1 - 0.8, true); k.lid(FLAT, p, y1 - 0.5); d.cornice(TRIM, p, y1 - 0.4, 0.3, 0.5); d.parapet(TRIM, p, y1 - 0.4, y1, 0.3); };
  posts(box(26, 44.8, -10.2, 4), 6, 3.6); posts([[15.3, 19.5], [24, 19.5], [24, 25.3], [23.2, 26.2], [16.2, 26.2], [15.3, 25.3]], 5.9, 3);
  { const p = [[-49.6, 2.7], [-22.4, 2.7], [-22.4, 18.8], [-41.5, 18.8], [-41.5, 15.4], [-49.6, 15.4]]; d.walls(WALL, p, -1, 8.1, [[1, 1.4, 3, { bars: 2 }]], 4.4, TRIM); d.hip(TILE, TRIM, -42.2, -21, 2, 19.5, 8.3, 11.4, { cut: [0, 0], ridge: 8.6, wall: WALL }); d.hip(TILE, TRIM, -50.3, -42, 2, 16.1, 8.3, 11.4, { cut: [5, 0], along: "x", ridge: 8.6, wall: WALL }); }
  d.solid(WALL, box(-26.1, -22.3, -12.6, 0), -1, 5.7, FLAT); d.parapet(TRIM, box(-26.1, -22.3, -12.6, 0), 5.7, 6.1, 0.25);
  for (const [x, y, h] of [[-15.4, -4.2, 14.7], [-12, -13.2, 14.3], [18.9, -4.2, 14.7], [16, -12.8, 14.3], [21, 11.2, 14.3]]) { d.solid(WALL, box(x - 0.75, x + 0.75, y - 0.75, y + 0.75), 10.5, h - 0.3); d.solid(TRIM, box(x - 0.9, x + 0.9, y - 0.9, y + 0.9), h - 0.3, h); }
  k.turn(6.7);
  return [34.12669, -118.113];
}

// ---------- Beckman Auditorium ----------
function beckman(k) {
  const { s } = k, d = kit(k), WHITE = "paint #ecebe4", ROOF = "paint #e9ebea", WALL = "paint #d9c79c", GOLD = "paint #c9b27a", FLOOR = "concrete #cfcabd", X = 0.83, Y = 0.16, R = 24.8, N = 64;
  const p = (r, a, h) => [X + r * cos(a), h, -(Y + r * sin(a))], TAU = 2 * PI;
  k.turned(FLOOR, X, Y, [[23.6, -0.5], [23.6, 0.15], [23, 0.15], [23, 0.3]], 96);
  // The round hall, 120 feet across, behind the columns. Its pattern is only hinted at with thin lines.
  k.turned(WALL, X, Y, [[18.3, 0.2], [18.3, 9.9]], 96);
  for (let i = 0; i < N; i++) { const a = (TAU * i) / N, b = (TAU * (i + 1)) / N, seg = [[a, 0.6, b, 9.2], [b, 0.6, a, 9.2]]; for (const [u, y, v, z] of seg) s.bar(GOLD, p(18.38, u, y), p(18.38, v, z), 0.1, 0.1); }
  for (let i = 0; i < 4; i++) { const a = (TAU * i) / 4, w = 0.13; for (const t of [-w / 2, w / 2]) s.quad(GLASS, p(18.45, a + t - w / 2.1, 0.3), p(18.45, a + t + w / 2.1, 0.3), p(18.45, a + t + w / 2.1, 3), p(18.45, a + t - w / 2.1, 3)); }
  // The roof: a low cone, then a thin eave whose edge has 64 round bites, which let light through.
  k.turned(ROOF, X, Y, [[22.6, 10.35], [15, 12.75], [8, 15.15], [0.6, 17.6]], 96); k.turned(WHITE, X, Y, [[0.6, 17.4], [0.6, 18.3], [0.25, 18.5], [0.12, 20.5]], 12);
  const UNDER = 9.65, OVER = 10.05, M = 8;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const [a, b] = [j, j + 1].map((q) => (TAU * (i + q / M)) / N), bite = (q) => { const t = (q / M) * 2 - 1; return R - 0.12 - (Math.abs(t) < 0.86 ? 1.15 * Math.sqrt(1 - (t / 0.86) ** 2) : 0); }, [e, f] = [bite(j), bite(j + 1)];
    s.quad(WHITE, p(22.4, a, OVER + 0.32), p(e, a, OVER), p(f, b, OVER), p(22.4, b, OVER + 0.32)); s.quad(WHITE, p(18.2, b, UNDER), p(f, b, UNDER), p(e, a, UNDER), p(18.2, a, UNDER)); s.quad(WHITE, p(e, a, UNDER), p(f, b, UNDER), p(f, b, OVER), p(e, a, OVER));
  }
  // 32 thin columns that open into diamond-shaped capitals, which meet their neighbors.
  const C = 32, r = 22.6, half = PI / C;
  for (let i = 0; i < C; i++) {
    const a = (TAU * (i + 0.5)) / C, col = [[0.16, 0.3], [0.16, 5.1], [0.05 + half * r * 0.98, 7.6], [0.16, UNDER]].map(([w, h]) => [[0.16, -w], [0.16, w], [-0.16, w], [-0.16, -w]].map(([o, t]) => p(r + o, a + t / r, h)));
    s.skin(WHITE, col, { cap: false });
  }
  return [34.13919, -118.12554];
}

// ---------- The Rose Bowl ----------
/** Heights are above the field, 245 m above the sea. The ground outside is 5 to 9 m higher. Radii are measured every 10 degrees, counterclockwise from the east, around a spot 10 m east and 1 m north of the anchor. */
const FIELD = 245, BOWL = { x: 10, y: 1, in: [52.5, 52.5, 52.5, 55.5, 57, 61.5, 67, 71, 75, 77.5, 76, 71, 64.5, 60, 54, 49, 45.5, 43.5, 42, 42, 43.5, 45, 48, 52, 57.5, 65, 70, 75.5, 79, 79.5, 75, 71, 66, 60, 56, 54], out: [109, 109, 108.5, 110, 113.5, 119.5, 126, 129.5, 133, 135, 133, 129, 124, 118.5, 111, 104, 98.5, 95.5, 94, 94, 94.5, 97, 101, 106, 113, 123.5, 129, 133, 134, 134, 131.5, 128, 123, 118, 113, 110], street: [7.2, 7.9, 8.5, 8.9, 8, 7.2, 6.4, 5.6, 5.1, 5.1, 3.1, 6.5] };
function bowl(k, drop) {
  const { s } = k, d = kit(k), WALL = "paint #dcd7ca", SEATS = "plain #a98178", DARK = "plain #5b564f", BENCH = "plain #b3b1a9", AISLE = "concrete #c7c3b9", BACK = "concrete #b9b3a5", GRASS = ["plain #4f7a3a", "plain #588441"], LINE = "plain #eceae2", FLAT = "concrete #d3d1c9", { x: X, y: Y } = BOWL;
  const read = (l, a) => { const t = (((a % 360) + 360) % 360) / (360 / l.length), i = floor(t); return l[i % l.length] + (l[(i + 1) % l.length] - l[i % l.length]) * (t - i); };
  const p = (r, a, h) => [X + r * cos(rad(a)), h, -(Y + r * sin(a * PI / 180))], N = 144, step = 360 / N, ROWS = 26;
  const inner = (a) => read(BOWL.in, a), outer = (a) => read(BOWL.out, a), west = (a) => a > 138 && a < 244, rim = (a) => (west(a) ? 17.9 : 19.6);
  // Rows get steeper toward the top, as the scan shows.
  const up = (a, t) => 0.8 + (rim(a) - 0.8) * (0.82 * t + 0.18 * t * t);
  for (let i = 0; i < N; i++) {
    const a = i * step, b = a + step, mid = a + step / 2, m = Math.abs(((mid + 90) % 180) - 90) < 42 ? SEATS : BENCH, r = (q, t) => inner(q) + (outer(q) - inner(q)) * t;
    s.quad(WALL, p(r(b, 0), b, -0.3), p(r(a, 0), a, -0.3), p(r(a, 0), a, up(a, 0)), p(r(b, 0), b, up(b, 0)));
    for (let j = 0; j < ROWS; j++) { const [t, u] = [j / ROWS, (j + 1) / ROWS], h = [up(a, t), up(b, t)], g = [up(a, u), up(b, u)]; s.quad(j === 12 ? AISLE : m, p(r(a, t), a, h[0]), p(r(a, u), a, h[0]), p(r(b, u), b, h[1]), p(r(b, t), b, h[1])); s.quad(m, p(r(b, u), b, h[1]), p(r(a, u), a, h[0]), p(r(a, u), a, g[0]), p(r(b, u), b, g[1])); }
    // The rim: a band of concrete on tall columns, with a wall in shadow behind them under the seats.
    const lo = min(read(BOWL.street, a), read(BOWL.street, b)) - 3, hi = (q) => rim(q) + 1, band = (q) => rim(q) - 1.6, B = 4.5; s.quad(WALL, p(outer(a) + 0.5, a, band(a)), p(outer(b) + 0.5, b, band(b)), p(outer(b) + 0.5, b, hi(b)), p(outer(a) + 0.5, a, hi(a))); s.quad(WALL, p(outer(b), b, rim(b) - 0.8), p(outer(a), a, rim(a) - 0.8), p(outer(a), a, hi(a)), p(outer(b), b, hi(b))); s.quad(WALL, p(outer(a), a, hi(a)), p(outer(a) + 0.5, a, hi(a)), p(outer(b) + 0.5, b, hi(b)), p(outer(b), b, hi(b)));
    // The shadowed wall stops below the seats, which slope down toward the field.
    const low = (q) => rim(q) - 3; s.quad(BACK, p(outer(a) - B, a, lo), p(outer(b) - B, b, lo), p(outer(b) - B, b, low(b)), p(outer(a) - B, a, low(a))); s.quad(BACK, p(outer(b) + 0.5, b, band(b)), p(outer(a) + 0.5, a, band(a)), p(outer(a) - B, a, low(a)), p(outer(b) - B, b, low(b)));
    if (i % 4 < 2) s.quad(DARK, p(outer(a) - B + 0.05, a, lo), p(outer(b) - B + 0.05, b, lo), p(outer(b) - B + 0.05, b, lo + 7.5), p(outer(a) - B + 0.05, a, lo + 7.5));
  }
  for (let i = 0; i < 96; i++) { const a = (i * 360) / 96, r = outer(a), e = [cos(rad(a)), sin(rad(a))], at = (u, v) => [X + u * e[0] - v * e[1], Y + u * e[1] + v * e[0]]; d.solid(WALL, [at(r - 1.1, -0.45), at(r + 0.45, -0.45), at(r + 0.45, 0.45), at(r - 1.1, 0.45)], read(BOWL.street, a) - 3, rim(a) - 1.5); }
  // Ways out onto the stands, just above the walk between the two tiers.
  for (let i = 0; i < 28; i++) { const a = ((i + 0.5) * 360) / 28 + 4, q = (t, side) => p(inner(a) + (outer(a) - inner(a)) * t, a + (side * 180) / (PI * (inner(a) + (outer(a) - inner(a)) * t)), 0), h = up(a, 0.6), put = (t, side, y) => { const v = q(t, side); v[1] = y; return v; };
    const [t0, t1, w] = [0.51, 0.575, 1.9]; s.quad(DARK, put(t0, -w, up(a, t0)), put(t0, w, up(a, t0)), put(t0, w, h + 0.5), put(t0, -w, h + 0.5)); s.quad(DARK, put(t0, w, up(a, t0)), put(t0, -w, up(a, t0)), put(t0, -w, h + 0.5), put(t0, w, h + 0.5)); s.quad(AISLE, put(t1, -w, h + 0.6), put(t1, w, h + 0.6), put(t0, w, h + 0.6), put(t0, -w, h + 0.6)); s.quad(AISLE, put(t1, w, h + 0.6), put(t1, -w, h + 0.6), put(t0, -w, h + 0.6), put(t0, w, h + 0.6)); }
  // The dark screen at the north end, and the long white sign board over the south entrance, both left blank.
  { const put = (m, a, wide, y0, y1, thick = 0.8, back = 0) => { const r = outer(a) + 0.2 - back, e = [cos(rad(a)), sin(rad(a))], at = (u, v) => [X + u * e[0] - v * e[1], Y + u * e[1] + v * e[0]]; d.solid(m, [at(r - thick, -wide / 2), at(r, -wide / 2), at(r, wide / 2), at(r - thick, wide / 2)], y0, y1); };
    put("plain #26282b", 90, 27, 22.5, 32, 1.4, 1.5); for (const u of [-10, 0, 10]) put(DARK, 90 + u * 0.42, 0.8, 18.5, 22.6, 0.8, 1.5);
    for (const a of [-107, -100.4]) put(WALL, a, 15.6, 18.6, 25); for (const a of [-79.6, -73]) put(WALL, a, 15.6, 18.6, 25); put(WALL, -90, 34, 18.6, 25, 0.8, -0.3); put(WALL, -90, 19, 25, 27.6, 0.8, -0.3); }
  for (let i = 0; i < 28; i++) { const a = (i * 360) / 28 + 4, q = 0.55; for (let j = 0; j < 13; j++) { const [t, u] = [j / 13, (j + 1) / 13], r = (v) => inner(a) + (outer(a) - inner(a)) * v, e = (v) => (q * 180) / (PI * r(v)); s.quad(AISLE, p(r(t), a - e(t), up(a, t) + 0.55), p(r(u), a - e(u), up(a, u) + 0.55), p(r(u), a + e(u), up(a, u) + 0.55), p(r(t), a + e(t), up(a, t) + 0.55)); } }
  // The field, without any team's colors. It runs a little west of north.
  k.lid(GRASS[0], Array.from({ length: 72 }, (_, i) => { const a = i * 5, r = inner(a) + 0.2; return [X + r * cos(rad(a)), Y + r * sin(rad(a))]; }), -0.05);
  { const YD = 0.9144, tilt = rad(FIELD_TURN), c = cos(tilt), e = sin(tilt), at = (u, v, h) => { const x = u * c - v * e, n = u * e + v * c; return [14 + x, h, -(1.9 + n)]; }, flat = (m, u0, u1, v0, v1, h) => s.quad(m, at(u0, v0, h), at(u1, v0, h), at(u1, v1, h), at(u0, v1, h)), HALF = (160 / 6) * YD;
    for (let i = -6; i < 6; i++) flat(GRASS[(i + 6) % 2], -HALF, HALF, i * 10 * YD, (i + 1) * 10 * YD, 0);
    for (let i = -10; i <= 10; i++) flat(LINE, -HALF, HALF, i * 5 * YD - 0.1, i * 5 * YD + 0.1, 0.04); for (const m of [-1, 1]) { flat(LINE, -HALF, HALF, m * 60 * YD - 0.15, m * 60 * YD + 0.15, 0.04); flat(LINE, m * HALF - 0.15, m * HALF + 0.15, -60 * YD, 60 * YD, 0.04); } }
  // The pavilion over the west stands, in plain shapes because its design is recent.
  const line = [[-76, 78, -90, 82.5], [-83, 55, -97, 60], [-88, 20.5, -101, 20.5], [-88, 0, -103.5, 0], [-84.5, -21, -101, -22], [-78, -42, -94, -46], [-68, -67, -85, -74], [-53, -92, -69, -103]];
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], q = [[b[0], b[1]], [a[0], a[1]], [a[2], a[3]], [b[2], b[3]]], high = i > 1 && i < 5 ? 37.3 : 33.8; d.solid(WALL, q, 17, high, FLAT); d.solid(FLAT, [[a[0] - 5, a[1]], [a[2], a[3]], [b[2], b[3]], [b[0] - 5, b[1]]], 3, 17);
    const f = sides([[b[0], b[1]], [a[0], a[1]], [a[0] - 9, a[1]]])[0]; for (let y = 19; y + 3 < high; y += 4.1) { k.pane(GLASS, f, -f.long / 2, f.long / 2, y, y + 2.7, 0.06); k.block(WALL, f, -f.long / 2, f.long / 2, y - 0.9, y - 0.4, 0, 1.1); }
    const o = sides([[a[2], a[3]], [b[2], b[3]], [a[0], a[1]]])[0]; for (let y = 10; y + 3 < high; y += 4.1) k.pane(GLASS, o, -o.long / 2 + 1, o.long / 2 - 1, y, y + 2, 0.06); }
  d.solid(WALL, [[-101, -4], [-103, -4], [-121, -6], [-118, -28], [-101, -26]], 3, 37.4, FLAT);
  if (drop) for (const v of s.sets.values()) for (let i = 1; i < v.length; i += 3) v[i] += drop;
  return [34.16132, -118.16778];
}
const FIELD_TURN = 6.5;
/** The field lies below the street, and the map's ground is too coarse for it. This cuts it open along a line hidden under the seats, as the Cotton Bowl's script does. */
function bowlPit() { const edge = Array.from({ length: 36 }, (_, i) => { const r = BOWL.in[i] + (BOWL.out[i] - BOWL.in[i]) * 0.94, a = rad(i * 10); return [34.16132 + (BOWL.y + r * sin(a)) / 111320, -118.16778 + (BOWL.x + r * cos(a)) / (111320 * cos(rad(34.16132)))].map((v) => round(v * 1e7) / 1e7); }); return { name: "Rose Bowl", edge, floor: [edge.map((q) => [...q, FIELD - 0.15])] }; }

const SCAN = "the 2023 USGS laser scan", UNSEEN = "Not compared with photos from the street, so windows, trim and wall colors are estimated. Roof colors follow the USDA's aerial photo.";
const LANDMARKS = [
  { id: "pasadena-city-hall", name: "Pasadena City Hall", building: "w37741479", replaces: ["w1106661997"], draw: cityHall, notes: `Roofs, pylons and the tower's plan follow ${SCAN} (top at 62.4 m) and the published 206 feet (62.8 m, https://pcad.lib.washington.edu/building/2385). The west and south fronts, arches, columns, carving, lantern and colors follow photos by RBerteig (https://commons.wikimedia.org/wiki/File:Pasadena_City_Hall_Day.jpg) and Ken Lund (https://commons.wikimedia.org/wiki/File:Pasadena_City_Hall,_Pasadena,_California_(14331223728).jpg). The other fronts and the court's walls are estimated, and the carving is simplified.` },
  { id: "castle-green", name: "Castle Green", building: "r7752095", draw: castle, notes: `The roofs, the round towers, the domed turrets and the walkway with its pavilion follow ${SCAN}. The highest point is 32.1 m. Arches are estimated. ${UNSEEN}` },
  { id: "gamble-house", name: "The Gamble House", building: "w386045870", draw: gamble, notes: `The low gables, attic room, chimneys and terrace follow ${SCAN}: the ridge is at 10.5 m, and the tallest chimney at 11.8 m. The street front follows a photo by Cullen328 (https://commons.wikimedia.org/wiki/File:Gamble_House_2016-1.jpg): its windows, door, steps, open sleeping porch and colors. The depth of the porch and the other three sides are estimated. Roof colors follow the USDA's aerial photo.` },
  { id: "huntington-art-gallery", name: "Huntington Art Gallery", building: "r15754949", replaces: ["r15754951", "r15754950"], draw: huntington, notes: `The roofs, chimneys, loggia and porches follow ${SCAN}, which puts the ridge at 15.2 m. The columns and the terrace's low walls are estimated. ${UNSEEN}` },
  { id: "beckman-auditorium", name: "Beckman Auditorium", building: "w30086742", draw: beckman, notes: `By Edward Durell Stone, dedicated in 1964. The roof, finial and the 64 round cuts in its eave follow ${SCAN}. The hall is 120 feet across (https://auditoriums.caltech.edu/beckman-auditorium). The columns with diamond-shaped capitals follow the LA Conservancy's description. Their number, 32, and the pattern on the wall are estimated. ${UNSEEN}` },
  { id: "rose-bowl", name: "Rose Bowl Stadium", building: "r1640891", replaces: [], open: true, sunk: FIELD, draw: bowl, notes: `The stands, rim and pavilion follow ${SCAN}. The columns under the rim, the exits, the seats' colors, the screen and the sign board follow a photo of 2018 by Ted Eytan (https://commons.wikimedia.org/wiki/File:2018.06.17_Over_the_Rose_Bowl,_Pasadena,_CA_USA_0039_(42855669451)_(cropped).jpg). The pavilion is plain, because its design is recent, and the boards are blank. The field club built at the south end in 2026 isn't drawn. Rows are simplified, and the number of columns, exits and aisles is estimated.` },
];

const args = process.argv.slice(2), only = process.env.GLB ? args : args.slice(1), folder = process.env.GLB ? undefined : args[0];
if (!process.env.GLB && !folder) throw new Error("Give a place folder, or set GLB to a folder for the .glb files.");
const wrong = only.filter((id) => !LANDMARKS.some((l) => l.id === id));
if (wrong.length) throw new Error(`No landmark is called ${wrong.join(", ")}.`);
const target = process.env.GLB ?? mkdtempSync(join(tmpdir(), "pasadena-"));
try {
  for (const { draw, sunk, ...o } of LANDMARKS) {
    if (only.length && !only.includes(o.id)) continue;
    const k = masonry(), file = join(target, `${o.id}.glb`);
    let drop = 0;
    if (sunk && folder) {
      // The model stands on the map's coarse ground, so this moves the field to its real height above the sea.
      const path = join(folder, "place.json"), text = readFileSync(path, "utf8"), place = JSON.parse(text), { hills } = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), ground = groundFrom(hills)(project(place.center).to({ lat: 34.16132, lon: -118.16778 }));
      if (!(ground > 200)) throw new Error("The Rose Bowl needs ground heights above the sea. Run npm run measure for this place first.");
      drop = sunk - ground;
      const pits = `  "pits": ${JSON.stringify([...(place.pits ?? []).filter((q) => q.name !== "Rose Bowl"), bowlPit()])},\n`;
      delete place.pits;
      writeFileSync(path, `${JSON.stringify(place, null, 2)}\n`.replace(/^ {2}"sources"/m, () => `${pits}  "sources"`));
    }
    if (sunk && folder) {
      // No trees on the field or the seats. The two numbers of each tree are half meters east and north, and the third its height.
      const path = join(folder, "trees.bin"), b = readFileSync(path), list = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), { center } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), [x, y] = project(center).to({ lat: 34.16132, lon: -118.16778 }), kept = [];
      for (let i = 0; i < list.length; i += 3) { const [e, n] = [(list[i] - x) / 2 - BOWL.x, (list[i + 1] - y) / 2 - BOWL.y], turn = ((((Math.atan2(n, e) * 180) / PI + 360) % 360) / 10) | 0; if (hypot(e, n) > max(BOWL.out[turn], BOWL.out[(turn + 1) % 36]) + 3) kept.push(list[i], list[i + 1], list[i + 2]); }
      writeFileSync(path, Buffer.from(Int16Array.from(kept).buffer));
      console.log(`${(list.length - kept.length) / 3} trees taken out of the Rose Bowl.`);
    }
    const at = draw(k, drop);
    writeFileSync(file, k.save());
    if (folder) await addLandmark(folder, file, { ...o, at, by: "gdilla", source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3D Elevation Program" }, console.log);
    else console.log(file, round([...k.s.sets.values()].reduce((n, v) => n + v.length / 9, 0)), "triangles");
  }
} finally {
  if (!process.env.GLB) rmSync(target, { recursive: true });
}
