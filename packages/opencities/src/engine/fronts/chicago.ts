import { type Color, type House, rgb, shade } from "./kit.ts";
import { pick, row, steps } from "./parts.ts";

const STONE = rgb("#cfc9bb"), DOOR = ["#4a2c1f", "#2f3b34", "#5c2a22", "#33302c"];

/** The two-flats and three-flats of 1890 to 1920, one home on each floor: a bay of windows on one side, steps to the door on the other, and a cornice. The front is gray limestone, or brick with stone sills. */
export function flats(house: House) {
  const { k, len, eaves, front, gap, shop, roll, fine } = house;
  if (!front || len < 4 || eaves < 4.6) return;
  const left = roll(72) < 0.5;
  row(house, "two-flat", (from, wide, wall, own) => {
    const to = from + wide, base = shop ? 0.1 : Math.min(1.4, eaves - 3.6), floors = Math.max(1, Math.round((eaves - 0.8 - base) / 3.35)), storey = (eaves - 0.8 - base) / floors, grey = own(73) < 0.45, face = grey ? shade(STONE, 0.86 + own(74) * 0.2) : wall, trim = grey ? shade(face, 1.08) : STONE, sash = rgb(own(75) < 0.5 ? "#2f3a35" : "#efeadf"), wood = rgb(pick(DOOR, own(76)));
    const middle = left ? from + wide * 0.31 : to - wide * 0.31, entry = left ? to - wide * 0.2 : from + wide * 0.2, half = wide * 0.25, out = 0.8, round = own(77) < 0.35, top = eaves - 0.75;
    k.panel(from, to, 0, eaves, 0.06, face);
    // Courses of rough stone.
    if (fine && grey) for (let h = base + 0.42; h < top; h += 0.42) k.panel(from, to, h, h + 0.03, 0.07, shade(face, 0.8));
    k.box(from, to, base - 0.12, base + 0.06, 0.06, 0.14, trim);
    if (!shop) k.box(from, to, 0, base - 0.12, 0.06, 0.1, shade(face, 0.85));
    // The bay runs up from the basement. Some are round, in five sides.
    const line: [number, number][] = round ? [[-1, 0.06], [-0.8, out * 0.62], [-0.32, out], [0.32, out], [0.8, out * 0.62], [1, 0.06]] : [[-1, 0.06], [-0.55, out], [0.55, out], [1, 0.06]];
    for (let i = 0; i + 1 < line.length; i++) {
      const { k: on, len: l } = k.face(middle + line[i][0] * half, line[i][1], middle + line[i + 1][0] * half, line[i + 1][1]);
      on.panel(0, l, shop ? storey : 0, top + 0.35, 0, face);
      if (fine && grey) for (let h = base + 0.42; h < top; h += 0.42) on.panel(0, l, h, h + 0.03, 0.01, shade(face, 0.8));
      for (let f = shop ? 1 : 0; f < floors; f++) {
        const h = base + storey * f, sill = h + 0.75, head = h + Math.min(storey - 0.6, 2.75);
        if (l > 0.55) { on.window(l / 2, Math.min(1.25, l * 0.66), sill, head, 0, sash); on.box(0, l, sill - 0.16, sill - 0.02, 0, 0.09, trim); on.box(0.04, l - 0.04, head + 0.1, head + 0.36, 0, 0.07, trim); }
      }
      on.box(-0.04, l + 0.04, top, top + 0.4, 0, 0.18, trim);
    }
    const lid: [number, number][] = line; for (let i = 1; i + 2 < lid.length; i++) { const p = ([u, v]: [number, number]) => [middle + u * half, top + 0.4, v] as const; k.quad(p(lid[0]), p(lid[i]), p(lid[i + 1]), p(lid[0]), shade(trim, 0.8), [0, 1, 0]); }
    k.quad([middle - half, top + 0.4, 0.06], [middle - half * 0.32, top + 0.4, out], [middle + half * 0.32, top + 0.4, out], [middle + half, top + 0.4, 0.06], shade(trim, 0.8), [0, 1, 0]);
    if (shop) {
      k.panel(from + 0.2, to - 0.2, 0.05, storey - 0.5, 0.08, wood); const door = from + wide / 2;
      for (const s of [-1, 1]) k.glass(door + s * wide * 0.27 - wide * 0.17, door + s * wide * 0.27 + wide * 0.17, 0.6, storey - 0.65, 0.1);
      k.glass(door - 0.42, door + 0.42, 0.3, 2.3, 0.1); k.box(from, to, storey - 0.42, storey - 0.1, 0.06, 0.25, trim);
    } else {
      const deep = Math.min(3, gap - 0.8), rise = deep > 0.9 ? Math.min(base, deep * 0.8) : 0.1, w = Math.min(1.15, wide * 0.17), head = rise + 2.35;
      if (rise > 0.3) steps(k, entry, w / 2 + 0.25, rise, deep, rgb("#b5afa3"), shade(trim, 0.92), fine);
      k.panel(entry - w / 2 - 0.12, entry + w / 2 + 0.12, rise, head + 0.45, 0.075, trim); k.panel(entry - w / 2, entry + w / 2, rise, head, 0.09, wood);
      k.glass(entry - w * 0.3, entry + w * 0.3, rise + 0.9, head - 0.15, 0.1); k.glass(entry - w / 2, entry + w / 2, head + 0.06, head + 0.38, 0.09);
      // An arch or a small porch frames the door.
      if (grey && own(78) < 0.5) { k.arch(entry, w + 0.9, head + 0.5, 0.08, trim); k.arch(entry, w, head + 0.44, 0.1, rgb("#39424a")); }
      else { for (const s of [-1, 1]) { const u = entry + s * (w / 2 + 0.26); k.box(u - 0.12, u + 0.12, rise, head + 0.5, 0.06, 0.55, trim); } k.box(entry - w / 2 - 0.5, entry + w / 2 + 0.5, head + 0.5, head + 0.82, 0.06, 0.85, trim); }
    }
    for (let f = 1; f < floors; f++) { const h = base + storey * f, w = Math.min(1.1, wide * 0.16); k.window(entry, w, h + 0.75, h + Math.min(storey - 0.6, 2.75), 0.06, sash); k.box(entry - w / 2 - 0.15, entry + w / 2 + 0.15, h + 0.6, h + 0.74, 0.06, 0.16, trim); k.box(entry - w / 2 - 0.15, entry + w / 2 + 0.15, h + Math.min(storey - 0.6, 2.75) + 0.1, h + Math.min(storey - 0.6, 2.75) + 0.34, 0.06, 0.14, trim); }
    // The cornice, of stone or pressed metal.
    const metal: Color = grey ? trim : rgb(pick(["#6f7f74", "#7c4a3a", "#cfc6b2", "#5d6a70"], own(79)));
    k.box(from, to, eaves - 0.6, eaves - 0.42, 0.06, 0.2, metal); k.box(from, to, eaves - 0.2, eaves + 0.08, 0.06, 0.5, metal);
    if (fine) for (let u = from + 0.2; u < to; u += 0.5) k.box(u - 0.06, u + 0.06, eaves - 0.42, eaves - 0.2, 0.06, 0.36, metal);
    k.panel(to - 0.03, to, 0, eaves, 0.075, shade(face, 0.7));
  });
}
