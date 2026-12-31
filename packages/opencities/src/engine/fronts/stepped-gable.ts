import { type House, rgb, shade } from "./kit.ts";
import { pick } from "./parts.ts";

const WHITE = rgb("#efece3"), STONE = rgb("#cfc6b2"), WOOD = ["#5a2420", "#23382f", "#2a2c2e", "#3b2f27", "#6b3a2c"];

/** A Flemish brick house with a stepped gable: windows in tall shallow niches, a pale band under each floor, and brick steps with a thin coping up both sides of the roof. */
export function steppedGable(house: House) {
  const { k, len, eaves, wall, roof, roll, front, shop, gable, fine } = house;
  if (!front || eaves < 2.6 || len < 2.8) return;
  // The gable is as wide as the roof behind it. Without a measured one it takes the usual width, and the rest of the front has a straight top.
  const peak = gable?.reduce((a, b) => (b[1] > a[1] ? b : a)), measured = !!peak && gable!.length > 2, u = measured ? Math.min(len - 1, Math.max(1, peak![0])) : len / 2, half = Math.min(measured ? 7 : 4.2, u, len - u), from = u - half, to = u + half;
  const tall = measured ? peak![1] - eaves : half * 1.25, bays = Math.max(2, Math.round((2 * half) / 2.1)), step = (2 * half - 0.3) / bays, at = (i: number) => from + 0.15 + step * (i + 0.5);
  const base = 0.35, floors = Math.max(1, Math.round((eaves - base) / 3.2)), storey = (eaves - base) / floors, frame = roll(61) < 0.6 ? WHITE : rgb(pick(WOOD, roll(62))), wood = rgb(pick(WOOD, roll(63))), door = roll(64) < 0.5 ? 0 : bays - 1, w = Math.min(1.15, step * 0.62), dark = shade(wall, 0.72);
  k.panel(0, len, 0, eaves, 0.05, wall);
  k.panel(0, len, 0, base, 0.08, shade(STONE, 0.8));
  for (let f = 0; f < floors; f++) {
    const h = base + storey * f, sill = h + (f ? 0.75 : 0.65), head = h + storey - 0.45;
    if (f) k.panel(from, to, h + 0.05, h + 0.2, 0.065, STONE);
    if (!f && shop) { k.panel(from + 0.2, to - 0.2, 0.05, storey - 0.15, 0.08, wood); for (const s of [-1, 1]) k.glass(u + s * half * 0.55 - half * 0.32, u + s * half * 0.55 + half * 0.32, 0.6, storey - 0.5, 0.1); k.glass(u - 0.4, u + 0.4, 0.2, 2.2, 0.1); continue; }
    for (let i = 0; i < bays; i++) {
      if (!f && i === door) { k.panel(at(i) - 0.62, at(i) + 0.62, 0, 2.55, 0.075, STONE); k.panel(at(i) - 0.48, at(i) + 0.48, 0.12, 2.15, 0.09, wood); k.glass(at(i) - 0.45, at(i) + 0.45, 2.2, 2.48, 0.09); continue; }
      // The niche around a window goes up to a flat arch.
      k.panel(at(i) - w / 2 - 0.2, at(i) + w / 2 + 0.2, sill - 0.35, head + 0.28, 0.056, dark);
      k.window(at(i), w, sill, head, 0.05, frame, "both"); k.box(at(i) - w / 2 - 0.12, at(i) + w / 2 + 0.12, sill - 0.12, sill, 0.05, 0.14, STONE);
      if (fine) k.panel(at(i) - w / 2, at(i) + w / 2, sill + (head - sill) * 0.72, sill + (head - sill) * 0.72 + 0.05, 0.11, frame);
    }
  }
  // Steps about half a meter high, each a little above the slope behind it, up to a narrow top piece.
  const count = Math.max(4, Math.min(12, Math.round(tall / 0.62))), top = 0.36, run = (half - top) / count, high = tall / count, back = -0.32;
  for (let i = 0; i <= count; i++) {
    const wide = half - run * i, h0 = eaves + high * i - (i ? 0.02 : 0), h1 = eaves + high * (i + 1) + (i === count ? 0.25 : 0.12), side = i === count ? wide : run;
    k.panel(u - wide, u + wide, h0, h1, 0.05, wall);
    k.quad([u + wide, h0, back], [u - wide, h0, back], [u - wide, h1, back], [u + wide, h1, back], shade(wall, 0.85), [0, 0, -1]);
    for (const s of [-1, 1] as const) {
      const x = u + s * wide, [v0, v1] = s < 0 ? [back, 0.05] : [0.05, back];
      k.quad([x, h0, v0], [x, h0, v1], [x, h1, v1], [x, h1, v0], shade(wall, 0.93), [s, 0, 0]);
      if (i === count && s > 0) continue;
      // The coping sticks out a little.
      const a = i === count ? u - wide - 0.05 : s < 0 ? x - 0.05 : x - side - 0.02, b = i === count ? u + wide + 0.05 : s < 0 ? x + side + 0.02 : x + 0.05;
      k.box(a, b, h1, h1 + 0.07, back, 0.1, shade(STONE, 0.78));
    }
  }
  // One or two windows in the gable, under an arch.
  for (let h = eaves + 0.55, n = 0; n < 2 && h + 1.5 < eaves + tall * 0.8; h += 2.5, n++) {
    const reach = half * (1 - (h + 1.5 - eaves) / tall) - 0.35, wide = Math.min(n ? 0.7 : 0.95, reach * 1.6), two = !n && reach > 1.7;
    if (wide < 0.45) break;
    for (const x of two ? [u - 0.85, u + 0.85] : [u]) { k.panel(x - wide / 2 - 0.18, x + wide / 2 + 0.18, h - 0.3, h + 1.45, 0.056, dark); k.window(x, wide, h, h + 1.2, 0.05, frame, "both"); }
  }
  // Iron anchors tie the floors to the wall.
  if (fine) for (let f = 1; f <= floors; f++) for (let i = 0; i <= bays; i++) { const x = from + 0.15 + step * i; if (x > from + 0.1 && x < to - 0.1) k.panel(x - 0.025, x + 0.025, base + storey * f - 0.3, base + storey * f + 0.35, 0.075, rgb("#2b2b2c")); }
  // The roof behind a gable that the scan didn't show, and a gutter beside it.
  if (!measured) { const deep = -3.2, rise = tall * 0.92, l = Math.hypot(rise, half); for (const s of [-1, 1] as const) { const [v0, v1] = s < 0 ? [deep, back] : [back, deep]; k.quad([u + s * half, eaves, v0], [u + s * half, eaves, v1], [u, eaves + rise, v1], [u, eaves + rise, v0], roof, [(s * rise) / l, half / l, 0]); } }
  for (const [a, b] of [[0, from], [to, len]]) if (b - a > 0.3) k.box(a, b, eaves - 0.15, eaves + 0.08, 0.05, 0.3, STONE);
}
