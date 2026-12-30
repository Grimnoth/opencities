// Larger pieces that several house styles share, such as steps and porch roofs.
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
