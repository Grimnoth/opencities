// Larger pieces that several house styles share, such as steps and garage doors.
import { HOUSES } from "../houses.ts";
import { type Color, type House, type Kit, rgb, shade } from "./kit.ts";

export const pick = <T,>(list: T[], roll: number) => list[Math.floor(roll * list.length)];

/** Cuts a long wall into houses of the usual width. Each makes its own choices, and the first one keeps the wall's own color. */
export function row({ len, wall, roll }: House, style: string, draw: (from: number, wide: number, wall: Color, own: (salt: number) => number) => void) {
  const count = Math.max(1, Math.round(len / HOUSES[style].row!)), wide = len / count;
  for (let n = 0; n < count; n++) { const own = (salt: number) => roll(salt + n * 37); draw(n * wide, wide, n ? rgb(pick(HOUSES[style].walls, own(71))) : wall, own); }
}

/** Steps from the sidewalk up to the front door, with a low wall on both sides. */
export function steps(k: Kit, u: number, half: number, rise: number, deep: number, color: Color, wall: Color, fine: boolean) {
  const count = Math.max(3, Math.round(rise / (fine ? 0.19 : 0.5))), landing = Math.min(0.9, deep * 0.3), run = (deep - landing) / count;
  k.quad([u - half, rise, landing], [u + half, rise, landing], [u + half, rise, 0], [u - half, rise, 0], color, [0, 1, 0]);
  for (let i = 0; i < count; i++) {
    const v = landing + i * run, h = rise * (1 - i / count), low = rise * (1 - (i + 1) / count);
    k.panel(u - half, u + half, low, h, v, shade(color, 0.8));
    k.quad([u - half, low, v + run], [u + half, low, v + run], [u + half, low, v], [u - half, low, v], color, [0, 1, 0]);
  }
  for (const s of [-1, 1]) {
    const x0 = u + s * half, x1 = x0 + s * 0.18, rail = 0.75, [l, r] = s < 0 ? [x1, x0] : [x0, x1];
    for (const [x, out] of [[x0, -s], [x1, s]]) {
      k.quad([x, 0, 0], [x, 0, landing], [x, rise + rail, landing], [x, rise + rail, 0], wall, [out, 0, 0]);
      k.quad([x, 0, landing], [x, 0, deep], [x, rail, deep], [x, rise + rail, landing], wall, [out, 0, 0]);
    }
    k.quad([l, rail, deep], [r, rail, deep], [r, rise + rail, landing], [l, rise + rail, landing], wall, [0, 0.8, 0.6]);
    k.box(l - 0.05, r + 0.05, 0, rail + 0.35, deep - 0.05, deep + 0.22, wall);
  }
}

/** A garage door of wide panels, with small panes along its top. */
export function garage(k: Kit, u: number, w: number, top: number, v: number, color: Color, trim: Color) {
  k.box(u - w / 2 - 0.14, u + w / 2 + 0.14, 0, top + 0.16, v, v + 0.06, trim);
  k.panel(u - w / 2, u + w / 2, 0, top, v + 0.08, color);
  for (let i = 1; i < 4; i++) k.panel(u - w / 2, u + w / 2, (top * i) / 4 - 0.02, (top * i) / 4 + 0.02, v + 0.09, shade(color, 0.7));
  for (let i = 0; i < 4; i++) k.glass(u - w / 2 + (w * (i + 0.16)) / 4, u - w / 2 + (w * (i + 0.84)) / 4, top * 0.8, top * 0.94, v + 0.1);
}

/** A small gable on a flat roof, with its own roof behind it. */
export function gablet(k: Kit, u0: number, u1: number, h: number, rise: number, v: number, wall: Color, trim: Color, accent: Color) {
  const u = (u0 + u1) / 2, back = -2.6, roof = rgb("#5f5b57"), slope = (u1 - u0) / 2, l = Math.hypot(rise, slope);
  k.quad([u0, h, back], [u0, h, v], [u, h + rise, v], [u, h + rise, back], roof, [-rise / l, slope / l, 0]);
  k.quad([u1, h, v], [u1, h, back], [u, h + rise, back], [u, h + rise, v], roof, [rise / l, slope / l, 0]);
  // Seen from behind, it is closed.
  k.quad([u1, h, back], [u0, h, back], [u, h + rise, back], [u, h + rise, back], shade(wall, 0.8), [0, 0, -1]);
  decorate(k, [[u0, h], [u, h + rise], [u1, h]], h, h + rise, wall, trim, accent, v);
}

/** Shingles, a small window or a sunburst, and boards along the edge of a gable. */
export function decorate(k: Kit, line: [number, number][], h0: number, top: number, wall: Color, trim: Color, accent: Color, v = 0.12) {
  const tip = line.find((p) => p[1] === top)![0], shingle = shade(wall, 0.86);
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, x] = line[i], [b, y] = line[i + 1];
    if (x > h0) k.triangle([a, h0, v], [b, y, v], [a, x, v], shingle);
    if (y > h0) k.triangle([a, h0, v], [b, h0, v], [b, y, v], shingle);
    k.strip(a, x - 0.08, b, y - 0.08, 0.28, v + 0.06, trim);
  }
  const [l, r] = [line[0][0], line[line.length - 1][0]], tall = top - h0;
  // Rows of shingles.
  for (let h = h0 + 0.3; h < top - 0.5; h += 0.3) { const s = (h - h0) / tall; k.panel(l + (tip - l) * s + 0.15, r - (r - tip) * s - 0.15, h, h + 0.04, v + 0.01, shade(shingle, 0.8)); }
  k.box(l, r, h0 - 0.12, h0 + 0.1, 0.06, v + 0.16, trim);
  if (tall > 1.9) k.window(tip, 0.75, h0 + 0.45, h0 + Math.min(1.5, tall * 0.55), v + 0.02, trim);
  else k.arch(tip, Math.min(1.1, tall * 0.8), h0 + 0.18, v + 0.03, accent);
}

/** A roof line that stands on top of a flat front, such as a low gable or a butterfly roof. It reaches a little way back and leans out over the wall. */
export function crest(k: Kit, line: [u: number, h: number][], h0: number, out: number, wall: Color, roof: Color, edge: Color) {
  const back = -3.2;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, x] = line[i], [b, y] = line[i + 1], l = Math.hypot(b - a, y - x), n = [-(y - x) / l, (b - a) / l, 0] as const, thick = 0.22;
    for (const [v, way] of [[0.06, 1], [back, -1]] as const) {
      const [p, q] = way > 0 ? [[a, x], [b, y]] : [[b, y], [a, x]];
      if (Math.max(x, y) > h0 + 0.02) k.quad([p[0], h0, v], [q[0], h0, v], [q[0], q[1], v], [p[0], p[1], v], wall, [0, 0, way]);
    }
    k.quad([a, x + thick, out], [b, y + thick, out], [b, y + thick, back], [a, x + thick, back], roof, n);
    k.quad([a, x, 0], [b, y, 0], [b, y, out], [a, x, out], shade(edge, 0.75), [-n[0], -n[1], 0]);
    k.quad([a, x, out], [b, y, out], [b, y + thick, out], [a, x + thick, out], edge);
  }
  for (const [[u, h], s] of [[line[0], -1], [line[line.length - 1], 1]] as const) {
    const [v0, v1] = s < 0 ? [back, out] : [out, back];
    k.quad([u, h0, v0], [u, h0, v1], [u, h + 0.22, v1], [u, h + 0.22, v0], edge, [s, 0, 0]);
  }
}

/** A porch roof that leans on the wall. `h` is its height at the wall. */
export function lean(k: Kit, u0: number, u1: number, h: number, drop: number, deep: number, roof: Color, under: Color) {
  const l = Math.hypot(deep, drop);
  k.quad([u0, h - drop, deep], [u1, h - drop, deep], [u1, h, 0], [u0, h, 0], roof, [0, deep / l, drop / l]);
  k.quad([u0, h - drop - 0.1, 0], [u1, h - drop - 0.1, 0], [u1, h - drop - 0.1, deep], [u0, h - drop - 0.1, deep], shade(under, 0.75), [0, -1, 0]);
  k.panel(u0, u1, h - drop - 0.14, h - drop + 0.04, deep, under);
}

/** The top of a front that stands up like a screen, such as a stepped gable. `profile` goes up from the eaves, as a height and half the width there. */
export function screen(k: Kit, u: number, profile: [h: number, half: number][], v: number, wall: Color, edge: Color) {
  const back = -0.3;
  for (let i = 0; i + 1 < profile.length; i++) {
    const [h0, a] = profile[i], [h1, b] = profile[i + 1], l = Math.hypot(h1 - h0, a - b) || 1;
    if (h1 > h0) { k.quad([u - a, h0, v], [u + a, h0, v], [u + b, h1, v], [u - b, h1, v], wall); k.quad([u + a, h0, back], [u - a, h0, back], [u - b, h1, back], [u + b, h1, back], shade(wall, 0.85), [0, 0, -1]); }
    const n = [(h1 - h0) / l, (a - b) / l] as const;
    k.quad([u + a, h0, v + 0.08], [u + a, h0, back], [u + b, h1, back], [u + b, h1, v + 0.08], edge, [n[0], n[1], 0]);
    k.quad([u - a, h0, back], [u - a, h0, v + 0.08], [u - b, h1, v + 0.08], [u - b, h1, back], edge, [-n[0], n[1], 0]);
    // A pale stone edge.
    if (l > 0.05) for (const s of [-1, 1]) k.strip(u + s * (a - 0.07), h0, u + s * (b - 0.07), h1, 0.16, v + 0.08, edge);
  }
  const [h, w] = profile[profile.length - 1];
  if (w > 0.05) k.quad([u - w, h, v + 0.08], [u + w, h, v + 0.08], [u + w, h, back], [u - w, h, back], edge, [0, 1, 0]);
}
