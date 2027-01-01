import { type House, rgb, shade } from "./kit.ts";

/** A shophouse of the old port cities: a covered walkway, tall louvered windows between pilasters, and bright tiles. */
export function shophouse({ k, len, eaves, wall, roll, front, shop, walk }: House) {
  if (!front || eaves < 5) return;
  const trim = rgb(["#f4efe2", "#fbf7ee", "#f1e6cf"][Math.floor(roll(61) * 3)]), louver = rgb(["#2f6b5e", "#365f86", "#7a3b2e", "#4b7a52", "#8a5a34", "#2d5560"][Math.floor(roll(62) * 6)]), tile = rgb(["#5f9c93", "#c98a8f", "#5d7fae", "#b9a04a", "#7fae7a"][Math.floor(roll(63) * 5)]), units = Math.max(1, Math.round(len / 5.8)), wide = len / units, low = 3.5;
  k.panel(0, len, low, eaves, 0.08, wall);
  const floors = Math.max(1, Math.round((eaves - low - 0.6) / 3.3)), storey = (eaves - low - 0.6) / floors;
  for (let n = 0; n < units; n++) {
    const from = n * wide, bays = wide < 3.6 ? 2 : 3, room = wide - 0.7, step = room / bays;
    for (const u of [from, from + wide - 0.35]) k.box(u, u + 0.35, low, eaves - 0.45, 0.08, 0.26, trim);
    for (let f = 0; f < floors; f++) {
      const h = low + 0.35 + storey * f, top = h + storey - 0.75;
      for (let i = 0; i < bays; i++) {
        const u = from + 0.35 + step * (i + 0.5), w = step * 0.66;
        // Colored tiles below, two louvered leaves, and a fanlight above.
        k.panel(u - step * 0.42, u + step * 0.42, h, h + 0.42, 0.12, tile);
        k.panel(u - step * 0.22, u + step * 0.22, h + 0.08, h + 0.34, 0.135, trim);
        for (const s of [-1, 1]) {
          const x0 = s < 0 ? u - w / 2 : u + 0.03, x1 = x0 + w / 2 - 0.03;
          k.panel(x0, x1, h + 0.5, top - 0.5, 0.15, louver);
          for (let y = h + 0.66; y < top - 0.62; y += 0.2) k.panel(x0 + 0.07, x1 - 0.07, y, y + 0.07, 0.16, shade(louver, 0.6));
        }
        k.glass(u - w / 2, u + w / 2, top - 0.42, top, 0.13);
        k.box(u - w / 2 - 0.12, u + w / 2 + 0.12, top, top + 0.14, 0.08, 0.24, trim);
        for (const s of [-1, 1]) { const x = u + s * (w / 2 + 0.05); k.panel(x - 0.05, x + 0.05, h + 0.45, top, 0.17, trim); }
      }
      if (f) k.box(from, from + wide, h - 0.24, h - 0.08, 0.08, 0.28, trim);
    }
    if (walk) {
      // The pillars at the street, the beam over them, and the shop's own wall at the back of the walkway.
      const back = -walk + 0.07;
      for (const u of [from, from + wide - 0.42]) {
        k.box(u, u + 0.42, 0, low, -0.45, 0.08, wall);
        k.quad([u + 0.42, 0, -0.45], [u, 0, -0.45], [u, low, -0.45], [u + 0.42, low, -0.45], wall, [0, 0, -1]);
        k.box(u - 0.03, u + 0.45, 0, 0.75, -0.48, 0.12, tile);
        k.box(u - 0.05, u + 0.47, low - 0.35, low - 0.2, -0.45, 0.16, trim);
      }
      k.panel(from, from + wide, 0, low, back, shade(wall, 0.96));
      if (shop) k.glass(from + 0.6, from + wide - 0.6, 0.4, 2.7, back + 0.03);
      else {
        const u = from + wide / 2;
        k.panel(from + 0.45, from + wide - 0.45, 0, 0.8, back + 0.02, tile);
        k.box(u - 0.75, u + 0.75, 0, 2.6, back, back + 0.08, trim);
        for (const s of [-1, 1]) { k.panel(u + s * 0.32 - 0.29, u + s * 0.32 + 0.29, 0.1, 2.45, back + 0.11, louver); k.window(u + s * (wide * 0.32), Math.min(0.95, wide * 0.17), 1, 2.4, back, trim, "both"); }
      }
    } else if (!shop) {
      const u = from + wide / 2;
      k.panel(from, from + wide, 0, low, 0.08, wall);
      k.panel(from, from + wide, 0, 0.8, 0.1, tile);
      k.box(u - 0.75, u + 0.75, 0, 2.6, 0.08, 0.18, trim);
      for (const s of [-1, 1]) { k.panel(u + s * 0.32 - 0.29, u + s * 0.32 + 0.29, 0.1, 2.45, 0.2, louver); k.window(u + s * (wide * 0.32), Math.min(0.95, wide * 0.17), 1, 2.4, 0.08, trim, "both"); }
    }
  }
  if (walk) {
    k.quad([0, low, -walk], [len, low, -walk], [len, low, 0], [0, low, 0], shade(trim, 0.8), [0, -1, 0]);
    k.quad([0, 0.12, 0], [len, 0.12, 0], [len, 0.12, -walk], [0, 0.12, -walk], rgb("#a56a50"), [0, 1, 0]);
    k.panel(0, len, 0, 0.12, 0, rgb("#b8b0a2"));
  }
  k.box(0, len, low - 0.2, low + 0.15, 0.02, 0.22, trim);
  k.box(0, len, eaves - 0.45, eaves - 0.25, 0.08, 0.32, trim);
  k.box(0, len, eaves - 0.25, eaves, 0.08, 0.46, trim);
}
