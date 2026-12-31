import { type House, rgb, shade } from "./kit.ts";
import { lean, pick } from "./parts.ts";

const WOOD = ["#4a3527", "#5a3f2d", "#3a2b22", "#6a4432", "#7a3f2c"], TILE = rgb("#5a5e62");

/** A Kyoto town house: dark wooden lattice on the ground floor under a small tiled roof, and earth walls with slit windows above. */
export function machiya(house: House) {
  const { k, len, eaves, wall, front, gap, shop, roll, fine } = house;
  if (!front || len < 3 || eaves < 4) return;
  const units = len > 9.5 ? Math.round(len / 6.4) : 1, wide = len / units, low = Math.min(2.75, eaves - 1.6);
  for (let n = 0; n < units; n++) {
    const own = (salt: number) => roll(salt + n * 37), from = n * wide, to = from + wide, wood = rgb(pick(WOOD, own(72))), dark = shade(wood, 0.55), left = own(73) < 0.5, thin = fine ? 0.09 : 0.3, door = Math.min(1.7, wide * 0.32), d0 = left ? from + 0.15 : to - 0.15 - door, d1 = d0 + door, l0 = left ? d1 + 0.12 : from + 0.15, l1 = left ? to - 0.15 : d0 - 0.12;
    k.panel(from, to, 0, eaves, 0.05, wall);
    // Bars of wood, close together.
    const bars = (u0: number, u1: number, h0: number, h1: number, v: number, every = thin * 2) => { for (let u = u0; u < u1 - 0.02; u += every) k.panel(u, Math.min(u1, u + every / 2), h0, h1, v, wood); };
    k.panel(from, to, 0, low + 0.2, 0.06, dark); for (const u of [from, d0 - 0.12, d1, to - 0.14]) k.box(u, u + 0.14, 0, low, 0.06, 0.16, wood); k.box(from, to, low - 0.35, low - 0.18, 0.06, 0.17, wood);
    // The lattice stands out a little, on a low wall of boards or stone.
    k.glass(l0, l1, 0.55, low - 0.4, 0.08); k.box(l0, l1, 0, 0.5, 0.06, 0.3, own(74) < 0.5 ? rgb("#8d8a82") : shade(wood, 0.8)); k.box(l0, l1, 0.5, 0.6, 0.06, 0.32, wood); k.box(l0, l1, low - 0.55, low - 0.42, 0.06, 0.32, wood); bars(l0, l1, 0.6, low - 0.5, 0.28); if (fine) k.panel(l0, l1, 1.45, 1.52, 0.29, wood);
    // A sliding door, with a short curtain when a shop is inside.
    k.glass(d0, d1, 0.1, low - 0.4, 0.08); k.panel(d0, d1, 0.05, 0.55, 0.1, wood); bars(d0, d1, 0.5, low - 0.4, 0.11, fine ? 0.24 : 0.6); k.panel((d0 + d1) / 2 - 0.04, (d0 + d1) / 2 + 0.04, 0, low - 0.4, 0.13, wood);
    if (shop) { const cloth = rgb(pick(["#2c3f66", "#7a2f2c", "#e9e2d0", "#4d5a3f"], own(75))); for (let i = 0; i < 3; i++) k.panel(d0 + (door * i) / 3 + 0.03, d0 + (door * (i + 1)) / 3 - 0.03, low - 1.15, low - 0.4, 0.2, cloth); }
    // The bent bamboo fence that keeps rain and dogs off the wall.
    if (!shop && own(76) < 0.35 && gap > 0.8) { const bamboo = rgb("#b79a63"), bend: [number, number][] = [[0.8, 0.32], [0.62, 0.52], [0.32, 0.66], [0, 0.72]]; for (let i = 0; i < 3; i++) k.quad([l0, bend[i + 1][0], bend[i + 1][1]], [l1, bend[i + 1][0], bend[i + 1][1]], [l1, bend[i][0], bend[i][1]], [l0, bend[i][0], bend[i][1]], i % 2 ? shade(bamboo, 0.94) : bamboo, [0, 0.4, 0.9]); if (fine) for (let u = l0; u < l1; u += 0.24) for (let i = 0; i < 3; i++) k.quad([u, bend[i + 1][0], bend[i + 1][1] + 0.01], [u + 0.03, bend[i + 1][0], bend[i + 1][1] + 0.01], [u + 0.03, bend[i][0], bend[i][1] + 0.01], [u, bend[i][0], bend[i][1] + 0.01], shade(bamboo, 0.6), [0, 0.4, 0.9]); }
    // Above: slits in the plaster where the floor is low, and wooden bars with a rail where it is higher.
    const up = low + 0.45, room = eaves - 0.25 - up;
    if (room > 0.7) {
      const high = Math.min(room, 1.5), h0 = up + (room - high) * 0.4 + 0.12, h1 = h0 + high - 0.3;
      if (room < 1.7) for (const s of [0.27, 0.73]) { const u = from + wide * s, w = wide * 0.17; k.panel(u - w, u + w, h0, h1, 0.06, rgb("#3a3732")); for (let x = u - w; x < u + w; x += fine ? 0.17 : 0.4) k.panel(x, x + (fine ? 0.09 : 0.2), h0, h1, 0.09, wall); }
      else { k.glass(from + 0.35, to - 0.35, h0, h1, 0.07); for (const h of [h0 - 0.08, h1]) k.box(from + 0.25, to - 0.25, h, h + 0.09, 0.06, 0.16, wood); bars(from + 0.35, to - 0.35, h0, h1, 0.12, fine ? 0.2 : 0.6); if (own(77) < 0.4) { const reed = rgb("#b89c68"); k.panel(from + 0.5, to - 0.5, h0 - 0.1, h1 + 0.05, 0.22, reed); if (fine) for (let h = h0; h < h1; h += 0.12) k.panel(from + 0.5, to - 0.5, h, h + 0.03, 0.225, shade(reed, 0.75)); } }
    }
    for (const u of [from, to - 0.12]) k.box(u, u + 0.12, low + 0.3, eaves, 0.05, 0.12, wood);
  }
  lean(k, -0.15, len + 0.15, low + 0.45, 0.35, 1.05, TILE, rgb(WOOD[2]));
  if (fine) for (let u = 0; u < len; u += 0.28) k.quad([u, low + 0.12, 1.06], [u + 0.07, low + 0.12, 1.06], [u + 0.07, low + 0.47, 0], [u, low + 0.47, 0], shade(TILE, 0.75), [0, 0.95, 0.31]);
}
