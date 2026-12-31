import { type Color, type House, type Kit, rgb, shade } from "./kit.ts";
import { decorate, gablet, garage, pick, row, steps } from "./parts.ts";

const TRIM = ["#f6f1e4", "#fbf8f0", "#efe4c8", "#e8e4da"], ACCENT = ["#7d3b32", "#2f4f5c", "#5b6b3f", "#8a6a2f", "#4b3f57", "#33453d", "#a4693a"], DOOR = ["#4a2a1c", "#6b2f25", "#2b3a40", "#33251d"];

/** The wooden row houses of 1870 to 1910: a bay window on one side, steps to a porch on the other, and a rich top. */
function victorian(house: House, kind: "italianate" | "stick" | "queen-anne") {
  const { k, len, eaves, front, gap, shop, gable, roll, fine } = house;
  if (!front || eaves < 4.5 || len < 3.4) return;
  // Neighbors were often built by one hand, so the bays of a row stand on the same side.
  const left = roll(72) < 0.5;
  row(house, kind, (from, wide, wall, own) => {
    const trim = rgb(pick(TRIM, own(73))), accent = rgb(pick(ACCENT, own(74))), wood = rgb(pick(DOOR, own(75))), to = from + wide, crown = kind === "queen-anne" ? 0.35 : 0.85;
    const base = shop ? 3.7 : eaves > 8.4 ? 2.6 : eaves > 6.4 ? 1.5 : 0.7, floors = Math.max(1, Math.round((eaves - crown - base) / 3.4)), storey = (eaves - crown - base) / floors;
    k.panel(from, to, 0, eaves, 0.06, wall);
    // Rustic siding: a thin shadow under each board.
    if (fine) for (let h = base + 0.3; h < eaves - crown; h += 0.32) k.panel(from, to, h, h + 0.035, 0.07, shade(wall, 0.84));
    const half = wide * 0.235, middle = left ? from + wide * 0.29 : to - wide * 0.29, entry = left ? to - wide * 0.21 : from + wide * 0.21, out = 0.85, slant = kind === "stick" ? 0 : 0.5, u0 = middle - half, u1 = middle + half, top = eaves - crown;
    const pane = (on: Kit, u: number, w: number, f: number, v: number) => {
      const h = base + storey * f, sill = h + 0.75, head = h + Math.min(storey - 0.55, 2.85);
      on.window(u, w, sill, head, v, trim);
      if (kind === "italianate") { on.box(u - w / 2 - 0.12, u + w / 2 + 0.12, head + 0.08, head + 0.24, v, v + 0.16, trim); on.panel(u - w / 2 - 0.1, u + w / 2 + 0.1, sill - 0.12, sill, v + 0.08, trim); }
      else if (kind === "stick") {
        // Flat strips run past the windows from floor to floor, with a panel between them.
        for (const s of [-1, 1]) on.panel(u + s * (w / 2 + 0.13) - 0.07, u + s * (w / 2 + 0.13) + 0.07, h, h + storey, v + 0.07, trim);
        on.panel(u - w / 2, u + w / 2, h + 0.16, sill - 0.14, v + 0.05, accent);
        on.box(u - w / 2 - 0.2, u + w / 2 + 0.2, head + 0.1, head + 0.2, v, v + 0.14, trim);
      } else { on.box(u - w / 2 - 0.16, u + w / 2 + 0.16, head + 0.08, head + 0.2, v, v + 0.12, trim); if (f) on.panel(u - w / 2 - 0.05, u + w / 2 + 0.05, h + 0.2, sill - 0.12, v + 0.04, shade(wall, 0.88)); }
    };
    // The bay, over the garage or the basement.
    const low = shop ? base : Math.min(base, 2.6), corners = [[u0, 0.06], [u0 + slant, out], [u1 - slant, out], [u1, 0.06]];
    for (let i = 0; i < 3; i++) {
      const { k: on, len: l } = k.face(corners[i][0], corners[i][1], corners[i + 1][0], corners[i + 1][1]);
      on.panel(0, l, low, top, 0, wall);
      for (let f = 0; f < floors; f++) {
        if (i === 1 && l > 1.9) { pane(on, l * 0.28, l * 0.3, f, 0); pane(on, l * 0.72, l * 0.3, f, 0); } else if (l > 0.6) pane(on, l / 2, Math.min(0.95, l * 0.62), f, 0);
        if (fine || !f) on.box(0, l, base + storey * f - 0.08, base + storey * f + 0.1, 0, 0.1, trim);
      }
      // The cornice goes around the bay.
      if (kind !== "queen-anne" || !gable) { on.box(-0.05, l + 0.05, top, top + crown * 0.45, 0, 0.08, trim); on.box(-0.12, l + 0.12, top + crown * 0.45, eaves + 0.05, 0, 0.42, trim); }
      else on.box(-0.05, l + 0.05, top, eaves, 0, 0.14, trim);
    }
    const lid = (h: number, color: Color, way: 1 | -1) => k.quad([u0, h, 0], [u0 + slant, h, out], [u1 - slant, h, out], [u1, h, 0], color, [0, way, 0]);
    lid(eaves + 0.05, shade(trim, 0.85), 1);
    if (low > 0.5) lid(low, shade(wall, 0.7), -1);
    if (!shop) {
      // Many basements became garages.
      if (base > 2.4 && own(76) < 0.7) garage(k, middle, Math.min(2.5, half * 1.75), 2.1, 0.06, own(77) < 0.5 ? trim : shade(wall, 0.8), trim);
      else if (base > 1.2) k.window(middle, 0.9, base * 0.35, base * 0.8, 0.06, trim, "upright");
      const deep = Math.min(3.4, gap - 1.4), rise = deep > 1.1 ? Math.min(base, deep * 0.78) : 0.15, w = Math.min(1.15, wide * 0.17), head = rise + 2.35;
      if (rise > 0.3) steps(k, entry, w / 2 + 0.25, rise, deep, rgb("#b9b2a6"), shade(wall, 0.92), fine);
      k.panel(entry - w / 2 - 0.12, entry + w / 2 + 0.12, rise, head + 0.5, 0.075, shade(wood, 0.5));
      k.panel(entry - w / 2, entry + w / 2, rise, head, 0.1, wood);
      k.glass(entry - w * 0.3, entry + w * 0.3, rise + 1.1, head - 0.2, 0.12);
      k.glass(entry - w / 2, entry + w / 2, head + 0.08, head + 0.45, 0.1);
      // The porch: two posts and a small roof.
      for (const s of [-1, 1]) { const x = entry + s * (w / 2 + 0.24); k.box(x - 0.1, x + 0.1, rise, head + 0.55, 0.06, kind === "queen-anne" && deep > 1.1 ? 0.8 : 0.34, trim); }
      k.box(entry - w / 2 - 0.45, entry + w / 2 + 0.45, head + 0.55, head + 0.85, 0.06, 0.95, trim);
      if (kind === "queen-anne") k.arch(entry, w * 0.9, head + 0.86, 0.5, accent);
      for (let f = 0; f < floors; f++) if (base + storey * f + 0.7 > head + 0.8) pane(k, entry, Math.min(0.95, wide * 0.14), f, 0.06);
    } else {
      // A shop: large panes over a low wall, and a door in the middle.
      const room = wide - 0.5, door = from + wide / 2;
      k.panel(from + 0.25, to - 0.25, 0.1, 3.1, 0.08, wood);
      for (const s of [-1, 1]) { const u = door + s * (room / 4 + 0.3); k.glass(u - room / 4 + 0.35, u + room / 4 - 0.35, 0.65, 2.85, 0.1); }
      k.glass(door - 0.42, door + 0.42, 0.35, 2.4, 0.1);
      k.box(from, to, 3.15, 3.55, 0.06, 0.22, trim);
      for (let f = 0; f < floors; f++) pane(k, entry, Math.min(0.95, wide * 0.14), f, 0.06);
    }
    if (kind === "queen-anne") return;
    // The false front: panels, brackets and a deep cornice.
    k.box(from, to, top, top + 0.12, 0.06, 0.18, trim);
    k.panel(from, to, top + 0.12, eaves - 0.3, 0.08, shade(wall, 0.92));
    k.box(from, to, eaves - 0.36, eaves + 0.05, 0.06, 0.5, trim);
    if (fine) for (let i = 0, count = Math.round(wide / 0.95); i <= count; i++) { const u = from + 0.12 + ((wide - 0.24) * i) / count; if (u < u0 || u > u1) k.box(u - 0.07, u + 0.07, kind === "stick" ? top - 0.35 : top + 0.1, eaves - 0.36, 0.06, 0.4, kind === "stick" ? trim : accent); }
    // A small gable stands over the bay of many Stick houses.
    if (kind === "stick" && own(78) < 0.6) gablet(k, u0 - 0.15, u1 + 0.15, eaves + 0.05, 1.15, out + 0.35, wall, trim, accent);
  });
  if (kind !== "queen-anne") return;
  if (gable) {
    const top = Math.max(...gable.map((p) => p[1]));
    if (top - eaves > 0.8) decorate(k, gable, eaves, top, house.wall, rgb(pick(TRIM, roll(73))), rgb(pick(ACCENT, roll(74))));
  } else row(house, kind, (from, wide, wall, own) => gablet(k, from + 0.1, from + wide - 0.1, eaves, 2.7, 0.3, wall, rgb(pick(TRIM, own(73))), rgb(pick(ACCENT, own(74)))));
}

/** The stucco rows of 1925 to 1955: a garage below, one floor above it, an entry tunnel or steps at the side, and a front with a little ornament. */
function sunsetRow(house: House) {
  const { k, len, eaves, front, gap, shop, roll, fine } = house;
  if (!front || shop || eaves < 4.6 || len < 4) return;
  const left = roll(72) < 0.5;
  row(house, "sunset-row", (from, wide, wall, own) => {
    const to = from + wide, floors = Math.max(1, Math.floor((eaves - 2.65) / 3.3 + 0.2)), base = Math.max(2.65, eaves - 3.4 * floors), trim = shade(wall, own(73) < 0.5 ? 1.12 : 0.86), dark = rgb("#2b2724"), tile = rgb(pick(["#a2543a", "#b06448", "#8f4b36"], own(74))), wood = rgb(pick(DOOR, own(75))), sash = rgb("#f4f1ea");
    const drive = left ? from + wide * 0.34 : to - wide * 0.34, entry = left ? to - wide * 0.17 : from + wide * 0.17, kind = Math.floor(own(76) * 4), storey = (eaves - base) / floors;
    k.panel(from, to, 0, eaves, 0.06, wall);
    garage(k, drive, Math.min(2.6, wide * 0.36), 2.15, 0.06, own(77) < 0.5 ? sash : shade(wood, 1.6), trim);
    const deep = Math.min(3.6, gap - 1.6), w = Math.min(1.15, wide * 0.16);
    if (own(78) < 0.55 || deep < 1.6) {
      // The tunnel: an arched opening in the shade that leads to stairs inside.
      k.panel(entry - w / 2, entry + w / 2, 0, 1.75, 0.08, dark); k.arch(entry, w, 1.75, 0.08, dark);
      k.panel(entry - w * 0.36, entry + w * 0.36, 0, 1.6, 0.09, shade(wood, 0.6));
      for (const s of [-1, 1]) k.box(entry + s * (w / 2 + 0.09) - 0.07, entry + s * (w / 2 + 0.09) + 0.07, 0, 1.75, 0.06, 0.16, trim);
      k.window(entry, w * 0.8, base + 0.95, base + 2.1, 0.06, sash);
    } else {
      const rise = Math.min(base, deep * 0.75);
      steps(k, entry, w / 2 + 0.1, rise, deep, rgb("#c0b8aa"), wall, fine);
      k.panel(entry - w / 2, entry + w / 2, rise, rise + 1.95, 0.08, dark); k.arch(entry, w, rise + 1.95, 0.08, dark);
      k.panel(entry - w * 0.4, entry + w * 0.4, rise, rise + 1.9, 0.09, wood);
    }
    // The wide window of the living room stands a little out of the wall.
    for (let f = 0; f < floors; f++) {
      const h = base + storey * f, w = Math.min(3.1, wide * 0.42), sill = h + 0.7, head = h + Math.min(2.25, storey - 0.6);
      k.box(drive - w / 2 - 0.25, drive + w / 2 + 0.25, h + 0.1, head + 0.45, 0.06, 0.3, wall);
      if (kind === 0) for (const s of [-1, 0, 1]) { k.window(drive + s * w * 0.34, w * 0.26, sill, head - 0.35, 0.3, sash, "upright"); k.arch(drive + s * w * 0.34, w * 0.26, head - 0.35, 0.33, trim); }
      else { k.window(drive, w * 0.46, sill, head, 0.3, sash, "upright"); for (const s of [-1, 1]) k.window(drive + s * w * 0.39, w * 0.22, sill, head, 0.3, sash); }
      k.box(drive - w / 2 - 0.3, drive + w / 2 + 0.3, sill - 0.2, sill - 0.08, 0.3, 0.42, trim);
    }
    if (kind < 2) {
      // A strip of clay tiles leans out along the top.
      k.quad([from, eaves - 0.45, 0.62], [to, eaves - 0.45, 0.62], [to, eaves + 0.12, 0], [from, eaves + 0.12, 0], tile, [0, 0.74, 0.67]);
      k.quad([from, eaves - 0.45, 0], [to, eaves - 0.45, 0], [to, eaves - 0.45, 0.62], [from, eaves - 0.45, 0.62], shade(tile, 0.6), [0, -1, 0]);
      if (fine) for (let u = from + 0.2; u < to; u += 0.32) k.strip(u, eaves - 0.45, u, eaves - 0.44, 0.1, 0.63, shade(tile, 0.7));
    } else if (kind === 2) gablet(k, drive - wide * 0.27, drive + wide * 0.27, eaves, 1.35, 0.3, wall, trim, trim);
    else { k.box(from, to, eaves - 0.16, eaves + 0.06, 0.06, 0.2, trim); k.box(drive - wide * 0.24, drive + wide * 0.24, eaves, eaves + 0.42, 0, 0.16, wall); k.box(drive - wide * 0.26, drive + wide * 0.26, eaves + 0.42, eaves + 0.54, 0, 0.24, trim); }
    // A joint between neighbors.
    k.panel(to - 0.03, to, 0, eaves, 0.075, shade(wall, 0.7));
  });
}

export const italianate = (h: House) => victorian(h, "italianate"), stick = (h: House) => victorian(h, "stick"), queenAnne = (h: House) => victorian(h, "queen-anne"), sunset = sunsetRow;
