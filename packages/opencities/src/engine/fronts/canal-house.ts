import { type House, rgb, shade } from "./kit.ts";
import { pick, row, screen, steps } from "./parts.ts";

const STONE = rgb("#e4ddcb"), WHITE = rgb("#f3f0e8"), DOORS = ["#1f3d2f", "#1c1f22", "#4a1f1f", "#23344f", "#2f4a3a"];

/** A Dutch canal house: narrow, with tall white windows, a few steps to the door, and a stepped, neck or bell gable with a beam for hoisting. */
export function canalHouse(house: House) {
  const { k, eaves, front, gap, shop, gable, fine } = house;
  if (!front || eaves < 4.5) return;
  row(house, "canal-house", (from, wide, wall, own) => {
    const to = from + wide, u = from + wide / 2, half = wide / 2, base = shop || eaves < 7 ? 0.15 : 0.9, bays = wide < 4.4 ? 2 : wide < 8 ? 3 : 4, step = (wide - 0.5) / bays, at = (i: number) => from + 0.25 + step * (i + 0.5), left = own(72) < 0.5, door = left ? 0 : bays - 1, wood = rgb(pick(DOORS, own(73)));
    const top = eaves - 0.5, floors = Math.max(1, Math.round((top - base) / 3.1)), storey = (top - base) / floors;
    k.panel(from, to, 0, eaves, 0.05, wall);
    for (let f = shop ? 1 : 0; f < floors; f++) {
      const h = base + storey * f, sill = h + 0.6, head = h + storey - 0.35, w = Math.min(1.3, step * 0.72);
      for (let i = 0; i < bays; i++) if (f || i !== door) {
        k.panel(at(i) - w / 2 - 0.16, at(i) + w / 2 + 0.16, sill - 0.1, head + 0.14, 0.07, WHITE); k.window(at(i), w, sill, head, 0.07, WHITE, "both"); k.box(at(i) - w / 2 - 0.18, at(i) + w / 2 + 0.18, sill - 0.16, sill - 0.06, 0.05, 0.18, STONE);
        if (fine) k.panel(at(i) - w / 2, at(i) + w / 2, sill + (head - sill) * 0.75, sill + (head - sill) * 0.75 + 0.03, 0.12, WHITE);
      }
      if (f) k.panel(from, to, h - 0.02, h + 0.06, 0.055, shade(wall, 0.78));
    }
    if (shop) {
      k.panel(from + 0.12, to - 0.12, 0.02, storey - 0.2, 0.09, wood); for (const s of [-1, 1]) k.glass(u + s * wide * 0.27 - wide * 0.16, u + s * wide * 0.27 + wide * 0.16, 0.55, storey - 0.55, 0.11); k.glass(u - 0.42, u + 0.42, 0.3, 2.3, 0.11); k.box(from + 0.05, to - 0.05, storey - 0.4, storey - 0.12, 0.05, 0.28, WHITE);
    } else {
      const x = at(door), w = Math.min(1.05, step * 0.66), deep = Math.min(1.9, gap - 0.8), rise = deep > 0.8 ? base : 0.1, head = rise + 2.25;
      k.panel(from, to, 0, base, 0.07, shade(STONE, 0.72)); if (rise > 0.3) steps(k, x, w / 2 + 0.2, rise, deep, shade(STONE, 0.8), shade(STONE, 0.7), fine);
      k.panel(x - w / 2 - 0.15, x + w / 2 + 0.15, rise, Math.min(head + 0.75, base + storey - 0.15), 0.08, WHITE); k.panel(x - w / 2, x + w / 2, rise, head, 0.1, wood); k.glass(x - w / 2, x + w / 2, head + 0.08, Math.min(head + 0.6, base + storey - 0.28), 0.1);
    }
    // What the top looks like. One gable covers a whole roof, so it follows the ridge where the roof is known.
    const ridge = gable && house.len < wide * 1.2 ? Math.max(...gable.map((p) => p[1])) : 0, tall = Math.max(ridge - eaves + 0.5, Math.min(3.1, wide * 0.5)), kind = own(77), tip = eaves + tall, beam = tip - 0.75;
    if (kind < 0.3 && !ridge) {
      // A straight cornice on brackets.
      k.box(from - 0.05, to + 0.05, eaves - 0.12, eaves + 0.14, 0.05, 0.55, WHITE); k.box(from, to, eaves - 0.62, eaves - 0.5, 0.05, 0.16, WHITE); k.panel(from, to, eaves - 0.5, eaves - 0.12, 0.08, WHITE);
      const count = bays + 1; for (let i = 0; i < count; i++) { const x = from + 0.2 + ((wide - 0.4) * i) / (count - 1); k.box(x - 0.1, x + 0.1, eaves - 0.5, eaves - 0.12, 0.08, 0.42, WHITE); }
      return;
    }
    let profile: [number, number][];
    if (kind < 0.42) { const n = Math.max(3, Math.round(tall / 0.6)); profile = [[eaves, half]]; for (let i = 0; i < n; i++) { const w = half - ((half - 0.4) * i) / (n - 1); profile.push([eaves + (tall * i) / n, w], [eaves + (tall * (i + 1)) / n, w]); } }
    else if (kind < 0.7) { const neck = Math.max(0.85, half * 0.42); profile = [[eaves, half], [eaves + 0.12, half], [eaves + 0.14, neck + 0.75], [eaves + tall * 0.25, neck + 0.4], [eaves + tall * 0.42, neck + 0.05], [eaves + tall * 0.44, neck], [tip - 0.35, neck], [tip - 0.34, neck + 0.12], [tip - 0.22, neck + 0.12], [tip + 0.25, 0.05]]; }
    else if (kind < 0.93) profile = [[eaves, half], [eaves + 0.1, half], [eaves + tall * 0.12, half * 0.84], [eaves + tall * 0.3, half * 0.62], [eaves + tall * 0.52, half * 0.47], [eaves + tall * 0.78, half * 0.42], [eaves + tall * 0.9, half * 0.36], [tip, half * 0.2], [tip + 0.12, 0.06]];
    else profile = [[eaves, half], [tip - 0.7, 0.55], [tip, 0.55]];
    screen(k, u, profile, 0.05, wall, STONE);
    // The roof behind it.
    if (!ridge) { const back = -3.4, rise = tall * 0.8, l = Math.hypot(rise, half), tile = house.roof; for (const s of [-1, 1] as const) { const [v0, v1] = s < 0 ? [back, -0.3] : [-0.3, back]; k.quad([u + s * half, eaves, v0], [u + s * half, eaves, v1], [u, eaves + rise, v1], [u, eaves + rise, v0], tile, [(s * rise) / l, half / l, 0]); } k.triangle([to, eaves, back], [from, eaves, back], [u, eaves + rise, back], shade(wall, 0.75)); }
    // The attic door for goods, with the beam and its hook over it.
    if (tall > 1.7) { const w = Math.min(0.85, wide * 0.17); k.panel(u - w / 2 - 0.1, u + w / 2 + 0.1, eaves - 0.05, Math.min(eaves + 1.35, beam - 0.15), 0.07, WHITE); k.panel(u - w / 2, u + w / 2, eaves + 0.05, Math.min(eaves + 1.25, beam - 0.25), 0.085, wood); }
    if (tall > 4.6) k.window(u, Math.min(0.7, wide * 0.14), eaves + 2, eaves + 3, 0.06, WHITE, "both");
    k.box(u - 0.08, u + 0.08, beam, beam + 0.18, 0.05, 1, WHITE); if (fine) k.box(u - 0.02, u + 0.02, beam - 0.22, beam, 0.84, 0.88, rgb("#2a2c2e"));
    k.panel(to - 0.025, to, 0, eaves, 0.06, shade(wall, 0.65));
  });
}
