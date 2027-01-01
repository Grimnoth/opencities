import { type Color, type House, rgb, shade } from "./kit.ts";
import { crest, garage, pick, row, steps } from "./parts.ts";

const WHITE = rgb("#f5f2ea"), DOOR = ["#b5492f", "#2f6a74", "#d29a32", "#4d6b3e", "#7a3540", "#ece7db"];

/** The front door, its steps and a window above it. */
function entrance({ k, eaves, gap, fine }: House, entry: number, wide: number, wall: Color, door: Color, base: number) {
  // Steps to the front door.
  const deep = Math.min(3.8, gap - 1.4), rise = deep > 1.4 ? Math.min(base, deep * 0.72) : 0.1, d = Math.min(1.05, wide * 0.13);
  if (rise > 0.3) steps(k, entry, d / 2 + 0.2, rise, deep, rgb("#bdb7ab"), shade(wall, 0.94), fine);
  k.panel(entry - d / 2 - 0.1, entry + d / 2 + 0.1, rise, rise + 2.2, 0.07, WHITE);
  k.panel(entry - d / 2, entry + d / 2, rise, rise + 2.1, 0.09, door);
  for (let i = 0; i < 3; i++) k.glass(entry - d * 0.3, entry + d * 0.3, rise + 0.95 + i * 0.36, rise + 1.2 + i * 0.36, 0.1);
  k.box(entry - d / 2 - 0.5, entry + d / 2 + 0.5, rise + 2.4, rise + 2.52, 0.06, 1, WHITE);
  if (eaves - rise > 3.7) k.window(entry, d, rise + 2.75, Math.min(eaves - 0.25, rise + 3.8), 0.06, WHITE, "upright");
  else if (rise < 1 && eaves > 4.6) k.window(entry, d * 1.2, base + 0.8, Math.min(eaves - 0.35, base + 2.25), 0.06, WHITE, "upright");
}

/** The boxy houses of the 1950s, south of San Francisco: a garage below, a picture window above, and a slanted roof line that changes from door to door. */
export function littleBox(house: House) {
  const { k, len, eaves, front, gap, shop, beside, roll, fine } = house;
  if (shop || eaves < 4) return;
  // Where the garage stands forward, the door is on the wall beside it. A wide front has its own.
  if (beside && beside <= 7 && len > 1.8 && len < 7) { k.panel(0, len, 0, eaves, 0.06, house.wall); entrance(house, len / 2, 8, house.wall, rgb(pick(DOOR, roll(75))), Math.min(2.6, eaves - 2.4)); k.box(0, len, eaves - 0.2, eaves, 0.06, 0.7, WHITE); }
  if (!front || len < 3.4) return;
  const left = roll(72) < 0.5;
  row(house, "little-box", (from, wide, wall, own) => {
    const to = from + wide, base = Math.min(2.6, eaves - 2.4), white = WHITE, wood = rgb(pick(["#8a5a3a", "#6d4630", "#a06e48", "#565b58"], own(74))), door = rgb(pick(DOOR, own(75))), roof = rgb("#7d7973");
    const side = left ? 1 : -1, drive = wide > 7 ? (left ? from + wide * 0.32 : to - wide * 0.32) : from + wide / 2, entry = left ? to - wide * 0.2 : from + wide * 0.2, kind = Math.floor(own(76) * 5), boards = own(77) < 0.55;
    k.panel(from, to, 0, eaves, 0.06, wall);
    garage(k, drive, Math.min(wide > 7 ? 3.2 : 4.4, wide * (wide > 7 ? 0.36 : 0.68)), 2.1, 0.06, own(78) < 0.6 ? white : shade(wall, 0.85), shade(wall, 0.88));
    // The upper floor stands out over the garage, half of it in boards.
    const reach = wide * (wide > 7 ? 0.27 : 0.44), u0 = drive - reach, u1 = drive + reach, face = boards ? wood : shade(wall, 1.08), out = 0.55;
    k.box(u0, u1, base, eaves, 0.06, out, face);
    if (fine && boards) for (let u = u0 + 0.25; u < u1; u += 0.25) k.panel(u, u + 0.03, base, eaves, out + 0.01, shade(face, 0.72));
    const sill = base + 0.65, head = Math.min(eaves - 0.35, sill + 1.6), w = (u1 - u0) * 0.74;
    k.box(drive - w / 2 - 0.16, drive + w / 2 + 0.16, sill - 0.14, sill - 0.04, out, out + 0.16, white);
    k.window(drive, w * 0.52, sill, head, out, white, "upright");
    for (const s of [-1, 1]) k.window(drive + s * w * 0.39, w * 0.2, sill, head, out, white);
    if (wide > 7) entrance(house, entry, wide, wall, door, base);
    // The roof line.
    const l = from + 0.05, r = to - 0.05, tall = wide * 0.13, mid = drive + side * wide * 0.06;
    if (kind === 0) crest(k, [[l, eaves], [(l + r) / 2, eaves + tall], [r, eaves]], eaves, 0.95, wall, roof, white);
    else if (kind === 1) crest(k, [[l, eaves + tall * 0.9], [mid, eaves + 0.05], [r, eaves + tall * 0.9]], eaves, 0.95, wall, roof, white);
    else if (kind === 2) crest(k, left ? [[l, eaves + tall * 1.1], [r, eaves]] : [[l, eaves], [r, eaves + tall * 1.1]], eaves, 0.95, wall, roof, white);
    else if (kind === 3) crest(k, [[u0 - 0.35, eaves], [drive, eaves + tall * 0.8], [u1 + 0.35, eaves]], eaves, 1.1, face, roof, white);
    else crest(k, [[l, eaves], [r, eaves]], eaves, 1.05, wall, roof, white);
    k.panel(to - 0.03, to, 0, eaves, 0.075, shade(wall, 0.7));
  });
}
