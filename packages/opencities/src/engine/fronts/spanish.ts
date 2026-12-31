import { type House, rgb, shade } from "./kit.ts";
import { lean, pick } from "./parts.ts";

const WOOD = ["#5a3a26", "#6b4429", "#3f2d22", "#2f4a4a"], IRON = rgb("#24221f"), TILES = ["#2f6f8f", "#c8952f", "#2f7a5a", "#b5543a"];

/** A tiled edge under the gutter, and rows of round tiles along it. */
const edge = ({ k, len, eaves, roof, fine }: House) => { lean(k, -0.2, len + 0.2, eaves + 0.06, 0.12, 0.42, roof, shade(roof, 0.7)); if (fine) for (let u = -0.15; u < len + 0.1; u += 0.3) k.box(u, u + 0.16, eaves - 0.1, eaves + 0.02, 0.3, 0.46, shade(roof, 1.12)); };

/** The Spanish Revival house of the 1920s: rough plaster, a low tiled roof, an arched window and door, and wrought iron. */
export function spanishRevival(house: House) {
  const { k, len, eaves, wall, front, gap, gable, roll, fine } = house;
  if (!front || len < 4.5 || eaves < 2.6) return;
  const left = roll(72) < 0.5, wood = rgb(pick(WOOD, roll(73))), tile = rgb(pick(TILES, roll(74))), pale = shade(wall, 1.06), entry = left ? len * 0.78 : len * 0.22, big = left ? len * 0.3 : len * 0.7, two = eaves > 5.2, low = two ? eaves / 2 : eaves, top = Math.min(2.5, low - 0.35);
  k.panel(0, len, 0, eaves, 0.05, wall);
  // The large arched window of the living room.
  const w = Math.min(2.2, len * 0.24), spring = Math.min(1.75, top - w / 2 + 0.1);
  k.arch(big, w + 0.36, spring, 0.06, pale); k.panel(big - w / 2 - 0.18, big + w / 2 + 0.18, 0.5, spring, 0.06, pale); k.arch(big, w, spring, 0.08, rgb("#39434c")); k.glass(big - w / 2, big + w / 2, 0.62, spring, 0.07);
  for (const t of [-1, 0, 1]) k.panel(big + (t * w) / 4 - 0.03, big + (t * w) / 4 + 0.03, 0.62, spring + (t ? w * 0.4 : w / 2), 0.1, wood); k.box(big - w / 2, big + w / 2, spring - 0.04, spring + 0.04, 0.07, 0.11, wood); k.box(big - w / 2 - 0.25, big + w / 2 + 0.25, 0.42, 0.56, 0.05, 0.2, rgb("#a8573d"));
  // The front door stands deep in its own arch, with a band of colored tiles around it.
  const d = 1.15, step = gap > 1.4 ? 0.18 : 0.04, rise = Math.min(1.85, top - 0.35);
  k.panel(entry - d / 2 - 0.3, entry + d / 2 + 0.3, step, rise, 0.07, tile); k.arch(entry, d + 0.6, rise, 0.07, tile); k.panel(entry - d / 2 - 0.12, entry + d / 2 + 0.12, step, rise, 0.085, pale); k.arch(entry, d + 0.24, rise, 0.085, pale); k.panel(entry - d / 2, entry + d / 2, step, rise, 0.1, wood); k.arch(entry, d, rise, 0.1, wood);
  if (fine) { for (let u = entry - d / 2 + 0.19; u < entry + d / 2; u += 0.19) k.panel(u, u + 0.02, step, rise + 0.2, 0.11, shade(wood, 0.6)); for (const s of [-1, 1]) { k.box(entry + s * 0.95 - 0.09, entry + s * 0.95 + 0.09, 1.7, 2.02, 0.12, 0.3, IRON); k.box(entry + s * 0.95 - 0.05, entry + s * 0.95 + 0.05, 1.74, 1.96, 0.28, 0.32, rgb("#f3d58a")); } }
  if (step > 0.1) k.box(entry - 1, entry + 1, 0, step, 0.05, 1.1, rgb("#a8573d"));
  // Small casements with an iron grille.
  const taken = [[big - w / 2 - 0.5, big + w / 2 + 0.5], [entry - 1.3, entry + 1.3]], count = Math.round(len / 2.6);
  for (let i = 0; i < count; i++) {
    const u = (len * (i + 0.5)) / count;
    if (taken.some(([a, b]) => u + 0.45 > a && u - 0.45 < b)) continue;
    k.window(u, 0.7, 1, top - 0.3, 0.05, wood, "upright"); k.box(u - 0.5, u + 0.5, 0.88, 0.98, 0.05, 0.16, pale);
    if ((i + (left ? 0 : 1)) % 2) continue;
    for (let n = 0; n < 5; n++) k.panel(u - 0.37 + n * 0.185 - 0.012, u - 0.37 + n * 0.185 + 0.012, 0.95, top - 0.2, 0.24, IRON);
    for (const h of [0.95, top - 0.22]) k.box(u - 0.4, u + 0.4, h, h + 0.03, 0.05, 0.25, IRON);
  }
  if (two) {
    const h = low + 0.35, head = Math.min(h + 2.1, eaves - 0.35);
    k.window(big, 1.1, h, head, 0.05, wood, "both"); for (const s of [-1, 1]) k.box(big + s * 0.84 - 0.24, big + s * 0.84 + 0.24, h, head, 0.05, 0.1, wood);
    k.box(big - 1.2, big + 1.2, h - 0.2, h - 0.06, 0.05, 0.85, wood); k.box(big - 1.2, big + 1.2, h + 0.85, h + 0.9, 0.8, 0.85, IRON); for (let u = big - 1.19; u < big + 1.2; u += fine ? 0.14 : 0.5) k.panel(u, u + 0.025, h - 0.06, h + 0.86, 0.84, IRON);
    k.window(entry, 0.85, h + 0.65, head, 0.05, wood, "upright"); k.box(entry - 0.55, entry + 0.55, h + 0.52, h + 0.63, 0.05, 0.18, pale);
  }
  if (!gable) edge(house);
  else if (fine) { const tip = Math.max(...gable.map((p) => p[1])), at = gable.find((p) => p[1] === tip)![0]; if (tip - eaves > 0.7) for (const [x, y] of [[-0.24, 0], [0, 0], [0.24, 0], [-0.12, 0.22], [0.12, 0.22]]) k.arch(at + x, 0.2, eaves + 0.15 + y, 0.09, rgb("#5a3a2c")); }
}

/** An old white house of the Albaicín: thick lime-washed walls, small windows behind iron bars, pots of flowers and a tiled edge. */
export function whitewashed(house: House) {
  const { k, len, eaves, wall, front, roll, gable, shop, fine } = house;
  if (!front || len < 2.8 || eaves < 2.6) return;
  const wood = rgb(pick(WOOD, roll(73))), bays = Math.max(1, Math.round(len / 2.8)), step = len / bays, door = Math.floor(roll(74) * bays), floors = Math.max(1, Math.round((eaves - 0.3) / 3)), storey = (eaves - 0.2) / floors, foot = roll(75) < 0.35 ? rgb(pick(["#b9b0a0", "#c9a987", "#8fa3b0"], roll(76))) : shade(wall, 0.93);
  k.panel(0, len, 0, eaves, 0.05, wall); k.panel(0, len, 0, 0.7, 0.06, foot);
  for (let f = 0; f < floors; f++) for (let i = 0; i < bays; i++) {
    const u = step * (i + 0.5), h = storey * f, dice = roll(80 + f * 11 + i);
    if (!f && i === door) { const w = shop ? Math.min(1.9, step * 0.7) : 1.05; k.panel(u - w / 2 - 0.12, u + w / 2 + 0.12, 0, 2.27, 0.07, rgb("#9c8a72")); k.panel(u - w / 2, u + w / 2, 0, 2.15, 0.09, wood); if (shop) k.glass(u - w * 0.38, u + w * 0.38, 0.4, 1.95, 0.1); else if (fine) for (const s of [-1, 1]) for (const y of [0.3, 1.2]) k.panel(u + s * w * 0.23 - w * 0.16, u + s * w * 0.23 + w * 0.16, y, y + 0.7, 0.1, shade(wood, 0.7)); continue; }
    if (dice < 0.18) continue;
    const small = !f || dice < 0.5, w = small ? 0.65 : 0.9, sill = h + (small ? 1.15 : 0.25), head = Math.min(h + (small ? 2.05 : 2.3), eaves - 0.3);
    if (head < sill + 0.4) continue;
    k.window(u, w, sill, head, 0.05, wood, "upright");
    // Bars in front of the lower windows, and a shallow balcony at the tall ones.
    const out = small ? 0.22 : 0.5, high = small ? head + 0.08 : sill + 0.95, half = w / 2 + (small ? 0.08 : 0.22), foot0 = small ? sill - 0.1 : sill - 0.08;
    k.box(u - half, u + half, foot0, foot0 + 0.06, 0.05, out, small ? IRON : rgb("#8f8a80")); k.box(u - half, u + half, high, high + 0.03, out - 0.03, out, IRON);
    for (let x = u - half; x <= u + half + 0.01; x += fine ? 0.14 : 0.4) k.panel(x - 0.01, x + 0.012, foot0, high, out, IRON);
    if (fine && dice > 0.72) for (let j = 0; j < 3; j++) { const x = u - half + 0.14 + j * (half * 0.75); k.box(x - 0.08, x + 0.08, foot0 + 0.06, foot0 + 0.24, out, out + 0.16, rgb("#b1603f")); k.box(x - 0.12, x + 0.12, foot0 + 0.24, foot0 + 0.42, out - 0.03, out + 0.2, rgb(j % 2 ? "#4f7a3c" : "#b8323f")); }
  }
  if (!gable) edge(house);
}
