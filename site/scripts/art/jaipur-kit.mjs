// Tools for Jaipur's palaces: kiosks, domes, sloping eaves, pointed niches, battlements, bay windows with lattices, curved Bengal roofs, arcades, and floors that stand on the map's own hills.
// Built on masonry.mjs. A plan is a list of [east, north] corners in meters, counterclockwise seen from above.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { bow, box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, abs, cos, hypot, max, min, round, sin } = Math;
export { box, grow, lift, sides };
const SHADE = "stone #4a2d25", STONE = "stone #dcb984";

/** A regular shape with n sides. `r` reaches to the middle of a side. */
export const ngon = (r, n = 8, [x, y] = [0, 0], turn = 0) => Array.from({ length: n }, (_, i) => { const a = (turn * PI) / 180 + ((i - 0.5) / n) * 2 * PI, q = r / cos(PI / n); return [x + q * cos(a), y + q * sin(a)]; });
/** A box around a middle. */
export const about = (x, y, w, d) => box(x - w / 2, x + w / 2, y - d / 2, y + d / 2);

export function mughal() {
  const k = masonry(), { s } = k;
  const m = {
    ...k,
    count: () => [...s.sets.values()].reduce((t, l) => t + l.length / 9, 0),
    high: () => { let h = 0; for (const l of s.sets.values()) for (let i = 1; i < l.length; i += 3) h = max(h, l[i]); return h; },
    /** A solid block on any plan. */
    mass(name, plan, y0, y1, top = name) { s.skin(name, [lift(plan, y0), lift(plan, y1)], { cap: false }); k.lid(top, plan, y1); },
    /** Balls on a rod, `h` high. */
    finial(name, x, n, y, h, r = h * 0.09) { k.turned(name, x, n, [[r * 1.3, y - 0.05], [r * 0.45, y + h * 0.12], [r * 1.25, y + h * 0.26], [r * 0.4, y + h * 0.4], [r, y + h * 0.52], [r * 0.3, y + h * 0.64], [r * 0.65, y + h * 0.74], [0.01, y + h]], 8); },
    /** A dome `r` wide and `h` high, with a lotus cap and a finial. `bulb` is how much it swells above its foot. */
    dome(name, x, n, y, r, h, { bulb = 0.05, cap = name, tip = name, spike = h * 0.35, parts = 24 } = {}) {
      const at = [[0, 1], [0.12, 1 + bulb * 0.8], [0.26, 1 + bulb], [0.42, 0.97 + bulb * 0.6], [0.58, 0.86 + bulb * 0.2], [0.72, 0.69], [0.84, 0.46], [0.93, 0.24], [1, 0.07]].map(([t, w]) => [w * r, y + t * h]);
      k.turned(name, x, n, at, parts);
      k.turned(cap, x, n, [[r * 0.5, y + h * 0.835], [r * 0.4, y + h * 0.9], [r * 0.14, y + h * 0.99], [r * 0.08, y + h * 1.06]], min(16, parts));
      if (spike) m.finial(tip, x, n, y + h * 1.04, spike);
    },
    /** A stone eave that slopes down and out from a plan, with brackets under it. */
    eave(name, plan, y, out, drop = out * 0.35, { thick = 0.12, under = name, pitch = 0 } = {}) {
      k.ledge(name, plan, [[-0.05, y - thick], [out, y - drop - thick], [out, y - drop], [-0.05, y + 0.04]]);
      if (pitch) for (const f of sides(plan)) if (f.long > pitch) k.row(under, f, -f.long / 2, f.long / 2, pitch, 0.16, y - thick - drop * 0.6 - 0.45, y - thick - drop * 0.6, -0.02, out * 0.55);
    },
    /** An open kiosk: posts, eave, drum and dome. `r` is to the middle of a side at the posts, `h` the height of the posts, `rise` that of the dome. Four sides make a square one. */
    chhatri(x, n, y, { r, h, rise = r * 0.95, sides: count = 8, stone = STONE, dome = stone, eave = stone, tip = dome, turn = 0, out = r * 0.42, spike = rise * 0.45, cover = 0.92, post = max(0.14, r * 0.13), base = 0.18, arches = false, parts = 16, bulb = 0.06 }) {
      const plan = ngon(r, count, [x, n], turn), full = grow(plan, post * 0.8);
      m.mass(stone, grow(plan, post), y, y + base);
      for (const [px, py] of plan) k.square(stone, px + (x - px) * 0.06, py + (n - py) * 0.06, [[post * 0.75, y + base], [post * 0.5, y + base + h * 0.12], [post * 0.5, y + h * 0.8], [post * 0.9, y + h]], turn);
      if (arches) for (const f of sides(plan)) { const half = f.long / 2 - post * 0.5, rise2 = min(half * 1.05, h * 0.4); for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((q) => { const [u, v] = bow(half, rise2, q / 8); return [u, y + h - rise2 * 1.12 + v]; }); s.quad(stone, f.at(...a, 0), f.at(...b, 0), f.at(b[0], y + h, 0), f.at(a[0], y + h, 0)); s.quad(stone, f.at(...b, -0.1), f.at(...a, -0.1), f.at(a[0], y + h, -0.1), f.at(b[0], y + h, -0.1)); } }
      m.mass(stone, full, y + h, y + h + 0.16); k.lid(stone, full, y + h, true);
      m.eave(eave, full, y + h + 0.2, out, out * 0.4, { thick: 0.07 });
      const up = y + h + 0.16, drum = max(0.12, r * 0.18);
      m.mass(stone, grow(plan, -r * 0.03), up, up + drum);
      m.dome(dome, x, n, up + drum, r * cover, rise, { tip, spike, parts, bulb });
      return up + drum + rise * 1.04 + spike;
    },
    /** A blind or real niche for `wall`: a pointed or flat recess with a colored back and, on request, a thin frame around it. */
    niche(f, u, w, y0, y1, { deep = 0.35, rise = w * 0.62, back = SHADE, side = STONE, frame, line = 0.12, lattice, door, open = false } = {}) {
      return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, arch: rise > 0, rise, side, open, fill(h, d) {
        const top = y1 - rise;
        if (back) { k.pane(back, f, h.u0, h.u1, y0, top, d); if (rise) for (let i = 0; i < 10; i++) { const at = (q) => { const [a, b] = bow(w / 2, rise, q / 10); return f.at(u + a, top + b, d); }; s.tri(back, f.at(u, top, d), at(i + 1), at(i)); } }
        if (lattice) k.pane(lattice, f, u - w * 0.36, u + w * 0.36, y0 + (y1 - y0) * 0.08, y0 + (y1 - y0) * 0.52, d + 0.05);
        if (door) { const wide = door.w / 2; k.wall(back, f, h.u0, h.u1, y0, top, d + 0.02, [m.niche(f, u, door.w, y0, y0 + door.h, { deep: 0.4, back: SHADE, side: back })]); if (door.frame) m.outline(door.frame, f, u, wide * 2 + 0.3, y0, y0 + door.h + 0.2, d + 0.05, door.line ?? 0.12); }
        if (frame) { const at = (q, e) => { const [a, b] = bow(w / 2 + e, rise + e, q / 10); return f.at(u + a, top + b, 0.04); }; if (rise) for (let i = 0; i < 10; i++) s.quad(frame, at(i, 0), at(i + 1, 0), at(i + 1, line), at(i, line)); for (const [a, b] of [[h.u0 - line, h.u0], [h.u1, h.u1 + line]]) k.pane(frame, f, a, b, y0, top, 0.04); }
      } };
    },
    /** The inside of a passage: two walls and a ceiling, from `d0` meters out to `d1`, which is further in. */
    tunnel(name, f, u0, u1, y0, top, d0, d1) { s.quad(name, f.at(u0, y0, d0), f.at(u0, y0, d1), f.at(u0, top, d1), f.at(u0, top, d0)); s.quad(name, f.at(u1, y0, d1), f.at(u1, y0, d0), f.at(u1, top, d0), f.at(u1, top, d1)); s.quad(name, f.at(u0, top, d1), f.at(u1, top, d1), f.at(u1, top, d0), f.at(u0, top, d0)); },
    /** A thin upright rectangle, drawn as four strips. */
    outline(name, f, u, w, y0, y1, d = 0.04, line = 0.12) { const a = u - w / 2, b = u + w / 2; k.pane(name, f, a, b, y1 - line, y1, d); k.pane(name, f, a, b, y0, y0 + line, d); k.pane(name, f, a, a + line, y0 + line, y1 - line, d); k.pane(name, f, b - line, b, y0 + line, y1 - line, d); },
    /** Pointed battlements along part of a side. */
    merlons(name, f, u0, u1, y, { pitch = 1.1, high = 0.9, thick = 0.3, d = 0, gap = 0.12, slit } = {}) {
      const n = max(1, round((u1 - u0) / pitch)), step = (u1 - u0) / n, w = step * (1 - gap) / 2;
      for (let i = 0; i < n; i++) {
        const u = u0 + step * (i + 0.5), at = [[-w, 0], [w, 0], [w, high * 0.55], [w * 0.55, high * 0.86], [0, high], [-w * 0.55, high * 0.86], [-w, high * 0.55]];
        k.slab(name, f, at.map(([a, b]) => [u + a, y + b]), d - thick, d);
        if (slit) k.pane(slit, f, u - w * 0.13, u + w * 0.13, y + high * 0.2, y + high * 0.55, d + 0.02);
      }
    },
  };
  return m;
}

/** Part of a side, from [right, out] to [right, out], as a side of its own. */
export function facet(f, [u0, d0], [u1, d1]) {
  const long = hypot(u1 - u0, d1 - d0), a = (u1 - u0) / long, b = (d1 - d0) / long, u = (u0 + u1) / 2, d = (d0 + d1) / 2;
  return { long, at: (v, y, e = 0) => f.at(u + a * v - b * e, y, d + b * v + a * e) };
}
/** The same side seen from behind, `d` meters out. */
export const behind = (f, d = 0) => ({ ...f, out: f.out.map((v) => -v), at: (u, y, e = 0) => f.at(-u, y, d - e) });
/** A corner of a plan given on a side as [right, out]. */
export const spot = (f, u, d) => { const [x, , z] = f.at(u, 0, d); return [x, -z]; };

export function jaipur(m) {
  const { s } = m;
  const k = {
    /** A grid of small dark windows, each in a thin pale line. */
    lattice(f, u0, u1, y0, y1, cols, rows, { dark = SHADE, line, d = 0.03, gap = 0.3, arch = false } = {}) {
      const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const u = u0 + w * (i + 0.5), a = (w * (1 - gap)) / 2, b = y0 + h * (j + gap / 2), c = b + h * (1 - gap), top = arch ? c - a * 0.9 : c;
        if (line) m.pane(line, f, u - a - 0.05, u + a + 0.05, b - 0.05, c + 0.05, d);
        m.pane(dark, f, u - a, u + a, b, top, d + 0.02);
        if (arch) s.tri(dark, f.at(u - a, top, d + 0.02), f.at(u + a, top, d + 0.02), f.at(u, c, d + 0.02));
      }
    },
    /** A roof edge that bends like a bamboo hut's: highest in the middle, low at its ends, from the wall to `out` meters in front of it. */
    bent(name, f, u, w, y, { rise = w * 0.22, out = 0.4, thick = 0.1, deep = out, parts = 10 } = {}) {
      const at = (i) => { const t = (i / parts) * 2 - 1; return [u + (t * w) / 2, y + rise * (1 - abs(t) ** 2.1)]; };
      for (let i = 0; i < parts; i++) {
        const [a, b] = at(i), [c, e] = at(i + 1), lo = out * 0.3;
        s.quad(name, f.at(a, b - lo, out), f.at(c, e - lo, out), f.at(c, e, -deep), f.at(a, b, -deep));
        s.quad(name, f.at(a, b - lo - thick, out), f.at(c, e - lo - thick, out), f.at(c, e - lo, out), f.at(a, b - lo, out));
        s.quad(name, f.at(a, b - thick, -deep), f.at(c, e - thick, -deep), f.at(c, e - lo - thick, out), f.at(a, b - lo - thick, out));
        s.quad(name, f.at(a, y - thick, 0), f.at(c, y - thick, 0), f.at(c, e, 0), f.at(a, b, 0));
      }
    },
    /** A row of arches between piers, open to a hall `deep` meters behind. `back` null leaves it open. */
    arcade(f, u0, u1, y0, y1, bays, { wall, back = SHADE, deep = 1.2, spring = 0.6, head = 0.35, line, post = 0.17, cusps = 0 } = {}) {
      const step = (u1 - u0) / bays, w = step * (1 - post), rise = (y1 - head - y0) * (1 - spring);
      m.wall(wall, f, u0, u1, y0, y1, 0, Array.from({ length: bays }, (_, i) => m.niche(f, u0 + step * (i + 0.5), w, y0, y1 - head, { deep, rise, back, side: wall, ...(line && { frame: line, line: 0.08 }) })));
      if (cusps) for (let i = 0; i < bays; i++) for (let q = 0; q < cusps; q++) {
        const c = u0 + step * (i + 0.5), foot = y1 - head - rise, [a, b, e] = [q, q + 1, q + 0.5].map((t) => bow(w / 2, rise, t / cusps)), n = hypot(e[0], e[1]) || 1, tip = [e[0] * (1 - (0.14 * w) / n / 1.6), e[1] * (1 - (0.14 * w) / n / 1.6)];
        s.tri(wall, f.at(c + a[0], foot + a[1], -0.05), f.at(c + tip[0], foot + tip[1], -0.05), f.at(c + b[0], foot + b[1], -0.05));
      }
    },
    /** A low wall with a pattern of dark holes. */
    parapet(name, f, u0, u1, y, h = 0.9, { pitch = 1.1, dark, thick = 0.25 } = {}) {
      m.block(name, f, u0, u1, y, y + h, -thick, 0); m.pane(name, behind(f, -thick), -u1, -u0, y, y + h, 0);
      if (dark) { const n = max(1, round((u1 - u0) / pitch)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) m.pane(dark, f, u0 + w * (i + 0.28), u0 + w * (i + 0.72), y + h * 0.25, y + h * 0.75, 0.02); }
    },
    /** A long roof with a curved ridge line over a rectangular plan, as on Rajput pavilions. `long` points along u. */
    barrel(name, f, u, w, d0, d1, y, high, { over = 0.5, droop = 0.35, parts = 12, spikes = 3, tip = name, spike = high * 0.75 + 0.3 } = {}) {
      const a = w / 2 + over, mid = (d0 + d1) / 2, b = abs(d1 - d0) / 2 + over, at = (i, j) => { const t = (i / parts) * 2 - 1, v = (j / parts) * 2 - 1; return f.at(u + a * t, y + high * (1 - abs(v) ** 2) * (1 - 0.25 * t ** 4) - droop * (t * t) - droop * 0.5 * v * v, mid - b * v); };
      for (let i = 0; i < parts; i++) for (let j = 0; j < parts; j++) { s.quad(name, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); const down = (p) => [p[0], p[1] - 0.12, p[2]]; s.quad(name, down(at(i, j)), down(at(i, j + 1)), down(at(i + 1, j + 1)), down(at(i + 1, j))); }
      for (const e of [-1, 1]) for (let j = 0; j < parts; j++) { const p = at(e < 0 ? 0 : parts, j), q = at(e < 0 ? 0 : parts, j + 1), lo = y - droop * 1.5; s.quad(name, [p[0], lo, p[2]], [q[0], lo, q[2]], q, p); s.quad(name, [q[0], lo, q[2]], [p[0], lo, p[2]], p, q); }
      for (let i = 0; i < spikes; i++) { const [x, n] = spot(f, u + (spikes > 1 ? (i / (spikes - 1) - 0.5) * w * 0.7 : 0), mid); m.finial(tip, x, n, y + high * 0.96, spike); }
    },
    /** Walls on a plan down to `foot`, with a flat roof and a parapet. */
    range(wall, roof, plan, foot, top, { rail = 0.8, trim, low } = {}) {
      s.skin(wall, [lift(plan, foot), lift(plan, top + rail)], { cap: false }); m.lid(roof, plan, top);
      if (rail) { const inner = grow(plan, -0.35); s.skin(wall, [lift([...inner].reverse(), top), lift([...inner].reverse(), top + rail)], { cap: false }); ring(wall, plan, inner, top + rail); }
      if (trim) m.ledge(trim, plan, [[0, top - 0.35], [0.4, top - 0.45], [0.4, top - 0.3], [0, top - 0.05]]);
      if (low) m.ledge(trim, plan, [[0, low - 0.15], [0.2, low], [0.2, low + 0.12], [0, low + 0.25]]);
    },
  };
  function ring(name, a, b, y) { a.forEach((p, i) => { const j = (i + 1) % a.length, [o, q, r, t] = [p, a[j], b[j], b[i]].map(([e, n]) => [e, y, -n]); s.quad(name, o, q, r, t); }); }
  k.ring = ring;
  return Object.assign(m, k);
}

// The pale yellow plaster of the forts.
export const WALL = "stone #dcb984", DEEP = "stone #c79f68", TRIM = "stone #ecd6ae", FLOOR = "stone #c9a985", ROOF = "stone #cfb48e", DARK = "stone #594335", DOME = "stone #e3c897", TIP = "gold #c9a052";
const FORT = { WALL, DEEP, TRIM, FLOOR, ROOF, DOME };
/** The deeper gold of Amber's walls. */
export const AMBER = { WALL: "stone #dda962", DEEP: "stone #c08a4a", TRIM: "stone #ecd09a", FLOOR: "stone #c79c6a", ROOF: "stone #cda56c", DOME: "stone #e2bc80" };
/** Palace wings, towers and kiosks. `up` gives the ground's height at a point. */
export function wings(m, up, { WALL, DEEP, TRIM, FLOOR, ROOF, DOME } = FORT) {
  const { s } = m;
  const over = (plan, f) => { const ps = plan.map((v) => v[0]), qs = plan.map((v) => v[1]), a = min(...ps), b = max(...ps), c = min(...qs), d = max(...qs), out = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) out.push(up(a + ((b - a) * i) / 8, c + ((d - c) * j) / 8)); return f(...out); };
  const foot = (plan) => over(grow(plan, 3), min) - 2;
  /** A wing of the palace. Sides listed in `court` (as "n", "e", "s", "w") get arcades, the others small windows, and `skip` leaves out those against another wing. */
  const nameOf = ([x, y]) => (abs(x) > abs(y) ? (x > 0 ? "e" : "w") : y > 0 ? "n" : "s");
  function wing(plan, base, tall, { floors = 2, court = "", skip = "", wall = WALL, back = DARK, bays, crest = true, pitch = 4.2, line = TRIM, top: roof = ROOF, blind = true } = {}) {
    const low = foot(plan), top = base + tall, one = tall / floors;
    for (const f of sides(plan)) {
      const id = nameOf(f.out), h = f.long / 2;
      if (skip.includes(id)) continue;
      const inside = court.includes(id);
      if (inside) {
        m.pane(wall, f, -h, h, low, base, 0);
        for (let j = 0; j < floors; j++) {
          const y = base + one * j, n = bays ?? max(1, round(f.long / 3.3));
          m.arcade(f, -h, h, y, y + one, n, { wall, back, deep: 1.5, line, spring: 0.62, head: 0.75, post: 0.24 });
          m.mould(DEEP, f, -h, h, [[0, y + one - 0.45], [0.8, y + one - 0.7], [0.8, y + one - 0.6], [0, y + one - 0.15]]);
        }
      } else {
        const n = max(1, round(f.long / pitch)), step = f.long / n, holes = [];
        for (let i = 0; i < n; i++) { const u = -h + step * (i + 0.5); holes.push(m.niche(f, u, 0.95, top - 2.7, top - 1.15, { deep: 0.3, rise: 0.5, back: DARK, side: wall, frame: line, line: 0.1 })); if (blind && floors > 1) holes.push(m.niche(f, u, 1.7, base + 0.9, base + one - 0.6, { deep: 0.2, rise: 1, back: DEEP, side: wall, frame: line, line: 0.1 })); }
        m.wall(wall, f, -h, h, low, top, 0, holes);
        for (const y of [base, top - 3.2]) m.mould(DEEP, f, -h, h, [[0, y - 0.15], [0.25, y], [0.25, y + 0.12], [0, y + 0.3]]);
        // Flat buttresses down the tall outer walls.
        if (base - low > 6) for (let i = 0; i <= n; i += 2) { const u = min(h - 0.5, max(-h + 0.5, -h + step * i)); m.block(wall, f, u - 0.5, u + 0.5, low, base - 0.2, 0, 0.4); }
        m.mould(DEEP, f, -h, h, [[0, top - 0.3], [0.45, top - 0.45], [0.45, top - 0.35], [0, top]]);
      }
      if (crest) { m.block(wall, f, -h, h, top, top + 0.55, -0.35, 0); m.pane(wall, behind(f, -0.35), -h, h, top, top + 0.55, 0); if (!inside) m.merlons(wall, f, -h, h, top + 0.5, { pitch: 1.15, high: 0.75, thick: 0.3 }); }
    }
    m.lid(roof, plan, top);
    return top;
  }
  /** Four wings around a small inner court. `out` holds the outer sides that nothing stands against. */
  function block([a, b, c, d], [e, f, g, h], base, tall, out) {
    const no = (list) => [...list].filter((x) => !out.includes(x)).join("");
    paved(box(e - 1, f + 1, g - 1, h + 1), base);
    wing(box(a, e, c, d), base, tall, { court: "e", skip: no("wns") }); wing(box(f, b, c, d), base, tall, { court: "w", skip: no("ens") });
    wing(box(e, f, c, g), base, tall, { court: "n", skip: `ew${no("s")}` }); wing(box(e, f, h, d), base, tall, { court: "s", skip: `ew${no("n")}` });
  }
  /** A domed kiosk on a roof. */
  const kiosk = (p, q, y, r, o = {}) => m.chhatri(p, q, y, { r, h: r * 1.35, rise: r * 0.95, sides: 8, stone: WALL, dome: DOME, eave: DEEP, tip: TIP, out: r * 0.4, spike: r * 0.55, arches: r > 1.4, parts: 18, ...o });
  /** An eight-sided tower on an outer corner, with a kiosk on top. */
  function tower(p, q, r, base, tall, o = {}) {
    const plan = ngon(r, 8, [p, q]), low = foot(plan), top = base + tall;
    s.skin(WALL, [lift(grow(plan, 0.6), low), lift(plan, base - 1), lift(plan, top)], { cap: false }); m.lid(ROOF, plan, top);
    for (const y of [base, top - 3, top - 0.3]) m.ledge(DEEP, plan, [[0, y - 0.15], [0.3, y], [0.3, y + 0.12], [0, y + 0.3]]);
    for (const f of sides(plan)) { m.pane(DARK, f, -0.35, 0.35, top - 2.4, top - 1.2, 0.04); m.outline(TRIM, f, 0, 0.95, top - 2.5, top - 1.05, 0.05, 0.1); }
    kiosk(p, q, top, r * 0.72, o);
  }
  const paved = (plan, y, name = FLOOR) => m.mass(name, plan, foot(plan), y);
  return { nameOf, over, foot, wing, block, kiosk, tower, paved };
}

/** The map's own ground in meters above the ground at `at`, by [east, north] meters from it. */
export function groundAt(folder, at) {
  const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
  if (!existsSync(join(folder, "scene.json"))) throw new Error(`Build ${folder} first: the walls stand on the ground of its scene.json.`);
  const { center } = read("place.json"), g = groundOf(read("scene.json").hills), e = (at[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), n = (at[0] - center[0]) * 111320, zero = g(e, -n);
  return (x, y) => g(e + x, -(n + y)) - zero;
}
/** Where a point given in meters from `at` is on the map. */
export const spotAt = (at, [e, n]) => [at[0] + n / 111320, at[1] + e / (111320 * cos((at[0] * PI) / 180))].map((v) => round(v * 1e6) / 1e6);

/** Carries every wall that ends at the street on below it, by `down` meters, because the ground falls away along a wide building. */
export function deepen(s, down) {
  for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => p.slice(i + k, i + k + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.abs(n[1]) < 0.05 * Math.hypot(...n)) for (const k of [1, 4, 7]) if (p[i + k] < 0.03) p[i + k] = Math.min(p[i + k], -down);
  }
}
/** With GLB=/folder in the environment, only saves the model there. Otherwise puts it on the map. */
export async function put(folder, m, { deep, ...o }) {
  if (deep) deepen(m.s, deep);
  console.log(`${o.id}: ${round(m.count()).toLocaleString("en")} triangles, highest point ${m.high().toFixed(1)} m`);
  if (process.env.GLB) { mkdirSync(process.env.GLB, { recursive: true }); writeFileSync(join(process.env.GLB, `${o.id}.glb`), m.save()); return; }
  const tmp = mkdtempSync(join(tmpdir(), "jaipur-"));
  try {
    writeFileSync(join(tmp, "a.glb"), m.save());
    await addLandmark(folder, join(tmp, "a.glb"), { by: "gdilla", source: `https://www.openstreetmap.org/${{ w: "way", r: "relation" }[o.building[0]]}/${o.building.slice(1)}`, license: "ODbL-1.0", credit: "© OpenStreetMap contributors", ...o }, console.log);
  } finally { rmSync(tmp, { recursive: true }); }
}
