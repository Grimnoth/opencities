import { type House, rgb, shade } from "./kit.ts";
import { pick, row, steps } from "./parts.ts";

const GRANITE = rgb("#b9b5ab"), WHITE = rgb("#f1eee6"), IRON = rgb("#22252a"), DOORS = ["#8f2430", "#1f4a7a", "#22593f", "#d2a92f", "#1d1e22", "#5b2a5e", "#2f7d86", "#a4452b"];
/** Stone fronts are brighter than brick, and have a banded ground floor. */
const STONE = 0.62;

/** A terraced house of 1714 to 1830: a flat front of brick or stone, sash windows that get shorter toward the top, and a painted door under a half-round fanlight. */
export function georgian(house: House) {
  const { k, eaves, front, gap, shop, fine } = house;
  if (!front || eaves < 5.5) return;
  row(house, "georgian", (from, wide, _wall, own) => {
    // A terrace was built as one, so its houses share the wall's color.
    const wall = house.wall, to = from + wide, stone = (wall[0] + wall[1] + wall[2]) / 3 > STONE, trim = stone ? shade(wall, 1.06) : GRANITE, left = own(72) < 0.5, base = shop ? 0.1 : 0.55, cap = 0.75;
    const floors = Math.max(2, Math.round((eaves - base - cap) / 3.3)), all = eaves - base - cap, share = [1.05, 1.18, 0.95, 0.72, 0.62].slice(0, floors), sum = share.reduce((a, b) => a + b, 0), bays = wide < 7 ? 2 : 3, step = (wide - 0.7) / bays, at = (i: number) => from + 0.35 + step * (i + 0.5), door = left ? 0 : bays - 1;
    k.panel(from, to, 0, eaves, 0.05, wall);
    let h = base;
    for (let f = 0; f < share.length; f++) {
      const storey = (all * share[f]) / sum, sill = h + (f ? (f === 1 ? 0.35 : 0.65) : 0.75), head = h + storey - (f ? 0.42 : 0.5), w = Math.min(1.12, step * 0.5);
      if (f || !shop) for (let i = 0; i < bays; i++) {
        if (!f && i === door) continue;
        const u = at(i);
        // The sides of each opening are painted white.
        k.panel(u - w / 2 - 0.14, u + w / 2 + 0.14, sill, head + 0.09, 0.06, WHITE); k.window(u, w, sill, head, 0.05, WHITE, "both");
        if (fine) { for (const s of [-1, 1]) k.panel(u + s * w / 4 - 0.015, u + s * w / 4 + 0.015, sill, head, 0.1, WHITE); for (const t of [0.25, 0.75]) k.panel(u - w / 2, u + w / 2, sill + (head - sill) * t - 0.015, sill + (head - sill) * t + 0.015, 0.1, WHITE); }
        k.box(u - w / 2 - 0.2, u + w / 2 + 0.2, sill - 0.14, sill, 0.05, 0.2, trim);
        if (stone) { k.box(u - w / 2 - 0.2, u + w / 2 + 0.2, head + 0.12, head + 0.26, 0.05, f === 1 ? 0.3 : 0.14, trim); }
        else k.panel(u - w / 2 - 0.16, u + w / 2 + 0.16, head + 0.09, head + 0.36, 0.07, shade(wall, 1.14));
        // A small iron balcony on the main floor of some houses.
        if (f === 1 && own(75) < 0.4) { k.box(u - w / 2 - 0.2, u + w / 2 + 0.2, sill - 0.06, sill, 0.05, 0.45, IRON); k.box(u - w / 2 - 0.2, u + w / 2 + 0.2, sill + 0.68, sill + 0.73, 0.41, 0.45, IRON); if (fine) for (let x = u - w / 2 - 0.18; x < u + w / 2 + 0.2; x += 0.16) k.panel(x, x + 0.025, sill, sill + 0.7, 0.45, IRON); }
      }
      h += storey;
      if (!f && stone) { if (fine && !shop) for (let y = base + 0.4; y < h - 0.2; y += 0.42) k.panel(from, to, y, y + 0.04, 0.055, shade(wall, 0.72)); k.box(from, to, h - 0.2, h, 0.05, 0.16, trim); }
    }
    if (shop) {
      const top = base + (all * share[0]) / sum - 0.35, wood = rgb(pick(DOORS, own(76))), mid = from + wide / 2;
      k.panel(from + 0.1, to - 0.1, 0.02, top, 0.1, wood); for (const s of [-1, 1]) k.glass(mid + s * wide * 0.27 - wide * 0.17, mid + s * wide * 0.27 + wide * 0.17, 0.65, top - 0.7, 0.12); k.glass(mid - 0.4, mid + 0.4, 0.3, 2.3, 0.12); k.box(from + 0.1, to - 0.1, top - 0.12, top + 0.05, 0.05, 0.3, wood);
    } else {
      const u = at(door), w = Math.min(1.1, step * 0.44), wood = rgb(pick(DOORS, own(76))), deep = Math.min(2.2, gap - 0.9), rise = deep > 0.9 ? base : 0.08, head = rise + 2.3;
      if (rise > 0.3) steps(k, u, w / 2 + 0.3, rise, Math.min(deep, 1.5), GRANITE, GRANITE, fine);
      // The door stands between two columns, with a fanlight as wide as both.
      k.panel(u - w / 2 - 0.42, u + w / 2 + 0.42, rise, head + 0.2, 0.07, WHITE); k.arch(u, w + 0.84, head + 0.2, 0.07, WHITE); k.arch(u, w + 0.5, head + 0.2, 0.085, rgb("#38424c"));
      for (let i = 1; i < 6 && fine; i++) { const a = (i * Math.PI) / 6, r = w / 2 + 0.25; k.strip(u, head + 0.2, u + Math.cos(a) * r, head + 0.2 + Math.sin(a) * r, 0.04, 0.1, WHITE); }
      k.panel(u - w / 2, u + w / 2, rise, head, 0.09, wood); if (fine) for (const s of [-1, 1]) for (const [y0, y1] of [[0.2, 0.75], [0.95, 1.5], [1.65, 2.1]]) k.panel(u + s * w * 0.23 - w * 0.17, u + s * w * 0.23 + w * 0.17, rise + y0, rise + y1, 0.1, shade(wood, 0.72));
      for (const s of [-1, 1]) k.box(u + s * (w / 2 + 0.2) - 0.09, u + s * (w / 2 + 0.2) + 0.09, rise, head, 0.07, 0.26, WHITE); k.box(u - w / 2 - 0.36, u + w / 2 + 0.36, head, head + 0.2, 0.07, 0.3, WHITE);
      k.panel(from, to, 0, base, 0.07, GRANITE);
      // Iron railings around the sunken yard before the basement.
      const [f0, f1] = left ? [u + w / 2 + 0.6, to] : [from, u - w / 2 - 0.6], out = Math.min(deep, 1.5);
      if (rise > 0.3 && f1 > f0 + 0.8) { k.box(f0, f1, 0, 0.14, out - 0.1, out + 0.1, GRANITE); k.box(f0, f1, 1.02, 1.07, out - 0.03, out, IRON); const thin = fine ? 0.16 : 0.5; for (let x = f0; x < f1; x += thin) k.panel(x, x + 0.03, 0.14, 1.2, out, IRON); }
    }
    k.box(from, to, eaves - 0.62, eaves - 0.45, 0.05, 0.3, trim); k.box(from, to, eaves - 0.1, eaves + 0.05, 0.05, 0.14, trim);
    k.panel(to - 0.025, to, 0, eaves, 0.06, shade(wall, 0.7));
  });
}
