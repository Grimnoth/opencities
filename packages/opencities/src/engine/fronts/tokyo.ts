import { type House, rgb, shade } from "./kit.ts";
import { pick } from "./parts.ts";

/** The narrow concrete buildings of postwar Tokyo: a shop below, the same floor again and again above it, balconies or long windows, and a stair that is open to the street. */
export function tokyoConcrete({ k, len, eaves, wall, front, gap, shop, roll, fine }: House) {
  if (!front || len < 2.8 || eaves < 6) return;
  const floors = Math.max(2, Math.round((eaves - 0.9) / 3.05)), storey = (eaves - 0.9) / floors, grey = rgb("#b3b0a9"), frame = rgb(pick(["#8c8f8f", "#5b5148", "#c9cac7"], roll(73))), dark = rgb("#3a3a3a"), left = roll(72) < 0.5, stair = len > 4.6 ? Math.min(1.9, len * 0.24) : 0, kind = Math.floor(roll(74) * 3), low = shade(wall, 0.9);
  const u0 = left ? stair : 0, u1 = left ? len : len - stair, wide = u1 - u0, count = Math.max(1, Math.round(wide / 2.7)), step = wide / count;
  k.panel(0, len, 0, eaves, 0.06, wall);
  // Small tiles: thin lines at each floor.
  if (fine) for (let h = storey; h < eaves; h += 0.6) k.panel(u0, u1, h, h + 0.02, 0.07, shade(wall, 0.86));
  for (let f = 1; f < floors; f++) {
    const h = storey * f, deep = Math.min(1.05, Math.max(0.45, gap));
    if (kind === 0) {
      // Homes: a balcony with a solid wall or bars, sliding doors behind it.
      for (let i = 0; i < count; i++) { const u = u0 + step * (i + 0.5); k.window(u, step * 0.72, h + 0.12, h + 2.1, 0.06, frame, "upright"); if (fine && (i + f) % 2) k.box(u - step * 0.34, u - step * 0.34 + 0.75, h + 0.05, h + 0.62, 0.2, 0.5, rgb("#dcdcd6")); }
      k.box(u0 + 0.05, u1 - 0.05, h - 0.14, h, 0.06, deep, grey);
      if (roll(75) < 0.55) k.box(u0 + 0.05, u1 - 0.05, h, h + 1.05, deep - 0.12, deep, low);
      else { k.box(u0 + 0.05, u1 - 0.05, h + 1, h + 1.07, deep - 0.06, deep, frame); for (let u = u0 + 0.1; u < u1; u += fine ? 0.18 : 0.6) k.panel(u, u + 0.03, h, h + 1, deep - 0.02, frame); }
      for (let i = 0; i <= count; i++) { const u = Math.min(u1 - 0.11, u0 + 0.05 + step * i); k.box(u, u + 0.06, h, h + storey - 0.14, 0.06, deep - 0.14, grey); }
    } else if (kind === 1) {
      // Offices: windows in a long strip.
      k.box(u0 + 0.12, u1 - 0.12, h + 0.82, h + 0.9, 0.06, 0.14, frame); k.box(u0 + 0.12, u1 - 0.12, h + 2.32, h + 2.4, 0.06, 0.14, frame);
      const panes = Math.max(2, Math.round(wide / 1.1)), w = (wide - 0.3) / panes;
      for (let i = 0; i < panes; i++) { k.glass(u0 + 0.15 + w * i, u0 + 0.15 + w * (i + 0.94), h + 0.9, h + 2.32, 0.09); }
    } else for (let i = 0; i < count; i++) { const u = u0 + step * (i + 0.5); k.window(u, step * 0.62, h + 0.85, h + 2.25, 0.06, frame, "upright"); k.box(u - step * 0.36, u + step * 0.36, h + 2.4, h + 2.5, 0.06, 0.4, grey); }
  }
  // The open stair, a dark slot with a landing and a slanted wall at each floor.
  if (stair) {
    const s0 = left ? 0.12 : len - stair + 0.12, s1 = left ? stair - 0.12 : len - 0.12;
    k.panel(s0, s1, 0.05, eaves - 0.5, 0.075, dark);
    for (let f = 1; f < floors; f++) { const h = storey * f; k.box(s0, s1, h - 0.12, h + 0.95, 0.075, 0.2, low); k.strip(s0, h - storey * 0.52, s1, h - 0.1, 0.32, 0.1, grey); }
    k.box(s0 - 0.12, s1 + 0.12, eaves - 0.5, eaves, 0.06, 0.16, wall);
  }
  // The ground floor: a shop, or a shutter that is down.
  k.box(u0 + 0.1, u1 - 0.1, storey - 0.45, storey - 0.2, 0.06, 0.3, grey);
  if (shop || roll(76) < 0.45) { k.panel(u0 + 0.1, u1 - 0.1, 0.02, storey - 0.5, 0.07, frame); const n = Math.max(2, Math.round(wide / 1.3)), w = (wide - 0.4) / n; for (let i = 0; i < n; i++) k.glass(u0 + 0.2 + w * i + 0.03, u0 + 0.2 + w * (i + 1) - 0.03, 0.12, storey - 0.6, 0.09); }
  else { k.panel(u0 + 0.2, u1 - 0.2, 0, storey - 0.55, 0.08, rgb("#a7aaa6")); for (let h = 0.2; h < storey - 0.6; h += fine ? 0.14 : 0.42) k.panel(u0 + 0.2, u1 - 0.2, h, h + 0.03, 0.09, rgb("#878a87")); }
  k.box(0, len, eaves - 0.12, eaves + 0.05, 0.02, 0.18, grey);
}
