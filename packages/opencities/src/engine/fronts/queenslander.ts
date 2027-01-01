import { type Color, type House, type Kit, rgb, shade } from "./kit.ts";
import { porchGable } from "./bungalow.ts";
import { lean, pick } from "./parts.ts";

const WHITE = rgb("#f4f2ea"), DARK = rgb("#3d3a35"), BOARDS = rgb("#8c7c6a");

/** The open space under the house, from `u0` to `u1`: timber stumps in the dark behind upright battens. */
function under(k: Kit, u0: number, u1: number, floor: number, v: number, trim: Color, fine: boolean) {
  if (u1 - u0 < 0.3) return;
  k.panel(u0, u1, 0, floor, v, DARK);
  const gap = fine ? 0.21 : 0.7, wide = fine ? 0.09 : 0.3;
  for (let u = u0 + gap / 2; u < u1 - wide / 2; u += gap) k.panel(u - wide / 2, u + wide / 2, 0.12, floor - 0.1, v + 0.03, trim);
  const posts = Math.max(1, Math.round((u1 - u0) / 2.6));
  for (let i = 0; i <= posts; i++) { const u = u0 + 0.09 + ((u1 - u0 - 0.18) * i) / posts; k.box(u - 0.09, u + 0.09, 0, floor, v, v + 0.08, trim); }
}

/** Overlapping boards on a wall, from `h0` to `h1`. */
function boards(k: Kit, u0: number, u1: number, h0: number, h1: number, v: number, wall: Color, fine: boolean) {
  k.panel(u0, u1, h0, h1, v, wall);
  if (fine) for (let y = h0 + 0.18; y < h1 - 0.05; y += 0.19) k.panel(u0, u1, y, y + 0.022, v + 0.008, shade(wall, 0.8));
}

/** A casement window under a small hood of bent iron, which keeps the summer sun and rain out. */
function hooded(k: Kit, u: number, w: number, h0: number, h1: number, v: number, trim: Color, roof: Color, hood: boolean) {
  k.window(u, w, h0, h1, v, trim, w > 1 ? "both" : "across");
  k.box(u - w / 2 - 0.12, u + w / 2 + 0.12, h0 - 0.1, h0 - 0.02, v, v + 0.1, trim);
  if (!hood || !k.free(u - w, u + w, h0, h1 + 0.4)) return;
  const l = u - w / 2 - 0.16, r = u + w / 2 + 0.16, y = h1 + 0.36, low = h1 - 0.12, out = v + 0.62;
  k.quad([l, low, out], [r, low, out], [r, y, v], [l, y, v], roof, [0, 0.72, 0.69]);
  k.quad([l, low, v], [l, low, out], [l, y, v], [l, y, v], shade(trim, 0.92), [-1, 0, 0]); k.quad([r, low, out], [r, low, v], [r, y, v], [r, y, v], shade(trim, 0.92), [1, 0, 0]);
}

/** Open timber stairs from the veranda straight down to the garden. */
function stairs(k: Kit, u: number, half: number, floor: number, deep: number, run: number, trim: Color, fine: boolean) {
  const count = Math.max(3, Math.round(floor / (fine ? 0.19 : 0.45)));
  for (let i = 0; i < count; i++) { const y = floor * (1 - (i + 1) / (count + 1)), v = deep + (run * (i + 0.5)) / count; k.box(u - half, u + half, y - 0.05, y, v - run / count / 2, v + run / count / 2 + 0.03, BOARDS); }
  for (const s of [-1, 1]) {
    const x = u + s * (half + 0.04), end = deep + run;
    // The board that carries the steps, and the handrail above it.
    for (const [low, high] of [[-0.24, 0], [0.82, 0.92], [0.42, 0.48]]) for (const way of [-1, 1]) {
      const a = [x, floor + low, deep] as const, b = [x, Math.max(0, low), end] as const, c = [x, Math.max(0.04, high), end] as const, d = [x, floor + high, deep] as const;
      if (way * s > 0) k.quad(...(way > 0 ? [b, a, d, c] as const : [a, b, c, d] as const), trim, [way, 0, 0]); else if (fine) k.quad(...(way > 0 ? [b, a, d, c] as const : [a, b, c, d] as const), shade(trim, 0.86), [way, 0, 0]);
    }
    k.box(x - 0.05, x + 0.05, 0, 1, end - 0.1, end, trim);
  }
}

/** The Queenslander: a light timber house on stumps under an iron roof, with a deep veranda, white rails and stairs down to the garden. Often one room stands forward under a gable of its own. */
export function queenslander({ k, len, eaves, wall, roof, front, street, gap, gable, roll, fine }: House) {
  if (eaves < 2.5 || len < 1.2) return;
  const trim = roll(73) < 0.85 ? WHITE : rgb(pick(["#e6e0cf", "#dfe6e6", "#5c6a66"], roll(74))), floor = Math.min(2.7, Math.max(0.45, eaves - 3.25)), head = Math.min(floor + 2.25, eaves - 0.35), sill = Math.min(floor + 0.95, head - 0.7);
  const cover = roll(75) < 0.6 ? roof : trim;
  // Without room for a veranda the house stands right on the footpath, and its stairs are at the side.
  if (!front || gap < 1.4) {
    under(k, 0, len, floor, 0.04, shade(trim, 0.92), fine && floor > 0.9);
    boards(k, 0, len, floor, eaves, 0.06, wall, fine);
    k.box(0, len, floor - 0.12, floor + 0.02, 0.06, 0.1, trim); k.box(0, len, eaves - 0.16, eaves + 0.02, 0.06, 0.3, trim);
    const count = len < 2.6 ? 0 : Math.max(1, Math.round(len / 3.6));
    for (let i = 0; i < count; i++) hooded(k, (len * (i + 0.5)) / count, 0.95, sill, head, 0.06, trim, cover, roll(80 + i) < 0.6 && !(front && gap < 0.8));
    if (gable) for (let i = 0; i + 1 < gable.length; i++) k.strip(gable[i][0], gable[i][1] - 0.08, gable[i + 1][0], gable[i + 1][1] - 0.08, 0.2, 0.28, trim);
    return;
  }
  // Reserve room for the stairs before leaving a gap in the railing.
  // On a tight lot the veranda has a continuous rail and a side entry.
  const deep = Math.min(2.5, Math.max(0.8, gap - Math.max(1.3, floor * 0.8 + 0.15)));
  const run = Math.min(floor * 1.35 + 0.3, gap - deep - 0.15), steps = run > floor * 0.55 && run > 0.35;
  const left = roll(72) < 0.5, forward = len > 7.6 && gap > 1.5 && roll(76) < 0.55, room = forward ? Math.min(4.6, len * 0.42) : 0;
  const u0 = forward && left ? room : 0, u1 = forward && !left ? len - room : len, wide = u1 - u0, top = Math.min(eaves - 0.12, floor + 3), drop = Math.min(0.5, top - floor - 2.05), low = top - Math.max(0.2, drop);
  // The wall behind the veranda, with its door and long windows.
  boards(k, u0, u1, floor, eaves, 0.06, wall, fine);
  const count = Math.max(2, Math.round(wide / 2.1)), bay = wide / count, gate = forward ? (left ? 0 : count - 1) : count > 2 ? Math.floor(count / 2) : roll(77) < 0.5 ? 0 : count - 1, entry = u0 + bay * (gate + 0.5), door = rgb(pick(["#5a3626", "#2f4a46", "#7a2f28", "#34414f", "#8a6a44"], roll(78)));
  k.panel(entry - 0.62, entry + 0.62, floor, head + 0.12, 0.08, trim); k.panel(entry - 0.45, entry + 0.45, floor, head - 0.2, 0.1, door); k.glass(entry - 0.45, entry + 0.45, head - 0.14, head + 0.06, 0.1);
  for (let i = 0; i < count; i++) if (i !== gate) k.window(u0 + bay * (i + 0.5), Math.min(1.1, bay * 0.6), floor + 0.25, head, 0.08, trim, "upright");
  // The veranda: its floor, its posts, its rails and the band of slats under the roof.
  k.box(u0, u1, floor - 0.2, floor, 0.06, deep, BOARDS);
  if (floor > 0.9) under(k, u0, u1, floor - 0.2, deep - 0.12, trim, fine); else k.panel(u0, u1, 0, floor - 0.2, deep - 0.1, DARK);
  for (let i = 0; i <= count; i++) {
    const u = Math.min(u1 - 0.07, Math.max(u0 + 0.07, u0 + bay * i));
    k.box(u - 0.06, u + 0.06, floor, low, deep - 0.14, deep - 0.02, trim);
    // Curved brackets, drawn as short braces.
    for (const s of [-1, 1]) if ((i > 0 || s > 0) && (i < count || s < 0)) k.strip(u + s * 0.05, low - 0.55, u + s * 0.5, low - 0.1, fine ? 0.09 : 0.14, deep - 0.05, trim);
  }
  k.box(u0, u1, low - 0.12, low + 0.02, deep - 0.14, deep, trim);
  for (let i = 0; i < count; i++) if (i !== gate || !steps) {
    const a = u0 + bay * i + 0.06, b = a + bay - 0.12, thin = fine ? 0.13 : 0.4, w = fine ? 0.02 : 0.07;
    k.box(a, b, floor + 0.88, floor + 0.96, deep - 0.13, deep - 0.03, trim); k.panel(a, b, floor + 0.1, floor + 0.16, deep - 0.06, trim);
    for (let u = a + thin / 2; u < b; u += thin) k.panel(u - w, u + w, floor + 0.12, floor + 0.9, deep - 0.07, trim);
  }
  lean(k, u0 - (forward && left ? 0 : 0.25), u1 + (forward && !left ? 0 : 0.25), top, top - low, deep + 0.3, roof, trim);
  if (steps) stairs(k, entry, Math.min(0.62, bay * 0.4), floor, deep, run, trim, fine);
  k.box(0, len, eaves - 0.14, eaves + 0.03, 0.06, 0.32, trim);
  if (forward) {
    const a = left ? 0 : len - room, b = a + room, at = (a + b) / 2, h = Math.min(eaves - 0.05, floor + 3.05);
    under(k, a, b, floor - 0.02, deep - 0.06, trim, fine);
    k.box(a, b, floor, h, 0.06, deep, wall);
    boards(k, a, b, floor, h, deep + 0.01, wall, fine);
    for (const u of [a + 0.06, b - 0.06]) k.box(u - 0.06, u + 0.06, floor, h, deep, deep + 0.05, trim);
    k.box(a, b, floor - 0.1, floor + 0.04, deep, deep + 0.05, trim);
    hooded(k, at, Math.min(1.9, room * 0.48), sill, head, deep + 0.02, trim, cover, true);
    porchGable(k, a, b, h, Math.min(1.7, room * 0.3), deep, wall, roof, trim, fine);
  } else if (street && !gable && roll(79) < 0.4) {
    // A small gable marks the stairs.
    porchGable(k, entry - bay * 0.45, entry + bay * 0.45, low + 0.05, Math.min(0.8, bay * 0.3), deep + 0.1, trim, roof, trim, fine);
  }
  if (gable) for (let i = 0; i + 1 < gable.length; i++) k.strip(gable[i][0], gable[i][1] - 0.08, gable[i + 1][0], gable[i + 1][1] - 0.08, 0.2, 0.34, trim);
}
