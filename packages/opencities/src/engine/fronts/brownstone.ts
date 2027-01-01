import { type House, rgb, shade } from "./kit.ts";

/** A New York or Boston row house: steps up to a tall parlor floor, stone lintels and a heavy cornice. */
export function brownstone({ k, len, eaves, wall, roll, front, gap, shop }: House) {
  if (!front || eaves < 6) return;
  const stone = shade(wall, 1.12), dark = shade(wall, 0.72), frame = rgb(["#2e2a27", "#3b2f28", "#ded6c4"][Math.floor(roll(41) * 3)]), wood = rgb(["#3d2417", "#5a2e1c", "#1f2a26", "#241d1a"][Math.floor(roll(42) * 4)]);
  const crown = rgb(["#4a352b", "#5c4334", "#2f2b28", "#6b4a3a"][Math.floor(roll(43) * 4)]), units = len > 9.5 ? Math.round(len / 6.4) : 1, wide = len / units;
  k.panel(0, len, 0, eaves, 0.08, wall);
  // The steps climb over the sidewalk's edge only where there is room to walk past them.
  const deep = shop ? 0 : Math.min(3, gap - 2.2), stoop = deep > 1.4 && eaves > 8, rise = stoop ? 1.75 : 0.35, cornice = eaves > 9 ? 1 : 0.8;
  const ground = shop ? 3.9 : rise, floors = Math.max(1, Math.round((eaves - cornice - ground - 0.5) / 3.35)), storey = (eaves - cornice - ground - 0.5) / (floors + 0.25);
  for (let n = 0; n < units; n++) {
    const from = n * wide, bays = wide < 4.6 ? 2 : wide < 8 ? 3 : Math.round(wide / 2.2), step = (wide - 0.5) / bays, at = (i: number) => from + 0.25 + step * (i + 0.5), left = roll(44) < 0.5, door = left ? 0 : bays - 1, w = Math.min(1.08, step * 0.56);
    for (let f = 0; f < floors; f++) {
      const tall = f === 0 && !shop, h = ground + (f ? storey * (f + 0.25) : 0), high = tall ? storey * 1.25 - 0.95 : Math.min(2, storey - 1.25), sill = h + (tall ? 0.45 : 0.8);
      for (let i = 0; i < bays; i++) {
        if (tall && i === door) continue;
        const u = at(i);
        k.window(u, w, sill, sill + high, 0.08, frame);
        k.box(u - w / 2 - 0.2, u + w / 2 + 0.2, sill + high + 0.06, sill + high + 0.32, 0.08, tall ? 0.34 : 0.24, stone);
        k.box(u - w / 2 - 0.14, u + w / 2 + 0.14, sill - 0.16, sill, 0.08, 0.26, stone);
      }
    }
    if (!shop) {
      const u = at(door), dw = Math.min(1.3, step * 0.72), top = rise + 2.35;
      k.box(u - dw / 2 - 0.34, u - dw / 2, rise, top + 0.55, 0.08, 0.3, stone);
      k.box(u + dw / 2, u + dw / 2 + 0.34, rise, top + 0.55, 0.08, 0.3, stone);
      k.panel(u - dw / 2, u + dw / 2, rise, top, 0.1, wood);
      for (const s of [-1, 1]) k.glass(u + s * dw / 4 - dw * 0.15, u + s * dw / 4 + dw * 0.15, rise + 1.05, top - 0.2, 0.13);
      k.glass(u - dw / 2, u + dw / 2, top + 0.08, top + 0.5, 0.11);
      // The hood over the door rests on two brackets.
      k.box(u - dw / 2 - 0.5, u + dw / 2 + 0.5, top + 0.55, top + 0.85, 0.08, 0.72, stone);
      for (const s of [-1, 1]) k.box(u + s * (dw / 2 + 0.2) - 0.11, u + s * (dw / 2 + 0.2) + 0.11, top + 0.1, top + 0.55, 0.3, 0.6, dark);
      if (stoop) {
        const steps = 9, half = dw / 2 + 0.2, landing = 0.75, run = (deep - landing) / steps;
        k.quad([u - half, rise, landing], [u + half, rise, landing], [u + half, rise, 0], [u - half, rise, 0], stone, [0, 1, 0]);
        for (let i = 0; i < steps; i++) {
          const v = landing + i * run, h = rise * (1 - i / steps), low = rise * (1 - (i + 1) / steps);
          k.panel(u - half, u + half, low, h, v, dark);
          k.quad([u - half, low, v + run], [u + half, low, v + run], [u + half, low, v], [u - half, low, v], stone, [0, 1, 0]);
        }
        for (const s of [-1, 1]) {
          const x0 = u + s * half, x1 = u + s * (half + 0.24), rail = 0.62;
          for (const [x, side] of [[x0, -s], [x1, s]]) {
            k.quad([x, 0, 0], [x, 0, landing], [x, rise + rail, landing], [x, rise + rail, 0], wall, [side, 0, 0]);
            k.quad([x, 0, landing], [x, 0, deep], [x, rail, deep], [x, rise + rail, landing], wall, [side, 0, 0]);
          }
          const [l, r] = s < 0 ? [x1, x0] : [x0, x1];
          k.quad([l, rise + rail, landing], [r, rise + rail, landing], [r, rise + rail, 0], [l, rise + rail, 0], stone, [0, 1, 0]);
          k.quad([l, rail, deep], [r, rail, deep], [r, rise + rail, landing], [l, rise + rail, landing], stone, [0, 0.8, 0.6]);
          k.box(l - 0.07, r + 0.07, 0, 1.15, deep - 0.05, deep + 0.35, stone);
          k.box(l - 0.13, r + 0.13, 1.15, 1.28, deep - 0.11, deep + 0.41, stone);
        }
        // An iron fence closes off the sunken yard beside the steps, with the windows of the garden floor behind it.
        const iron = [0.05, 0.05, 0.055], [f0, f1] = left ? [u + half + 0.3, from + wide - 0.1] : [from + 0.1, u - half - 0.3], fence = Math.min(deep, 1.9);
        if (f1 - f0 > 1) {
          k.box(f0, f1, 1, 1.05, fence - 0.04, fence, iron);
          const bars = Math.round((f1 - f0) / 0.3);
          for (let i = 0; i <= bars; i++) k.panel(f0 + ((f1 - f0) * i) / bars - 0.018, f0 + ((f1 - f0) * i) / bars + 0.018, 0, 1.16, fence, iron);
          for (let i = 0; i < bays; i++) if (i !== door) k.window(at(i), w, 0.35, 1.45, 0.08, frame, "upright");
        }
      }
      k.box(from, from + wide, ground - 0.12, ground + 0.1, 0.08, 0.2, stone);
    }
    const c = eaves - cornice;
    for (let i = 0, count = Math.max(3, Math.round(wide / 1.1)); i <= count; i++) { const u = from + 0.2 + ((wide - 0.4) * i) / count; k.box(u - 0.09, u + 0.09, c + 0.12, eaves - 0.24, 0.12, 0.52, crown); }
    // A line between two houses that share one outline.
    if (n) k.panel(from - 0.05, from + 0.05, 0, c, 0.1, dark);
  }
  const c = eaves - cornice;
  k.box(0, len, c, eaves - 0.24, 0.08, 0.14, shade(crown, 1.15));
  k.box(0, len, c - 0.14, c, 0.08, 0.24, crown);
  k.box(0, len, eaves - 0.24, eaves + 0.06, 0.08, 0.7, crown);
}
