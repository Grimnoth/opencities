// The Opéra Garnier in Paris, drawn in code: Charles Garnier's opera house with its colonnade, green dome, stage house and two round pavilions.
// The plan follows OpenStreetMap. The roofs, the domes, the stage house and the ramp are measured from IGN's LiDAR HD (0.5 m grid), turned to the building's own axes.
// The scan was made while covers and scaffolding stood on the south front and beside the stage house. They are left out. Fronts are drawn from openly licensed photos on Wikimedia Commons, and sculpture is simplified.
// Run with: node site/scripts/art/opera-garnier.mjs places/fr/paris
// Or save the shapes as files: node site/scripts/art/opera-garnier.mjs --save near.glb far.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, lift, masonry } from "./masonry.mjs";
import { shape } from "./tools.mjs";

const { PI, cos, sin, max, min, sqrt, hypot } = Math, RAD = PI / 180;
/** The middle of the great dome. x runs along the south front toward the east, y toward the north. TURN is counterclockwise from true east. Heights are meters above 35.2 m over the sea, the middle of the sloping street. */
const AT = [48.871991, 2.331732], TURN = 15.8, FOOT = -2.6;

const WALL = "ashlar #d8c9a6", STONE = "stone #ddd0b2", SHADE = "stone #bfb08e", FRONT = "flood #d8c9a6", TRIM = "flood #ddd0b2", ROSE = "stone #b98f7c", RED = "stone #8d4b3c", LEAD = "lead #8f969a", PALE = "lead #a7adb0", COPPER = "copper #7fb39c", RIB = "copper #639a85", BRONZE = "copper #5d8f7e", GOLD = "gold #dba735", GILT = "gold #c08f35", GLASS = "metal #343b3f", FRAME = "metal #6a5a48", DARK = "metal #25282a";
/** Heights: the cornice of the lower story, the cornice of the upper one, and the walls of the stage house. */
const LOW = 24.3, HIGH = 30.2, STAGE = 50.2, RIDGE = 62.4;

/** The front from a spot, looking from outside. `a` is the way it faces in degrees: 0 is east, 90 north. */
const facing = (a, r, [x, y] = [0, 0]) => { const c = cos(a * RAD), e = sin(a * RAD), mid = [x + r * c, y + r * e]; return { at: (u, h, d = 0) => [mid[0] - e * u + c * d, h, -(mid[1] + c * u + e * d)] }; };
const front = (way, x, y) => facing({ e: 0, n: 90, w: 180, s: 270 }[way], 0, [x, y]);

/** `far` is for the light shape that loads with the city: the same roofs, walls and openings, without small ornament. */
export function opera(far = false) {
  const k = masonry(), s = k.s, { quad } = s, N = far ? 0.4 : 1, sides = (n) => max(6, Math.round(n * N)), none = () => {};
  if (far) k.row = k.mould = k.hoop = none;
  /** A flat piece that faces up, whichever way its corners run. Drawing both sides would make them flicker. */
  const slope = (m, a, b, c, d) => { const up = (a[2] - c[2]) * (b[0] - d[0]) - (a[0] - c[0]) * (b[2] - d[2]); if (up > 0) quad(m, a, b, c, d); else quad(m, d, c, b, a); };
  /** An upright piece that faces away from a spot. */
  const upright = (m, from, a, b, c, d) => { const n = [(b[2] - a[2]) * -(d[1] - a[1]), (b[0] - a[0]) * (d[1] - a[1])], out = n[0] * (a[0] - from[0]) + n[1] * (a[2] + from[1]); if (out > 0) quad(m, a, b, c, d); else quad(m, d, c, b, a); };
  const spin = (a, r, h, [x, y] = [0, 0]) => [x + r * cos(a * RAD), h, -(y + r * sin(a * RAD))];
  /** A round surface around a spot, from [radius, height] steps from the bottom up. Angles in degrees. */
  const lathe = (m, steps, n, mid = [0, 0], from = 0, to = 360) => { n = sides(n); for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n; for (let j = 0; j + 1 < steps.length; j++) quad(m, spin(a, ...steps[j], mid), spin(b, ...steps[j], mid), spin(b, ...steps[j + 1], mid), spin(a, ...steps[j + 1], mid)); } };
  const beam = (m, ...o) => { const t = shape(); t.bar(m, ...o); const p = t.sets.get(m); for (let i = 0; i < p.length; i += 9) s.tri(m, p.slice(i, i + 3), p.slice(i + 6, i + 9), p.slice(i + 3, i + 6)); };
  const lump = far ? none : (m, f, u, y, d, r, h = r, out = r * 0.8) => { const n = 7, ring = (q, o) => Array.from({ length: n }, (_, i) => f.at(u + q * r * cos((i / n) * 2 * PI), y + q * h * sin((i / n) * 2 * PI), d + o)), a = ring(1, 0), b = ring(0.7, out * 0.7), c = f.at(u, y, d + out); for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(m, a[i], a[j], b[j], b[i]); s.tri(m, b[i], b[j], c); } };
  const oval = (u, y, a, b = a, n = 14) => Array.from({ length: n }, (_, i) => [u + a * cos((i / n) * 2 * PI), y + b * sin((i / n) * 2 * PI)]);
  /** Half a round arch above a line, wide `r` to each side and `h` high. */
  const arc = (u, y, r, h = r, n = far ? 6 : 14) => Array.from({ length: n + 1 }, (_, i) => [u + r * cos((i / n) * PI), y + h * sin((i / n) * PI)]);
  /** A window with its wooden frame, behind an opening. */
  const glazed = (f) => (h, e) => { const c = (h.u0 + h.u1) / 2, r = (h.u1 - h.u0) / 2, top = h.arch ? h.y1 - r : h.y1; k.pane(GLASS, f, h.u0, h.u1, h.y0, top, e); if (h.arch) k.slab(GLASS, f, arc(c, top, r), e - 0.05, e); k.pane(FRAME, f, c - 0.06, c + 0.06, h.y0, h.y1 - 0.05, e + 0.05); for (const t of h.y1 - h.y0 > 4 ? [0.36, 0.7] : [0.55]) { const y = h.y0 + (top - h.y0) * t; k.pane(FRAME, f, h.u0, h.u1, y - 0.06, y + 0.06, e + 0.05); } };
  const hole = (f, u, w, y0, y1, o = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.4, side: SHADE, fill: glazed(f), ...o });
  const wall = far ? (m, f, u0, u1, y0, y1, d, holes = []) => { k.pane(m, f, u0, u1, y0, y1, d); for (const h of holes) k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1 - (h.arch ? 0.5 : 0), d + 0.1); } : k.wall;
  const frame = far ? none : (m, f, u, w, y0, y1, d, t = 0.3) => { for (const e of [-1, 1]) k.block(m, f, u + e * (w / 2 + t / 2) - t / 2, u + e * (w / 2 + t / 2) + t / 2, y0, y1, d, d + 0.14); k.block(m, f, u - w / 2 - t, u + w / 2 + t, y1, y1 + t, d, d + 0.18); };
  const gablet = far ? none : (m, f, u, w, y, d, h = 0.9) => { k.block(m, f, u - w / 2, u + w / 2, y, y + 0.22, d, d + 0.45); k.slab(m, f, [[u - w / 2, y + 0.22], [u + w / 2, y + 0.22], [u, y + 0.22 + h]], d, d + 0.4); };
  const rail = far ? (f, u0, u1, y, d, m = STONE) => k.block(m, f, u0, u1, y, y + 1, d - 0.25, d) : (f, u0, u1, y, d, m = STONE) => { k.block(m, f, u0, u1, y, y + 0.16, d - 0.3, d); k.block(m, f, u0, u1, y + 0.84, y + 1.02, d - 0.32, d + 0.03); k.row(m, f, u0, u1, 0.42, 0.2, y + 0.16, y + 0.84, d - 0.24, d - 0.05); };
  const column = (m, [x, , z], r, y0, y1, cap = m) => {
    if (far) return k.square(m, x, -z, [[r * 0.95, y0], [r * 0.95, y1]]);
    k.square(m, x, -z, [[r * 1.4, y0], [r * 1.4, y0 + r * 0.5]]);
    k.turned(m, x, -z, [[r * 1.32, y0 + r * 0.5], [r * 1.05, y0 + r * 0.95], [r, y0 + r * 1.1], [r * 0.87, y1 - r * 2.4]], 12);
    k.turned(cap, x, -z, [[r * 0.98, y1 - r * 2.4], [r * 0.92, y1 - r * 2.2], [r * 1.12, y1 - r * 1.4], [r * 1.05, y1 - r * 1.3], [r * 1.4, y1 - r * 0.45]], 12); k.square(cap, x, -z, [[r, y1 - r * 0.45], [r * 1.42, y1 - r * 0.45], [r * 1.42, y1]]);
  };
  const flat = far ? none : (m, f, u, w, y0, y1, d, out = 0.2) => { k.block(m, f, u - w / 2, u + w / 2, y0, y1, d, d + out); k.block(m, f, u - w * 0.6, u + w * 0.6, y0, y0 + 0.4, d, d + out + 0.1); k.block(m, f, u - w * 0.6, u + w * 0.6, y1 - 0.9, y1, d, d + out + 0.12); };
  /** A main cornice between two heights, standing `o` meters out. */
  const cornice = (y0, y1, o = 0.9) => { const h = y1 - y0; return [[0, y0], [0.12, y0 + 0.05], [0.12, y0 + h * 0.3], [0.05, y0 + h * 0.34], [0.05, y0 + h * 0.55], [0.35 * o, y0 + h * 0.62], [0.4 * o, y0 + h * 0.74], [o, y0 + h * 0.8], [1.08 * o, y1], [0, y1 + 0.06]]; };
  const crown = (m, f, u0, u1, y0, y1, o) => { if (far) k.block(m, f, u0, u1, y1 - 0.7, y1, 0, (o ?? 0.9) * 0.8); else { const c = cornice(y0, y1, o); k.mould(m, f, u0, u1, c); for (let i = 0; i + 1 < c.length; i++) { const p = ([d, y], u, q = d) => f.at(u, y, q), [a, b] = [c[i], c[i + 1]]; quad(m, p(a, u0, 0), p(a, u0), p(b, u0), p(b, u0, 0)); quad(m, p(a, u1), p(a, u1, 0), p(b, u1, 0), p(b, u1)); } k.row(m, f, u0, u1, 0.75, 0.32, y0 + (y1 - y0) * 0.58, y0 + (y1 - y0) * 0.76, 0, (o ?? 0.9) * 0.75); } };
  /** A row of small masks or leaves on the edge of a roof. */
  const crest = (m, f, u0, u1, y, d, h = 0.6, step = 1) => { if (far) return m === GOLD && k.block(m, f, u0, u1, y, y + h * 0.7, d - 0.3, d); k.block(m, f, u0, u1, y, y + 0.14, d - 0.3, d); k.row(m, f, u0, u1, step, step * 0.55, y + 0.14, y + h, d - 0.25, d - 0.03); };
  const hoop = (m, f, at, steps) => k.hoop(m, f, at, steps, 16);
  /** A curved moulding between two rows of points that run the same way. */
  const band = (m, f, outer, inner, d) => { for (let i = 0; i + 1 < outer.length; i++) { const [a, b, c, e] = [outer[i], outer[i + 1], inner[i], inner[i + 1]]; quad(m, f.at(...a, d), f.at(...b, d), f.at(...e, d), f.at(...c, d)); quad(m, f.at(...a, 0), f.at(...b, 0), f.at(...b, d), f.at(...a, d)); quad(m, f.at(...e, 0), f.at(...c, 0), f.at(...c, d), f.at(...e, d)); } };
  /** A round window or medallion with its ring. */
  const medal = (f, u, y, r, d, m = GILT, back = DARK) => { if (far) return; const p = oval(u, y, r * 1.05).map(([a, b]) => f.at(a, b, d + 0.06)); for (let i = 1; i + 1 < p.length; i++) s.tri(back, p[0], p[i], p[i + 1]); hoop(STONE, f, [u, y], [[r * 1.35, d], [r * 1.28, d + 0.22], [r, d + 0.18], [r, d + 0.05]]); if (m) lump(m, f, u, y, d + 0.06, r * 0.42, r * 0.62, 0.36); };
  /** A standing figure in robes, `tall` meters. */
  const figure = (m, [x, , z], h, tall) => { const q = tall / 3; k.turned(m, x, -z, (far ? [[0.5, 0], [0.42, 2.2], [0, 3]] : [[0.55, 0], [0.55, 0.2], [0.42, 0.3], [0.52, 0.7], [0.4, 1.3], [0.5, 2], [0.42, 2.3], [0.15, 2.45], [0.2, 2.6], [0.2, 2.85], [0, 3]]).map(([r, y]) => [r * q, h + y * q]), far ? 6 : 9); };
  /** A curved wing between a shoulder and a tip. */
  const wing = (m, f, e, u, y, d, w, h) => { const p = [[0, 0], [0.45, 0.25], [1, 1], [0.62, 0.9], [0.2, 0.6]].map(([a, b]) => [u + e * a * w, y + b * h]); k.slab(m, f, e > 0 ? p : p.reverse(), d - 0.12, d + 0.12); };

  // ---- The south front: seven arches, the loggia with its paired columns, and the attic.
  {
    const Y = -66.5, OUT = 1.4, PAV = [16.9, 28.6], BASE = 8.3, FLOOR = 9.3, TOP = 20.8, f = front("s", 0, Y), bays = [-14.4, -7.2, 0, 7.2, 14.4].map((u) => u * 0.965);
    // Steps, from the scan: 1.9 m up in front of the doors.
    for (let i = 0; i < 9; i++) k.block(STONE, f, -30 + i * 0.35, 30 - i * 0.35, FOOT, 0.5 + i * 0.17, -1, 8.2 - i * 0.55);
    const arch = (u, w) => ({ u0: u - w / 2, u1: u + w / 2, y0: 1.9, y1: 7.1, arch: true, deep: 1.5, side: SHADE, fill: (h, e) => { k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1, e); } });
    wall(FRONT, f, -PAV[0], PAV[0], FOOT, BASE, 0, bays.map((u) => arch(u, 3.7)));
    for (const u of [-17.4, -10.4, -3.5, 3.5, 10.4, 17.4]) if (Math.abs(u) < 17) { medal(f, u, 6.2, 0.75, 0, null, SHADE); lump(TRIM, f, u, 6.2, 0.05, 0.45, 0.6, 0.35); }
    crown(TRIM, f, -PAV[0], PAV[0], 7.3, FLOOR, 0.6);
    for (const e of [-1, 1]) {
      const g = front("s", (e * (PAV[0] + PAV[1])) / 2, Y - OUT), h = (PAV[1] - PAV[0]) / 2;
      const door = { u0: -1.9, u1: 1.9, y0: 1.9, y1: 7.3, arch: true, deep: 1.5, side: SHADE, fill: (q, d) => k.pane(DARK, g, q.u0, q.u1, q.y0, q.y1, d) };
      wall(FRONT, g, -h, h, FOOT, BASE, 0, [door]); crown(TRIM, g, -h, h, 7.3, FLOOR, 0.6);
      // Groups of figures beside the doors.
      for (const q of [-1, 1]) { k.block(TRIM, g, q * 3.9 - 1.3, q * 3.9 + 1.3, 1.4, 2.8, 0, 1.5); for (const [u, t] of [[-0.75, 3.1], [0, 4.2], [0.75, 3.1]]) figure(TRIM, g.at(q * 3.9 + u, 0, 0.75), 2.8, t); }
      // The loggia window of the pavilion, its columns and the round gable.
      wall(FRONT, g, -h, h, FLOOR, TOP, 0, [{ u0: -2, u1: 2, y0: FLOOR, y1: 17.4, deep: 1.8, side: ROSE, fill: glazed(g) }]);
      for (const u of [-4.7, -3, 3, 4.7]) column(TRIM, g.at(u, 0, 0.75), 0.55, FLOOR, TOP);
      for (const u of [-1.7, 1.7]) column(ROSE, g.at(u, 0, 0.1), 0.26, FLOOR, 17.3, GOLD);
      medal(g, 0, 19.1, 0.85, 0.05, GOLD); rail(g, -2.2, 2.2, FLOOR, 0.9, TRIM);
      k.block(TRIM, g, -h, h, TOP, 21.7, -1, 1.35); k.block(RED, g, -h, h, 21.75, 22.75, -1, 1.2); if (!far) k.row(GOLD, g, -2.6, 2.6, 0.42, 0.24, 22, 22.5, 1.2, 1.26); k.block(TRIM, g, -h - 0.2, h + 0.2, 22.75, LOW, -1, 1.7);
      wall(FRONT, g, -h, h, LOW, HIGH, 0.4, []); k.slab(TRIM, g, [...arc(0, LOW, 5.2, 3)], 0.4, 1.5); if (!far) { k.slab(SHADE, g, [...arc(0, LOW + 0.1, 4.4, 2.3)], 1.5, 1.53); for (const [u, y, r] of [[0, 1.1, 0.7], [-1.4, 0.8, 0.6], [1.4, 0.8, 0.6], [-2.7, 0.5, 0.45], [2.7, 0.5, 0.45]]) lump(TRIM, g, u, LOW + y, 1.5, r, r, 0.4); lump(TRIM, g, 0, LOW + 3.2, 1, 0.8, 0.9, 0.7); }
      crown(TRIM, g, -h - 0.3, h + 0.3, 28.6, HIGH, 1.2); crest(GOLD, g, -h - 0.4, h + 0.4, HIGH, 1.5, 0.75, 1);
      for (const [way, x] of [["e", PAV[1]], ["w", PAV[0]]]) { const q = front(e > 0 ? way : way === "e" ? "w" : "e", e * x, Y - OUT + 2), n = way === "e" ? 5 : 0; k.pane(FRONT, q, e > 0 ? -2 : -2 - n, e > 0 ? 2 + n : 2, FOOT, 24, 0); { const south = (way === "e") === e > 0; k.pane(FRONT, q, south ? -2.4 : -0.5, south ? 0.5 : 2.4, 24, HIGH, 0); } if (way === "e") { for (const [a, b, o] of [[7.6, FLOOR, 0.6], [21, 21.7, 0.3], [22.75, LOW, 0.9]]) k.block(TRIM, q, e > 0 ? -2.4 : -3.6, e > 0 ? 3.6 : 2.4, a, b, 0, o); } }
      k.lid(LEAD, e > 0 ? box(PAV[0], PAV[1], -68, -66) : box(-PAV[1], -PAV[0], -68, -66), HIGH);
      // The gilded groups of Harmony and Poetry: a winged figure between two seated ones, 7.5 m tall.
      const [gx, gy] = [e * 22.75, -63.4], G = front("s", gx, gy); k.square(TRIM, gx, gy, [[3.1, HIGH], [3.1, 31.2], [2.7, 31.4], [2.7, 31.8]]);
      k.square(GOLD, gx, gy, [[2.3, 31.8], [2, 32.6], [1.1, 33.4]]); figure(GOLD, G.at(0, 0, 0), 33, 5.6); beam(GOLD, G.at(-e * 0.5, 36.9, 0), G.at(-e * 1.5, 39.2, 0.3), 0.32); beam(GOLD, G.at(e * 0.4, 36.9, 0), G.at(e * 1.3, 35.8, 0.7), 0.3);
      for (const q of [-1, 1]) { wing(GOLD, G, q, q * 0.3, 35.6, -0.5, 1.7, 4); figure(GOLD, G.at(q * 1.75, 0, 0.5), 32, 2.7); lump(GOLD, G, q * 1.7, 32.8, 1, 0.8, 0.8, 0.8); }
    }
    // The middle of the loggia.
    wall(FRONT, f, -PAV[0], PAV[0], FLOOR, TOP, -0.2, bays.map((u) => ({ u0: u - 2, u1: u + 2, y0: FLOOR, y1: 17.4, deep: 1.9, side: ROSE, fill: glazed(f) })));
    for (const u of bays) { for (const q of [-1.72, 1.72]) column(ROSE, f.at(u + q, 0, 0), 0.26, FLOOR, 17.3, GOLD); k.block(TRIM, f, u - 2.15, u + 2.15, 17.35, 17.75, -0.2, 0.12); medal(f, u, 19.2, 0.9, -0.15, GOLD); rail(f, u - 2.2, u + 2.2, FLOOR, 0.75, TRIM); }
    for (const u of [-17, -10.42, -3.47, 3.47, 10.42, 17]) for (const q of Math.abs(u) > 16 ? [-Math.sign(u) * 0.75] : [-0.8, 0.8]) column(TRIM, f.at(u + q, 0, 0.6), 0.55, FLOOR, TOP);
    k.block(TRIM, f, -PAV[0], PAV[0], TOP, 21.7, -1, 1.2); k.block(RED, f, -PAV[0], PAV[0], 21.75, 22.75, -1, 1.05); if (!far) k.row(GOLD, f, -8.4, 8.4, 0.5, 0.3, 21.97, 22.53, 1.05, 1.12); k.block(TRIM, f, -PAV[0], PAV[0], 22.75, LOW, -1, 1.6);
    wall(FRONT, f, -PAV[0], PAV[0], LOW, HIGH, 0.3);
    if (!far) { for (const u of bays) { k.block(TRIM, f, u - 2.1, u + 2.1, 25.2, 28.1, 0.3, 0.42); hoop(GOLD, f, [u, 26.65], [[1, 0.42], [0.95, 0.66], [0.7, 0.62], [0.66, 0.42]]); lump(GOLD, f, u, 26.65, 0.42, 0.42, 0.55, 0.2); for (const q of [-1.55, 1.55]) lump(GOLD, f, u + q, 26.65, 0.42, 0.35, 0.5, 0.16); }
      for (const u of [-10.42, -3.47, 3.47, 10.42]) { k.block(TRIM, f, u - 1.05, u + 1.05, 24.9, 28.4, 0.3, 0.55); for (const q of [-0.55, 0.55]) figure(TRIM, f.at(u + q, 0, 0.75), 25, 3); medal(f, u, 27.2, 0.4, 0.55, null, TRIM); } }
    crown(TRIM, f, -PAV[0], PAV[0], 28.6, HIGH, 1.1); crest(GOLD, f, -PAV[0], PAV[0], HIGH, 1.3, 0.75, 1);
  }

  // ---- The long sides: a lower story of 24 m and a higher one of 30 m behind it.
  const lower = (way, x, y0, y1, n, o = {}) => {
    const f = front(way, x, (y0 + y1) / 2), h = (y1 - y0) / 2, step = (2 * h) / n, at = Array.from({ length: n }, (_, i) => -h + step * (i + 0.5)), big = o.big;
    wall(WALL, f, -h, h, FOOT, LOW, 0, at.flatMap((u) => [hole(f, u, big ? 2.4 : 2.7, 2.2, 6.2, { arch: true }), hole(f, u, big ? 2.4 : 1.8, 10.2, 15.4), ...(big ? [] : [hole(f, u, 1.25, 18.2, 20)])]));
    k.block(STONE, f, -h, h, FOOT, 1, 0, 0.25); crown(STONE, f, -h, h, 7.4, 8.6, 0.45); crown(STONE, f, -h, h, 21.6, LOW, 0.9); if (!far) { k.block(STONE, f, -h, h, 17.1, 17.4, 0, 0.18); k.block(STONE, f, -h, h, 20.7, 21, 0, 0.15); }
    crest(BRONZE, f, -h, h, LOW, 0.9, 0.5, 0.9);
    for (const u of at) { frame(STONE, f, u, big ? 2.4 : 1.8, 9.6, 15.4, 0); gablet(STONE, f, u, big ? 3.6 : 2.9, 15.8, 0); k.block(STONE, f, u - 1.3, u + 1.3, 9.2, 9.6, 0, 0.35); if (big) { flat(STONE, f, u - 3, 0.9, 8.6, 21.6, 0); flat(STONE, f, u + 3, 0.9, 8.6, 21.6, 0); medal(f, u, 19.2, 0.75, 0, null, SHADE); } }
    if (!big) for (let i = 1; i < n; i++) { medal(f, -h + step * i, 19.1, 0.5, 0, null, SHADE); lump(STONE, f, -h + step * i, 19.1, 0.03, 0.28, 0.36, 0.25); }
  };
  for (const e of [-1, 1]) {
    const way = e > 0 ? "e" : "w";
    lower(way, e * 33.7, -59.2, -50.2, 1, { big: true }); lower(way, e * 33.5, -50.2, -14, 7); lower(way, e * 33.5, 14, 50, 7); lower(way, e * 33.9, 50, 60.8, 1, { big: true });
    // The end bays stand a little farther out.
    k.pane(WALL, front("n", e * 33.6, -50.2), -0.1, 0.1, FOOT, LOW, 0); k.pane(WALL, front("s", e * 33.7, 50), -0.2, 0.2, FOOT, LOW, 0);
    for (const [a, b] of [["s", -59.2], ["n", 60.8]]) { const f = front(a, e * 30.75, b), h = 3.1; wall(WALL, f, -h, h, FOOT, LOW, 0, [hole(f, 0, 1.6, 10.2, 15.4)]); crown(STONE, f, -h, h, 21.6, LOW, 0.9); crown(STONE, f, -h, h, 7.4, 8.6, 0.45); }
    slope(LEAD, [e * 34.3, LOW, 59.4], [e * 34.3, LOW, -60.9], [e * 28.6, 25.9, -60.9], [e * 28.6, 25.9, 59.4]);
    for (const z of [59.4, -60.9]) { const p = [[e * 28.6, LOW, z], [e * 34.3, LOW, z], [e * 28.6, 25.9, z]]; s.tri(LEAD, ...(e * z > 0 ? p : p.reverse())); }
    // The higher story, with a round gable near each end.
    for (const [y0, y1, top] of [[-65.4, 12.3, HIGH], [52.2, 61.8, HIGH]]) { const f = front(way, e * 28.6, (y0 + y1) / 2), h = (y1 - y0) / 2; wall(WALL, f, -h, h, 24, top, 0); crown(STONE, f, -h, h, 28.7, top, 0.8); crest(STONE, f, -h, h, top, 0.8, 0.6, 0.9); if (!far) { k.block(STONE, f, -h, h, 27.2, 27.5, 0, 0.16); k.row(STONE, f, -h, h, 2.6, 0.9, 27.6, 28.6, 0, 0.14); } }
    for (const y of [-54.7, 57]) { const f = front(way, e * 28.6, y); k.slab(STONE, f, arc(0, 24.6, 4.6, 2.9), -0.2, 5); if (!far) { k.slab(SHADE, f, arc(0, 24.8, 3.8, 2.1), 5, 5.04); for (const [u, v] of [[0, 0.9], [-1.4, 0.6], [1.4, 0.6]]) lump(STONE, f, u, 24.9 + v, 5, 0.6, 0.6, 0.35); } }
  }

  // ---- Roofs over the foyer, the stairs and the hall, from the scan.
  {
    const B = 12.6, A = [28.6, -66.2, HIGH], C = [22.6, -54.6, 32.7], D = [20.8, -47, 29.3], P = ([x, y, h], e) => [e * x, h, -y];
    for (const [a, b] of [[A, C], [C, D]]) { slope(LEAD, P(a, -1), P(a, 1), P(b, 1), P(b, -1)); for (const e of [-1, 1]) slope(LEAD, P(a, e), [e * a[0], a[2], -B], [e * b[0], b[2], -B], P(b, e)); }
    k.lid(LEAD, box(-20.8, 20.8, -47, B), 29.3); const w = 17.2, h = 29.7; for (const e of [-1, 1]) { slope(PALE, [e * w, h, 43.6], [e * w, h, -B], [0, 34.8, -B], [0, 34.8, 31]); upright(PALE, [0, 0], [e * w, 29.2, 43.6], [e * w, 29.2, -B], [e * w, h, -B], [e * w, h, 43.6]); }
    s.tri(PALE, [-w, h, 43.6], [w, h, 43.6], [0, 34.8, 31]); k.pane(PALE, front("s", 0, -43.6), -w, w, 29.2, h, 0);
    if (!far) for (const e of [-1, 1]) for (const y of [-32, -26, -20]) for (const x of [6, 13]) { const a = (q) => 34.83 + 0.06 - ((q) * 5.1) / w; slope(GLASS, [e * (x + 1.4), a(x + 1.4), -y + 1.2], [e * (x + 1.4), a(x + 1.4), -y - 1.2], [e * (x - 1.4), a(x - 1.4), -y - 1.2], [e * (x - 1.4), a(x - 1.4), -y + 1.2]); }
  }

  // ---- The great dome over the hall, with its garlands, ribs and gilded crown.
  {
    const CURVE = [[17.1, 42.6], [16.7, 43.7], [15.7, 45.1], [14, 46.4], [12, 47.4], [10, 47.95], [8, 48.4], [6, 49]], n = 28;
    lathe(STONE, [[17.4, 29], [17.4, 36.6], [17.9, 36.9], [17.9, 37.5], [17.2, 37.7], [17.2, 40.3], [18.2, 41], [18.3, 41.7], [17.2, 41.9], [17, 42.7]], 72); lathe(COPPER, CURVE, 72);
    for (let i = 0; i < n; i++) { const a = (i * 360) / n; for (let j = 0; j + 1 < CURVE.length; j += far ? 3 : 1) if (!far) beam(RIB, spin(a, CURVE[j][0], CURVE[j][1] + 0.06), spin(a, CURVE[j + 1][0], CURVE[j + 1][1] + 0.06), 0.42, 0.22); const f = facing(a, 17.5); if (!far) { k.hoop(STONE, f, [0, 42.4], [[1.25, -0.5], [1.2, 0.6], [0.7, 0.5], [0.7, -0.3]], 10, 0, 0.5); lump(STONE, f, 0, 42.4, 0.2, 0.62, 0.8, 0.5); lump(STONE, facing(a + 180 / n, 17.6), 0, 42.1, 0, 0.7, 0.45, 0.6); medal(f, 0, 39, 0.7, -0.25, null, DARK); } }
    lathe(BRONZE, [[6.1, 48.9], [6.1, 49.8], [5.4, 50.1], [4.9, 51], [5.2, 51.6], [5.7, 51.9], [5.7, 52.4]], 40); lathe(GILT, [[5.7, 52.4], [5.75, 52.8], [5.2, 53]], 40); lathe(COPPER, [[5.2, 53], [3.4, 53.8], [2, 54.4], [1.7, 55.4]], 32); lathe(GILT, [[1.7, 55.4], [1.9, 55.7], [1.2, 56.1], [0.5, 56.5], [0.4, 57.2], [0.01, 57.4]], 16);
    if (!far) for (let i = 0; i < 16; i++) { const f = facing(i * 22.5, 5.5); k.block(BRONZE, f, -0.42, 0.42, 52.6, 53.7, -0.4, 0.2); lump(GILT, f, 0, 53.4, 0.2, 0.4, 0.5, 0.3); lump(BRONZE, facing(i * 22.5 + 11.25, 5.1), 0, 50.9, 0, 0.45, 0.7, 0.4); }
  }

  // ---- The stage house, with its two great gables.
  {
    const X = 28.8, Y0 = 12.4, Y1 = 52.1, mid = (Y0 + Y1) / 2, h = (Y1 - Y0) / 2, up = (x) => STAGE + 0.8 + ((X - Math.abs(x)) * (RIDGE - STAGE - 0.8)) / X;
    for (const e of [-1, 1]) {
      const f = front(e > 0 ? "e" : "w", e * X, mid), n = 9, at = Array.from({ length: n }, (_, i) => -h + 3.6 + ((2 * h - 7.2) * (i + 0.5)) / n);
      wall(WALL, f, -h, h, 25, STAGE, 0, at.map((u) => hole(f, u, 0.8, 33.4, 37.4))); k.block(STONE, f, -h, h, 31.3, 31.9, 0, 0.3); k.block(STONE, f, -h, h, 38.9, 39.3, 0, 0.35); k.block(STONE, f, -h, h, 43, 43.5, 0, 0.45);
      for (const u of at) medal(f, u, 41.1, 0.95, 0); if (!far) { for (const u of at) { lump(STONE, f, u, 45.4, 0, 1.2, 0.8, 0.5); lump(STONE, f, u + 1.75, 45.9, 0, 0.5, 0.8, 0.5); } }
      crown(STONE, f, -h, h, 47, STAGE + 0.6, 1.3);
      for (const q of [-1, 1]) { k.block(STONE, f, q * (h - 1.5) - 1.5, q * (h - 1.5) + 1.5, 25, 41, 0, 0.7); k.block(STONE, f, q * (h - 1.5) - 1.6, q * (h - 1.5) + 1.6, 41, STAGE + 1, 0, 1.5); lump(STONE, f, q * (h - 1.5), 44.5, 1.5, 1.1, 1.8, 0.8); }
      slope(PALE, [e * (X + 0.3), STAGE + 0.7, -Y0], [e * (X + 0.3), STAGE + 0.7, -Y1], [0, RIDGE, -Y1], [0, RIDGE, -Y0]);
      if (!far) for (const y of [18, 24.5, 38, 45]) for (const x of [6.5, 12.5, 18, 22.5]) slope(GLASS, [e * (x + 0.7), up(x + 0.7) + 0.1, -y + 1.7], [e * (x + 0.7), up(x + 0.7) + 0.1, -y - 1.7], [e * (x - 0.7), up(x - 0.7) + 0.1, -y - 1.7], [e * (x - 0.7), up(x - 0.7) + 0.1, -y + 1.7]);
      if (!far) for (const x of [9.5, 15.6, 20.5]) beam(PALE, [e * x, up(x) + 0.12, -Y0 - 1], [e * x, up(x) + 0.12, -Y1 + 1], 0.35, 0.3);
      // Pegasus on the south corners, and obelisks on the north ones.
      const px = e * (X - 1.4), P = front("e", px, Y0 + 1.6); k.square(STONE, px, Y0 + 1.6, [[1.7, STAGE], [1.7, 52], [1.4, 52.2]]);
      for (const [u, v] of [[-0.9, 0], [0.7, 0], [0.9, 0.3]]) beam(BRONZE, P.at(u, 52.2, v - 0.2), P.at(u * 0.9, 53.8, 0), 0.32); beam(BRONZE, P.at(1.1, 53.7, 0), P.at(-0.9, 54.6, 0), 1, 0.95); beam(BRONZE, P.at(-0.8, 54.6, 0), P.at(-1.5, 56, 0), 0.6, 0.5); beam(BRONZE, P.at(-1.4, 56, 0), P.at(-2.2, 55.6, 0), 0.4); figure(BRONZE, P.at(0.9, 0, 0.9), 52.2, 3.3); for (const d of [-0.5, 0.5]) wing(BRONZE, P, 1, -0.2, 54.6, d, 1.7, 2.4);
      const oy = Y1 - 1.9; k.square(STONE, px, oy, [[1.7, STAGE], [1.7, 51.8], [1.2, 52], [1.2, 52.8]]); k.square(STONE, px, oy, [[0.95, 52.8], [0.55, 58.4], [0.01, 59.2]]); beam(DARK, [px, 59, -oy], [px, 61, -oy], 0.08);
    }
    // Both gables. Their edges stand 1.3 m over the roof.
    for (const [way, y, low] of [["s", Y0, 29], ["n", Y1, 25]]) {
      const f = front(way, 0, y), q = X + 0.5, tip = 63.8; wall(WALL, f, -X, X, low, 43.2, 0, way === "n" ? [-22.4, -18.8, -15.1, -11.4, -3.7, 0, 3.7, 11.4, 15.1, 18.8, 22.4].map((u) => hole(f, u, 0.8, 33.4, 37.4)) : []);
      k.slab(WALL, f, [[-X, 43.2], [X, 43.2], [X, STAGE + 0.8], [0, tip - 1], [-X, STAGE + 0.8]], -1.1, 0);
      for (const e of [-1, 1]) { const a = [e * q, STAGE + 0.4], b = [0, tip - 1.2], p = [a, [a[0], a[1] + 1.4], [0, tip], b]; k.slab(STONE, f, e > 0 ? p : p.reverse(), -1.3, 1); if (!far) { const lo = [[e * X, STAGE - 2.6], [e * X, STAGE - 2.1], [0, tip - 4], [0, tip - 4.5]]; k.slab(STONE, f, e > 0 ? lo : lo.reverse(), 0, 0.4); for (let i = 1; i < 15; i++) { const t = i / 15; lump(STONE, f, e * X * (1 - t), STAGE - 0.7 + (tip - STAGE - 2.1) * t, 0, 0.75, 0.7, 0.45); } } }
      k.block(STONE, f, -X, X, 43, 43.5, 0, 0.45);
      if (way === "n") {
        // The great arched window of the rear front, with round medallions beside it.
const LIGHT = [[-1.3, 44], [1.3, 44], [1.3, 48.7], [-1.3, 48.7]], SIDE = [[2.4, 44], [5, 44], [5, 46.8], [4.3, 47.6], [3.4, 48.2], [2.4, 48.5]];
        for (const p of [LIGHT, SIDE, SIDE.map(([u, h]) => [-u, h]).reverse()]) k.slab(GLASS, f, p, 0, 0.35); for (const u of [-3.7, 0, 3.7]) { k.block(GLASS, f, u - 1.3, u + 1.3, 38.3, 41, 0, 0.1); if (!far) { k.block(FRAME, f, u - 0.08, u + 0.08, 38.3, 41, 0.1, 0.2); k.block(FRAME, f, u - 0.08, u + 0.08, 44, u ? 48 : 48.7, 0.35, 0.45); } }
        band(STONE, f, arc(0, 46.6, 9, 5.5), arc(0, 46.6, 7.4, 4.1), 0.9); for (const e of [-1, 1]) { k.block(STONE, f, e * 8.2 - 0.8, e * 8.2 + 0.8, 43.5, 46.6, 0, 0.9); lump(STONE, f, e * 8.2, 45, 0.9, 0.9, 1.4, 0.7); if (!far) for (const u of [1.85, 5.6]) k.block(STONE, f, e * u - 0.4, e * u + 0.4, 43.5, u > 2 ? 46.8 : 48.7, 0, 0.75); } lump(STONE, f, 0, 53, 0, 2.2, 1.9, 1.2);
        for (const e of [-1, 1]) for (const u of [11.4, 15.1, 18.8, 22.4]) medal(f, e * u, 39.8, 0.95, 0); k.square(STONE, 0, y - 1, [[1.5, tip - 1], [1.5, tip + 0.6], [1.7, tip + 0.8], [1.2, tip + 2.6], [0.4, tip + 3]]);
      } else {
        // Apollo with the lyre between Poetry and Music, 7.5 m tall. The scan sees the lyre at 66.6 m.
        const F = front("s", 0, y + 0.6); k.block(STONE, F, -2.5, 2.5, 58, 59.6, -1.6, 1.6); figure(BRONZE, F.at(0, 0, 0), 59.6, 5.2); for (const e of [-1, 1]) { beam(BRONZE, F.at(e * 0.7, 63.4, 0), F.at(e * 0.45, 65.3, 0.1), 0.34); figure(BRONZE, F.at(e * 1.8, 0, 0.2), 59.6, 3.3); lump(BRONZE, F, e * 1.7, 60.5, 0.8, 0.9, 0.9, 0.7); beam(GOLD, F.at(e * 0.3, 65.2, 0.1), F.at(e * 0.6, 66.5, 0.1), 0.16); } beam(GOLD, F.at(-0.4, 65.3, 0.1), F.at(0.4, 65.3, 0.1), 0.22); beam(GOLD, F.at(-0.6, 66.1, 0.1), F.at(0.6, 66.1, 0.1), 0.12);
      }
    }
  }

  // ---- The round pavilions on both sides, each with a dome between two blocks.
  for (const e of [-1, 1]) {
    const mid = [e * 41.7, 0], way = e > 0 ? 0 : 180, R = 8.7;
    for (const q of [-1, 1]) {
      // The blocks beside the rotunda.
      const x0 = 33.4, x1 = 45.4, y1 = 14.3, f = front(e > 0 ? "e" : "w", e * x1, q * 10.8), g = front(q > 0 ? "n" : "s", e * ((x0 + x1) / 2), q * y1), half = (x1 - x0) / 2;
      wall(WALL, f, -3.5, 3.5, FOOT, LOW, 0, [hole(f, 0, 2.2, 1.8, 6), hole(f, 0, 2, 10.2, 15.4), hole(f, 0, 1.3, 18.2, 20)]); frame(STONE, f, 0, 2, 9.6, 15.4, 0); gablet(STONE, f, 0, 3.1, 15.8, 0);
      wall(WALL, g, -half, half, FOOT, LOW, 0, [-3, 2.6].flatMap((u) => [hole(g, u, 2, 10.2, 15.4), hole(g, u, 1.3, 18.2, 20)]));
      for (const [w, a] of [[f, 3.5], [g, half]]) { crown(STONE, w, -a, a, 7.4, 8.6, 0.45); crown(STONE, w, -a, a, 21.6, LOW, 0.9); }
      { const top = e > 0 ? box(x0, x1 + 0.4, min(q * 6, q * y1), max(q * 6, q * y1)) : box(-x1 - 0.4, -x0, min(q * 6, q * y1), max(q * 6, q * y1)); s.skin(LEAD, [lift(top, LOW), lift(top, 25)]); }
      // Pilastered corners, which rise a little higher.
      for (const x of [x0 + 5.3, x1 - 0.2]) { const p = [e * x, q * (y1 - 0.3)]; k.square(WALL, ...p, [[1.55, FOOT], [1.55, 24.2]]); k.square(STONE, ...p, [[1.6, 24.1], [2.1, 24.6], [2.1, 25.1], [1.5, 25.4], [1.5, 26.2], [0.6, 26.6]]); k.square(STONE, ...p, [[1.55, 21.6], [1.8, 21.9], [1.8, 22.3], [1.55, 22.5]]); }
    }
    // The rotunda: five tall windows between columns.
    lathe(WALL, [[R, FOOT], [R, 8]], 40, mid, way - 100, way + 100); lathe(STONE, [[R, 7.4], [R + 0.5, 8], [R + 0.55, 8.6], [R, 8.7]], 40, mid, way - 100, way + 100); lathe(WALL, [[R, 8.6], [R, 21.6]], 40, mid, way - 100, way + 100);
    lathe(STONE, [[R, 20.8], [R + 0.7, 20.8], [R + 0.7, 21.7], [R + 0.55, 21.8], [R + 0.55, 22.8], [R + 1.1, 23.2], [R + 1.5, 23.7], [R + 1.55, LOW], [R - 0.6, 24.9]], 48, mid, way - 105, way + 105);
    for (let i = -2; i <= 2; i++) { const f = facing(way + i * 36, R * cos(6 * RAD), mid); for (const [w, y0, y1] of [[2.3, 1.6, 6.2], [2.4, 9.8, 16.2]]) { if (!far) { k.block(STONE, f, -w / 2 - 0.35, w / 2 + 0.35, y0 - 0.3, y1 + 0.4, -0.3, 0.2); k.block(FRAME, f, -0.06, 0.06, y0, y1, 0.2, 0.3); } k.block(GLASS, f, -w / 2, w / 2, y0, y1, -0.3, 0.24); } gablet(STONE, f, 0, 3.4, 16.7, 0.15, 1); medal(f, 0, 18.7, 0.6, 0.15, null, SHADE); for (const q of [-0.9, 0.9]) lump(STONE, f, q, 18.5, 0.1, 0.5, 0.7, 0.35); }
    for (let i = -3; i < 3; i++) { const a = way + 18 + i * 36; column(STONE, spin(a, R + 0.35, 0, mid), 0.52, 8.7, 20.8); }
    // The attic with its round dormers, then the dome and its bronze crown.
    lathe(STONE, [[8.2, 24.4], [8.2, 28.4], [8.6, 28.8], [8.6, 29.3], [7.3, 29.5]], 48, mid); lathe(COPPER, [[7.35, 29.4], [7, 30.2], [6.3, 31.3], [5.4, 32.3], [4.3, 33.2], [3.2, 33.9], [2.4, 34.4]], 48, mid);
    for (let i = 0; i < 8; i++) { const a = way + i * 45, f = facing(a + 22.5, 8.2, mid); k.slab(STONE, f, [[-1.7, 24.6], [1.7, 24.6], [1.7, 28.6], ...arc(0, 28.6, 1.7, 1.75).slice(1, -1), [-1.7, 28.6]], -2, 0.6); k.slab(DARK, f, oval(0, 28, 0.95, 1.05, far ? 8 : 16), 0.6, 0.65); if (!far) { hoop(STONE, f, [0, 28], [[1.35, 0.6], [1.3, 0.95], [0.95, 0.9], [0.85, 0.62]]); lump(STONE, f, 0, 30.5, 0.2, 0.45, 0.65, 0.5); for (const q of [-1, 1]) lump(STONE, f, q * 1.45, 26.6, 0.6, 0.45, 1.1, 0.4); lump(STONE, f, 0, 25.7, 0.6, 1, 0.5, 0.4); } }
    if (!far) for (let i = 0; i < 16; i++) { const c = [[7.05, 30.2], [6.35, 31.3], [5.45, 32.3], [4.35, 33.2], [3.2, 33.95], [2.4, 34.45]]; for (let j = 0; j + 1 < c.length; j++) beam(RIB, spin(way + i * 22.5, ...c[j], mid), spin(way + i * 22.5, ...c[j + 1], mid), 0.26, 0.16); }
    lathe(BRONZE, [[2.5, 34.3], [2.7, 34.7], [2.1, 35], [2, 35.8], [2.3, 36.1], [1.6, 36.4], [0.6, 36.6], [0.01, 37]], 20, mid); if (!far) for (let i = 0; i < 12; i++) { const f = facing(i * 30, 2.2, mid); lump(BRONZE, f, 0, 35.9, 0, 0.4, 0.9, 0.5); k.block(BRONZE, facing(i * 30 + 15, 2.7, mid), -0.12, 0.12, 34.6, 35.5, -0.1, 0.1); }
  }

  // ---- The ramp of the Emperor's pavilion on the west side: two curved arms that climb to 4 m.
  for (const q of [-1, 1]) {
    // [x, y, height, half its width], from the scan. The southern arm mirrors the northern one.
    const path = [[-60.5, 5.5, 0.4, 3.4], [-59, 12, 1.6, 4], [-56.6, 18, 2.4, 4.4], [-52.6, 24, 2.9, 4.4], [-47, 26.6, 3.2, 4], [-41.6, 25.4, 3.7, 4], [-38.6, 21, 4, 3.6], [-38.4, 14.4, 4.1, 3.4]];
    const edge = path.map(([x, y, h, w], i) => { const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return [1, -1].map((e) => [x + e * n[0] * w, q * (y + e * n[1] * w), h]); });
    for (let i = 0; i + 1 < edge.length; i++) { const [[a, b], [c, d]] = [edge[i], edge[i + 1]], p = ([x, y, h], up = 0) => [x, h + up, -y], low = ([x, y]) => [x, FOOT, -y]; slope(STONE, p(a), p(b), p(d), p(c)); for (const [m, n] of [[a, c], [b, d]]) { const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; upright(WALL, mid, low(m), low(n), p(n), p(m)); if (far) upright(STONE, mid, p(m), p(n), p(n, 1), p(m, 1)); else { beam(STONE, p(m, 0.95), p(n, 0.95), 0.42, 0.22); const t = max(2, Math.round(hypot(n[0] - m[0], n[1] - m[1]) / 0.6)); for (let j = 0; j < t; j++) { const z = (j + 0.5) / t, x = m[0] + (n[0] - m[0]) * z, y = m[1] + (n[1] - m[1]) * z, h = m[2] + (n[2] - m[2]) * z; k.square(STONE, x, y, [[0.1, h], [0.1, h + 0.9]]); } } } }
    // Its two ends.
    for (const [i, j] of [[0, 1], [edge.length - 1, edge.length - 2]]) { const [a, b] = edge[i], [c, d] = edge[j]; upright(WALL, [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], [a[0], FOOT, -a[1]], [b[0], FOOT, -b[1]], [b[0], b[2], -b[1]], [a[0], a[2], -a[1]]); }
    // A tall column with an eagle at the foot of each arm.
    const c = [-55.5, q * 3.9]; k.square(STONE, ...c, [[1.3, FOOT], [1.3, 3.2], [1, 3.5]]); k.turned(ROSE, ...c, [[0.62, 3.5], [0.5, 14]], sides(12)); k.turned(BRONZE, ...c, [[0.55, 14], [0.9, 15.2], [0.9, 15.5]], sides(12)); const E = front("w", ...c); for (const e of [-1, 1]) wing(BRONZE, E, e, 0, 15.8, 0, 1.5, 1.6); figure(BRONZE, E.at(0, 0, 0), 15.5, 1.9);
  }

  // ---- The offices at the back, around a court.
  {
    const rows = (f, h, n, top, o = {}) => { const step = (2 * h) / n, at = Array.from({ length: n }, (_, i) => -h + step * (i + 0.5)); wall(WALL, f, -h, h, FOOT, top, 0, at.flatMap((u) => [[2, 4.6], [6, 9.2], [11, 15], [17.6, 20]].map(([a, b]) => hole(f, u, 1.5, a, b)))); crown(STONE, f, -h, h, 21.8, top, 0.8); crown(STONE, f, -h, h, 9.6, 10.4, 0.35); if (!far) k.block(STONE, f, -h, h, 16.2, 16.6, 0, 0.2); for (const u of at) frame(STONE, f, u, 1.5, 10.8, 15, 0, 0.25); crest(BRONZE, f, -h, h, top, 0.8, 0.45, 0.9); }, T = 24.2;
    for (const e of [-1, 1]) {
      const way = e > 0 ? "e" : "w"; rows(front(way, e * 27.7, 64.6), 4.2, 2, T);
      { const a = [e * 27.7, 68.8], b = [e * 20.5, 79.9], l = hypot(a[0] - b[0], a[1] - b[1]), turn = Math.atan2(7.2, 11.1) / RAD; rows(facing(e > 0 ? turn : 180 - turn, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), l / 2, 3, T); }
      rows(front("n", e * 14.95, 79.9), 5.55, 3, T); rows(front(e > 0 ? "w" : "e", e * 9.4, 75.1), 4.8, 2, T);
      // Roof of each wing: up from its edges to a flat top, with chimneys.
      const p = [[27.7, 61.7], [27.7, 68.8], [20.5, 79.9], [9.4, 79.9], [9.4, 61.7]].map(([x, y]) => [e * x, y]), q = [[24.6, 61.7], [24.6, 68], [19, 76.8], [12.4, 76.8], [12.4, 61.7]].map(([x, y]) => [e * x, y]); p.forEach((a, i) => { const j = (i + 1) % p.length; if (i < 4) slope(LEAD, [a[0], T, -a[1]], [p[j][0], T, -p[j][1]], [q[j][0], 26.2, -q[j][1]], [q[i][0], 26.2, -q[i][1]]); }); k.lid(LEAD, e > 0 ? q : [...q].reverse(), 26.2);
      for (const [x, y, w, d] of [[15.6, 77, 1, 2.2], [22, 73.5, 1, 1.6], [24, 64.8, 2, 0.8]]) s.box(STONE, e * x, -y, w * 2, d * 1.4, 25, 27.8);
      // The higher block between the stage house and the offices.
      const g = front("n", e * 19.6, 61.8); wall(WALL, g, -9, 9, 22, HIGH, 0, [-6, -2, 2, 6].map((u) => hole(g, u, 1.5, 26.8, 28.4))); crown(STONE, g, -9, 9, 28.7, HIGH, 0.8); k.pane(WALL, front(e > 0 ? "w" : "e", e * 10.6, 57), -4.9, 4.9, 22, HIGH, 0); k.lid(LEAD, e > 0 ? box(10.6, 28.6, 52, 61.8) : box(-28.6, -10.6, 52, 61.8), HIGH + 0.05);
      s.skin(LEAD, [lift(e > 0 ? box(11, 28.2, 52, 61.4) : box(-28.2, -11, 52, 61.4), HIGH), lift(e > 0 ? box(13.6, 25.8, 52, 59.4) : box(-25.8, -13.6, 52, 59.4), 31.3)]); s.box(STONE, e * 18.4, -56.2, 1.4, 3.2, 31, 34.6); s.box(STONE, e * 21, -56.2, 1.4, 3.2, 31, 34.6);
    }
    rows(front("n", 0, 70.4), 9.4, 5, T); s.skin(LEAD, [lift(box(-12, 12, 60, 70.4), T), lift(box(-12, 12, 60, 67.6), 26.4)]); for (const x of [-11, -5, 5, 11]) s.box(STONE, x, -66.4, 3, 1, 26, 27.6);
    s.skin(LEAD, [lift(box(-10.6, 10.6, 52, 62), 22.4), lift(box(-0.4, 0.4, 52, 61), 27.5)]);
    // The gate of the court, with its round gable and two obelisks.
    const f = front("n", 0, 81); wall(WALL, f, -3.6, 3.6, FOOT, 6.4, 0, [{ u0: -1.8, u1: 1.8, y0: FOOT, y1: 4.2, arch: true, deep: 1.4, side: STONE, open: true }]); k.pane(WALL, front("s", 0, 79.6), -3.6, -1.8, FOOT, 6.4, 0); k.pane(WALL, front("s", 0, 79.6), 1.8, 3.6, FOOT, 6.4, 0); k.pane(WALL, front("s", 0, 79.6), -1.8, 1.8, 4.2, 6.4, 0); k.slab(STONE, f, arc(0, 6.4, 3, 2.2), -1.4, 0.3); k.block(STONE, f, -3.9, 3.9, 6, 6.5, -1.5, 0.4);
    for (const e of [-1, 1]) { k.square(STONE, e * 4.6, 80.3, [[1, FOOT], [1, 5.6], [1.2, 5.8], [1.2, 6.2], [0.6, 6.4], [0.3, 9.4], [0.01, 9.8]]); k.pane(WALL, front("n", e * 7.5, 80.4), -1.9, 1.9, FOOT, 2.4, 0); k.pane(WALL, front("s", e * 7.5, 80), -1.9, 1.9, FOOT, 2.4, 0); k.lid(STONE, e > 0 ? box(5.6, 9.4, 80, 80.4) : box(-9.4, -5.6, 80, 80.4), 2.4); }
  }
  k.turn(TURN);
  return k.save();
}

if (process.argv[2] === "--save") { writeFileSync(process.argv[3], opera()); writeFileSync(process.argv[4], opera(true)); }
else if (process.argv[2]) {
  const dir = mkdtempSync(join(tmpdir(), "opera-")), [file, plain] = ["near.glb", "far.glb"].map((n) => join(dir, n));
  writeFileSync(file, opera()); writeFileSync(plain, opera(true));
  await addLandmark(process.argv[2], file, {
    id: "opera-garnier", name: "Opéra Garnier", building: "w54667456", by: "antoninguyot", at: AT, plain, source: "https://github.com/william-wei-zhu/opencities", license: "MIT",
    notes: "An original model drawn in site/scripts/art/opera-garnier.mjs. Plan from OpenStreetMap. The roofs, the domes, the stage house, the ramp and the top of the lyre are measured from IGN's LiDAR HD. Covers and scaffolding on the scan are left out. Fronts are drawn from open photos. The four corner statues on the stage house and the east and rear sides are partly estimated, and sculpture is simplified.",
  }, console.log);
  rmSync(dir, { recursive: true });
}
