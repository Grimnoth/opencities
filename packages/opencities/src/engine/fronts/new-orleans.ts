import { type Color, type House, type Kit, rgb, shade } from "./kit.ts";
import { crest, pick, row, steps } from "./parts.ts";

const SHUTTER = ["#2f4a3b", "#3b5a45", "#27434a", "#5a2f2a", "#33506b", "#4c5b3a", "#1f3a34"], IRON = rgb("#23302b"), WHITE = rgb("#f3efe4");

/** A French door or a tall window between two open shutters. */
function opening(k: Kit, u: number, w: number, h0: number, h1: number, v: number, green: Color, frame: Color, fine: boolean, door = true, round = false) {
  k.panel(u - w / 2 - 0.1, u + w / 2 + 0.1, h0, h1 + 0.1, v + 0.01, frame);
  if (door) { k.panel(u - w / 2, u + w / 2, h0, h0 + (h1 - h0) * 0.3, v + 0.03, shade(green, 1.25)); k.glass(u - w / 2 + 0.05, u + w / 2 - 0.05, h0 + (h1 - h0) * 0.3, h1, v + 0.03); k.panel(u - 0.04, u + 0.04, h0, h1, v + 0.05, frame); }
  else k.window(u, w, h0, h1, v, frame);
  if (round) { k.arch(u, w + 0.2, h1, v + 0.02, frame); k.arch(u, w - 0.06, h1, v + 0.04, rgb("#3b4448")); }
  for (const s of [-1, 1]) {
    const x = u + s * (w * 0.75 + 0.08), half = w / 4;
    k.box(x - half, x + half, h0 + (door ? 0.05 : -0.05), h1, v, v + 0.07, green);
    if (fine) for (let h = h0 + 0.3; h < h1 - 0.15; h += 0.22) k.panel(x - half + 0.05, x + half - 0.05, h, h + 0.05, v + 0.08, shade(green, 0.65));
  }
}

/** Clapboards: a thin shadow under each board. */
const boards = (k: Kit, from: number, to: number, h0: number, h1: number, v: number, wall: Color) => { for (let h = h0; h < h1; h += 0.3) k.panel(from, to, h, h + 0.03, v, shade(wall, 0.85)); };

/** An iron railing, with uprights and a row of ornament up close. */
function railing(k: Kit, u0: number, u1: number, h: number, v: number, fine: boolean) {
  k.panel(u0, u1, h + 0.95, h + 1.03, v, IRON); k.panel(u0, u1, h + 0.08, h + 0.14, v, IRON);
  const step = fine ? 0.3 : 0.9, count = Math.max(1, Math.round((u1 - u0) / step)), wide = (u1 - u0) / count;
  for (let i = 0; i < count; i++) { const u = u0 + i * wide; k.panel(u - 0.02, u + 0.02, h + 0.1, h + 1, v, IRON); if (fine) { k.strip(u, h + 0.14, u + wide, h + 0.95, 0.045, v, IRON); k.strip(u, h + 0.95, u + wide, h + 0.14, 0.045, v, IRON); } }
}

/** A gallery on iron posts over the sidewalk, or a narrow balcony that hangs from the wall. */
function gallery(k: Kit, u0: number, u1: number, h: number, deep: number, posts: boolean, foot: number, roof: number, fine: boolean) {
  k.box(u0, u1, h - 0.16, h, 0.06, deep, rgb("#5d6259"));
  railing(k, u0, u1, h, deep, fine);
  for (const [x, s] of [[u0, -1], [u1, 1]] as const) {
    const { k: side, len } = s < 0 ? k.face(x, 0.06, x, deep) : k.face(x, deep, x, 0.06);
    railing(side, 0, len, h, 0, fine);
  }
  if (!posts) { for (let u = u0 + 0.3; u < u1; u += 1.6) k.box(u - 0.04, u + 0.04, h - 0.42, h - 0.16, 0.06, deep * 0.7, IRON); return; }
  const count = Math.max(1, Math.round((u1 - u0) / 2.6));
  for (let i = 0; i <= count; i++) {
    const u = u0 + 0.05 + ((u1 - u0 - 0.1) * i) / count;
    k.box(u - 0.05, u + 0.05, foot, roof, deep - 0.1, deep, IRON);
    // The lace in the corner of each post.
    for (const top of [h - 0.16, ...(roof > h + 1 ? [roof - 0.1] : [])]) for (const s of [-1, 1]) if (i + s >= 0 && i + s <= count) k.triangle(s < 0 ? [u - 0.6, top, deep - 0.02] : [u, top - 0.6, deep - 0.02], s < 0 ? [u, top - 0.6, deep - 0.02] : [u + 0.6, top, deep - 0.02], [u, top, deep - 0.02], IRON);
  }
}

/** The townhouses of the French Quarter: arched doors on the street, French doors above them, and iron galleries. */
export function quarter(house: House) {
  const { k, eaves, len, front, gap, shop, roll, fine } = house;
  if (!front || len < 3.4 || eaves < 3.2) return;
  row(house, "french-quarter", (from, wide, wall, own) => {
    const to = from + wide, floors = Math.max(1, Math.round((eaves - 0.5) / 3.7)), storey = (eaves - 0.5) / floors, green = rgb(pick(SHUTTER, own(73))), frame = own(74) < 0.7 ? WHITE : shade(wall, 0.85), bays = Math.max(1, Math.round(wide / 2.25)), step = wide / bays, w = Math.min(1.1, step * 0.44), round = own(75) < 0.5;
    k.panel(from, to, 0, eaves, 0.06, wall);
    for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) {
      const u = from + step * (b + 0.5), h = storey * f, head = h + Math.min(storey - 0.75, f ? 2.55 : 2.75);
      // One wide arch on the street leads to the courtyard.
      if (!f && bays > 2 && b === 0 && own(76) < 0.45) { k.panel(u - step * 0.36, u + step * 0.36, 0, 2.3, 0.08, green); k.arch(u, step * 0.72, 2.3, 0.08, shade(green, 0.6)); k.panel(u - 0.03, u + 0.03, 0, 2.3, 0.09, shade(green, 0.6)); }
      else if (!f && shop) { k.panel(u - step * 0.4, u + step * 0.4, 0.05, head + 0.1, 0.07, frame); k.glass(u - step * 0.34, u + step * 0.34, 0.55, head, 0.09); }
      else opening(k, u, w, h + 0.08, head - (round && !f ? w / 2 : 0), 0.06, green, frame, fine, true, round && !f);
    }
    for (let f = 1; f < floors; f++) k.box(from, to, storey * f - 0.12, storey * f + 0.04, 0.06, 0.14, shade(wall, 1.1));
    k.box(from, to, eaves - 0.42, eaves - 0.28, 0.06, 0.18, shade(wall, 1.1)); k.box(from, to, eaves - 0.28, eaves + 0.04, 0.06, 0.36, shade(wall, 1.12));
    if (fine) for (let u = from + 0.15; u < to; u += 0.4) k.box(u, u + 0.18, eaves - 0.42, eaves - 0.28, 0.18, 0.3, shade(wall, 1.05));
    if (floors < 2) return;
    // Wide galleries need room over the sidewalk.
    const wideOne = own(77) < 0.55 && gap > 1.6, deep = wideOne ? Math.min(2.3, gap - 0.25) : Math.min(1.05, Math.max(0.6, gap)), a = from + 0.06, b = to - 0.06;
    if (wideOne) {
      const covered = own(78) < 0.6, top = covered ? Math.min(eaves - 0.5, storey * 2 - 0.35) : storey;
      gallery(k, a, b, storey, deep, true, 0, top, fine);
      if (covered) { k.quad([a - 0.1, top, deep + 0.12], [b + 0.1, top, deep + 0.12], [b + 0.1, top + 0.3, 0.06], [a - 0.1, top + 0.3, 0.06], rgb("#6b6f6a"), [0, 0.99, 0.13]); k.quad([a - 0.1, top, 0.06], [b + 0.1, top, 0.06], [b + 0.1, top, deep + 0.12], [a - 0.1, top, deep + 0.12], rgb("#8fa7a3"), [0, -1, 0]); k.panel(a, b, top - 0.32, top, deep, IRON); }
    } else gallery(k, a, b, storey, deep, false, 0, storey, fine);
    for (let f = 2; f < floors; f++) gallery(k, a, b, storey * f, Math.min(0.95, deep), false, 0, storey * f, fine);
  });
}

/** What both low houses share: a raised floor, a wall of shuttered openings and a roof that shades them. */
function low(house: House, style: "creole-cottage" | "shotgun", draw: (at: { from: number; to: number; floor: number; top: number; wall: Color; green: Color; trim: Color; deep: number; own: (salt: number) => number }) => void) {
  const { k, eaves, len, front, gap, fine } = house;
  if (!front || len < 3 || eaves < 2.7) return;
  row(house, style, (from, wide, wall, own) => {
    const to = from + wide, floor = Math.min(0.75, Math.max(0.2, eaves - 3.1)), top = Math.min(eaves, floor + 3.7), green = rgb(pick(SHUTTER, own(73))), trim = WHITE, deep = Math.min(style === "shotgun" ? 1.5 : 1.15, Math.max(0.7, gap - 0.4));
    k.panel(from, to, 0, eaves, 0.06, wall); k.box(from, to, 0, floor, 0.06, 0.12, rgb("#a08c7c"));
    if (fine) boards(k, from, to, floor + 0.25, eaves, 0.07, wall);
    const bays = Math.max(2, Math.min(4, Math.round(wide / 1.9))), step = wide / bays, w = Math.min(0.95, step * 0.46), head = Math.min(top - 0.55, floor + 2.65);
    for (let b = 0; b < bays; b++) {
      const u = from + step * (b + 0.5), door = style === "creole-cottage" ? own(75) < 0.6 || b === 1 || b === 2 : bays > 3 ? b === 0 || b === 3 : b === 0;
      opening(k, u, w, door ? floor : floor + 0.55, head, 0.06, green, trim, fine, door);
      if (door && floor > 0.3 && (b < 1 || b === bays - 1 || bays < 4)) steps(k, u, w / 2 + 0.1, floor, Math.min(1.1, Math.max(0.6, gap - 0.2)), rgb("#b7a99b"), rgb("#a08c7c"), false);
    }
    // A higher block has an attic floor over the roof of the porch.
    if (eaves - top > 1.6) for (let b = 0; b < bays; b += bays > 3 ? 1 : 1) k.window(from + step * (b + 0.5), w * 0.9, top + 0.55, Math.min(eaves - 0.3, top + 1.75), 0.06, trim);
    draw({ from, to, floor, top, wall, green, trim, deep, own });
  });
}
/** A roof that hangs over the sidewalk, without posts. */
const awning = (k: Kit, from: number, to: number, h: number, deep: number, tile: Color, trim: Color) => {
  const l = Math.hypot(deep, 0.42);
  k.quad([from, h - 0.42, deep], [to, h - 0.42, deep], [to, h, 0.02], [from, h, 0.02], tile, [0, deep / l, 0.42 / l]);
  k.quad([from, h - 0.42, 0.06], [to, h - 0.42, 0.06], [to, h - 0.42, deep], [from, h - 0.42, deep], shade(trim, 0.8), [0, -1, 0]);
  k.panel(from, to, h - 0.52, h - 0.4, deep, trim);
};

/** The Creole cottage: four openings and a roof that hangs over the sidewalk. */
export const cottage = (house: House) => low(house, "creole-cottage", ({ from, to, top, trim, deep }) => awning(house.k, from - 0.05, to + 0.05, top, deep, rgb("#6f6a66"), trim));

/** The shotgun house: a narrow front with a porch roof on carved brackets, and a gable above it. */
export const shotgun = (house: House) => low(house, "shotgun", ({ from, to, top, wall, trim, green, deep, own }) => {
  const { k, eaves, gable, fine } = house, wide = to - from;
  awning(k, from - 0.05, to + 0.05, top, deep, rgb("#77726d"), trim);
  const count = Math.max(1, Math.round(wide / 2.1));
  for (let i = 0; i <= count; i++) { const u = from + 0.12 + ((wide - 0.24) * i) / count; k.box(u - 0.05, u + 0.05, top - 1.25, top - 0.42, 0.06, 0.16, trim); const { k: side } = k.face(u, 0.1, u, deep - 0.05); side.triangle([0, -1.15 + top, 0], [deep - 0.15, top - 0.44, 0], [0, top - 0.44, 0], trim); const { k: other } = k.face(u, deep - 0.05, u, 0.1); other.triangle([0, top - 0.44, 0], [deep - 0.15, top - 1.15, 0], [deep - 0.15, top - 0.44, 0], trim); }
  const mid = (from + to) / 2;
  if (gable) {
    const tip = Math.max(...gable.map((p) => p[1]));
    if (tip - eaves > 1.2) { k.window(mid, 0.8, eaves + 0.3, eaves + Math.min(1.5, (tip - eaves) * 0.62), 0.08, trim); k.box(from, to, eaves - 0.05, eaves + 0.12, 0.06, 0.2, trim); for (let i = 0; i + 1 < gable.length; i++) k.strip(gable[i][0], gable[i][1] - 0.1, gable[i + 1][0], gable[i + 1][1] - 0.1, 0.24, 0.16, trim); }
  } else if (own(79) < 0.75) { crest(k, [[from, eaves], [mid, eaves + wide * 0.24], [to, eaves]], eaves, 0.3, wall, rgb("#77726d"), trim); k.arch(mid, 0.9, eaves + wide * 0.06, 0.09, fine ? green : shade(green, 1.2)); }
});
