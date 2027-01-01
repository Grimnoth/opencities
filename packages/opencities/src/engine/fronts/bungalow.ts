import { type Color, type House, type Kit, rgb, shade } from "./kit.ts";
import { lean, pick, steps } from "./parts.ts";

const CREAM = rgb("#f0e8d6"), SHADE = rgb("#4b463f");

/** A low gable over a porch, with a wide overhang, boards in its triangle and beams that show. Queenslanders share it. */
export function porchGable(k: Kit, u0: number, u1: number, h: number, rise: number, deep: number, wall: Color, roof: Color, trim: Color, fine: boolean) {
  const mid = (u0 + u1) / 2, out = 0.45, half = (u1 - u0) / 2 + out, l = Math.hypot(half, rise), tip = h + rise;
  for (const s of [-1, 1] as const) {
    const edge = mid + s * half, a = [edge, h, 0] as const, b = [edge, h, deep + out] as const, c = [mid, tip, deep + out] as const, d = [mid, tip, 0] as const;
    if (s < 0) k.quad(a, b, c, d, roof, [-rise / l, half / l, 0]); else k.quad(b, a, d, c, roof, [rise / l, half / l, 0]);
    k.strip(s < 0 ? edge : mid, s < 0 ? h - 0.06 : tip - 0.06, s < 0 ? mid : edge, s < 0 ? tip - 0.06 : h - 0.06, 0.2, deep + out, trim);
    // Beams under the overhang.
    for (const t of [0.06, 0.55]) { const u = edge + (mid - edge) * t, y = h + rise * t - 0.16; k.box(u - 0.06, u + 0.06, y - 0.12, y, deep, deep + out - 0.04, trim); }
  }
  k.triangle([u0 - out * 0.4, h, deep], [u1 + out * 0.4, h, deep], [mid, tip - 0.12, deep], wall);
  if (fine) for (let y = h + 0.2; y < tip - 0.35; y += 0.22) { const r = ((tip - 0.12 - y) / rise) * (half - out * 0.6); k.panel(mid - r, mid + r, y, y + 0.03, deep + 0.01, shade(wall, 0.78)); }
  k.quad([u0, h, 0], [u1, h, 0], [u1, h, deep], [u0, h, deep], shade(trim, 0.75), [0, -1, 0]);
  k.box(u0 - 0.05, u1 + 0.05, h - 0.24, h, deep - 0.18, deep, trim);
}

/** The Craftsman bungalow: a wide porch on thick piers under a low gable. */
export function craftsman({ k, len, eaves, wall, roof, front, gap, gable, roll, fine }: House) {
  if (!front || len < 4.5 || eaves < 2.6) return;
  const trim = rgb(pick(["#f0e8d6", "#5a4636", "#e6dcc4", "#6b3f2c", "#ece6da"], roll(73))), pier = rgb(pick(["#a08a78", "#8d5f4b", "#b7aa98", "#7f7a72"], roll(74))), door = rgb(pick(["#5b3423", "#3f4f3c", "#6b2f25", "#2f3f46"], roll(75))), left = roll(72) < 0.5;
  const floor = 0.55, deep = Math.min(2.4, Math.max(0.8, gap - 1.6)), whole = len < 9 || roll(76) < 0.45, u0 = whole ? 0.1 : left ? 0.1 : len * 0.42, u1 = whole ? len - 0.1 : left ? len * 0.58 : len - 0.1, h = Math.min(eaves - 0.15, 3.1), entry = left ? u0 + (u1 - u0) * 0.68 : u0 + (u1 - u0) * 0.32;
  k.panel(0, len, 0, eaves, 0.06, wall);
  if (fine) for (let y = 0.7; y < eaves; y += 0.26) k.panel(0, len, y, y + 0.03, 0.07, shade(wall, 0.82));
  k.box(0, len, 0, 0.5, 0.06, 0.12, pier);
  const group = (u: number, w: number, y0: number, y1: number, v = 0.06) => { const n = Math.max(2, Math.round(w / 0.75)); for (let i = 0; i < n; i++) k.window(u - w / 2 + (w * (i + 0.5)) / n, (w / n) * 0.8, y0, y1, v, trim, "across"); k.box(u - w / 2 - 0.1, u + w / 2 + 0.1, y0 - 0.12, y0 - 0.02, v, v + 0.1, trim); };
  group(left ? u0 + (u1 - u0) * 0.27 : u1 - (u1 - u0) * 0.27, Math.min(2.2, (u1 - u0) * 0.4), floor + 0.75, 2.6);
  if (!whole) { const rest = left ? (u1 + len) / 2 : u0 / 2; group(rest, Math.min(2.4, (len - (u1 - u0)) * 0.55), floor + 0.75, 2.6); }
  k.panel(entry - 0.6, entry + 0.6, floor, 2.75, 0.07, trim); k.panel(entry - 0.48, entry + 0.48, floor, 2.65, 0.09, door); k.glass(entry - 0.34, entry + 0.34, floor + 1.3, 2.5, 0.1);
  // The porch.
  k.box(u0, u1, 0, floor, 0.06, deep, pier);
  k.quad([u0, floor + 0.01, deep], [u1, floor + 0.01, deep], [u1, floor + 0.01, 0], [u0, floor + 0.01, 0], rgb("#9a8d7c"), [0, 1, 0]);
  const count = u1 - u0 > 7 ? 3 : 1, posts = Array.from({ length: count + 1 }, (_, i) => u0 + 0.3 + ((u1 - u0 - 0.6) * i) / count);
  for (const u of posts) {
    k.box(u - 0.3, u + 0.3, 0, 1.45, deep - 0.6, deep + 0.02, pier); k.box(u - 0.35, u + 0.35, 1.45, 1.55, deep - 0.65, deep + 0.07, trim);
    // The post grows narrower toward the top.
    k.quad([u - 0.22, 1.55, deep - 0.08], [u + 0.22, 1.55, deep - 0.08], [u + 0.14, h - 0.24, deep - 0.08], [u - 0.14, h - 0.24, deep - 0.08], trim); k.quad([u + 0.22, 1.55, deep - 0.08], [u + 0.22, 1.55, deep - 0.5], [u + 0.14, h - 0.24, deep - 0.45], [u + 0.14, h - 0.24, deep - 0.08], shade(trim, 0.9), [1, 0, 0]); k.quad([u - 0.22, 1.55, deep - 0.5], [u - 0.22, 1.55, deep - 0.08], [u - 0.14, h - 0.24, deep - 0.08], [u - 0.14, h - 0.24, deep - 0.45], shade(trim, 0.9), [-1, 0, 0]);
  }
  for (let i = 0; i < count; i++) if (entry < posts[i] || entry > posts[i + 1] || count === 1) { const [a, b] = count === 1 ? (left ? [posts[0] + 0.3, entry - 0.75] : [entry + 0.75, posts[1] - 0.3]) : [posts[i] + 0.3, posts[i + 1] - 0.3]; if (b > a) k.box(a, b, floor, 1.2, deep - 0.3, deep - 0.12, wall); }
  const run = Math.min(1.3, gap - deep - 0.1);
  if (run > 0.4) for (let i = 0; i < 3; i++) k.box(entry - 0.7, entry + 0.7, 0, floor * (1 - i / 3), deep + (run * i) / 3, deep + (run * (i + 1)) / 3, rgb("#b5aa9a"));
  const rise = Math.min(1.5, (u1 - u0) * 0.17);
  if (gable || !whole || roll(77) < 0.7) porchGable(k, u0, u1, h, rise, deep, shade(wall, 0.92), roof, trim, fine);
  else lean(k, u0 - 0.2, u1 + 0.2, h + 0.35, 0.5, deep + 0.35, roof, trim);
  if (!gable) return;
  const tip = Math.max(...gable.map((p) => p[1])), at = gable.find((p) => p[1] === tip)![0];
  for (let i = 0; i + 1 < gable.length; i++) k.strip(gable[i][0], gable[i][1] - 0.1, gable[i + 1][0], gable[i + 1][1] - 0.1, 0.22, 0.24, trim);
  if (tip - h > rise + 0.9) k.box(at - 0.5, at + 0.5, tip - 0.85, tip - 0.45, 0.06, 0.12, SHADE);
}

/** The plantation house: thin walls of upright boards on short posts, and a second, flatter roof over the porch and windows. */
export function plantation({ k, len, eaves, wall, roof, front, gap, roll, fine }: House) {
  if (!front || len < 4 || eaves < 2.4) return;
  const trim = CREAM, floor = 0.6, h = Math.min(eaves, 3.3), /* Low houses have lower windows, so none stick out through the porch roof. */ head = Math.min(2.7, h - 0.3), left = roll(72) < 0.5, deep = Math.min(2, Math.max(0.8, gap - 1.4)), door = rgb(pick(["#7a4a30", "#3f5f58", "#8d3f33"], roll(75)));
  // Lattice hides the posts below the floor.
  k.panel(0, len, 0, floor, 0.05, SHADE);
  const thin = fine ? 0.35 : 1.4;
  for (let u = 0; u < len - 0.1; u += thin) { const b = Math.min(len, u + Math.min(floor, thin)); k.strip(u, 0, b, floor, 0.05, 0.07, trim); if (fine) k.strip(u, floor, b, 0, 0.05, 0.08, trim); }
  k.panel(0, len, floor, eaves, 0.06, wall);
  if (fine) for (let u = 0.15; u < len; u += 0.28) k.panel(u, u + 0.025, floor, eaves, 0.07, shade(wall, 0.8));
  // The band that ties the boards together.
  k.box(0, len, floor - 0.06, floor + 0.08, 0.06, 0.12, trim); k.box(0, len, 1.5, 1.6, 0.06, 0.11, trim); for (const u of [0.07, len - 0.07]) k.box(u - 0.07, u + 0.07, floor, h - 0.1, 0.06, 0.12, trim);
  const wide = Math.min(len * 0.55, 4.8), u0 = left ? 0 : len - wide, u1 = u0 + wide, entry = u0 + wide * (left ? 0.7 : 0.3);
  k.panel(entry - 0.55, entry + 0.55, floor, head + 0.05, 0.1, trim); k.panel(entry - 0.45, entry + 0.45, floor, head - 0.05, 0.12, door);
  for (const u of [u0 + wide * (left ? 0.27 : 0.73), left ? (u1 + len) / 2 : u0 / 2]) for (const s of [-1, 1]) k.window(u + s * 0.48, 0.8, Math.min(1.6, head - 0.7), head, 0.1, trim, "across");
  // The lanai.
  k.box(u0, u1, floor - 0.16, floor, 0.06, deep, rgb("#8f8371"));
  const count = Math.max(2, Math.round(wide / 1.7));
  for (let i = 0; i <= count; i++) { const u = u0 + 0.07 + ((wide - 0.14) * i) / count; k.box(u - 0.06, u + 0.06, 0, h - 0.5, deep - 0.12, deep, trim); }
  const step = wide / count, gate = Math.min(count - 1, Math.floor((entry - u0) / step));
  for (let i = 0; i < count; i++) if (i !== gate) { const a = u0 + step * i, b = a + step; for (const y of [floor + 0.2, floor + 0.85]) k.box(a, b, y, y + 0.07, deep - 0.09, deep - 0.03, trim); for (let u = a + 0.2; u < b && fine; u += 0.2) k.panel(u - 0.02, u + 0.02, floor + 0.2, floor + 0.85, deep - 0.05, trim); }
  const run = Math.min(1.1, gap - deep - 0.1), at = u0 + step * (gate + 0.5);
  if (run > 0.4) for (let i = 0; i < 3; i++) k.box(at - 0.55, at + 0.55, 0, floor * (1 - i / 3) - 0.04, deep + (run * i) / 3, deep + (run * (i + 1)) / 3, rgb("#a59a89"));
  // The flatter roof goes all the way along the front, deep over the lanai.
  lean(k, u0 - 0.1, u1 + 0.1, h, 0.42, deep + 0.35, roof, trim);
  const [a, b] = left ? [u1 + 0.1, len + 0.25] : [-0.25, u0 - 0.1];
  if (b > a + 0.5) lean(k, a, b, h, 0.3, 0.95, roof, trim);
}
