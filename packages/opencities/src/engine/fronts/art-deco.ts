import { type House, rgb, shade } from "./kit.ts";
import { pick } from "./parts.ts";

const WHITE = rgb("#fbf8f1"), ACCENT = ["#e79aa5", "#6fb9b5", "#f0c069", "#8fb7dc", "#e58f6b", "#a893c9", "#8cc3a0"];

/** How far the middle part stands out. People walk up to the wall behind it, so it stays thin. */
const OUT = 0.2;

/** The hotels and apartments of Miami Beach in the 1930s: three parts side by side, a stepped top in the middle, and thin "eyebrows" that shade the windows. */
export function artDeco({ k, len, eaves, wall, front, gap, shop, roll, fine }: House) {
  if (!front || len < 5 || eaves < 3.4) return;
  const accent = rgb(pick(ACCENT, roll(73))), floors = Math.max(1, Math.round((eaves - 0.9) / 3.3)), storey = (eaves - 0.9) / floors, mid = len / 2, part = Math.min(3.4, len * 0.26), kind = Math.floor(roll(74) * 3), tall = Math.min(2.6, 0.9 + eaves * 0.13);
  k.panel(0, len, 0, eaves, 0.06, wall);
  // The middle part stands forward and rises above the roof in steps.
  k.box(mid - part / 2, mid + part / 2, 0, eaves + tall, 0, OUT, shade(wall, 1.06));
  k.panel(mid + part / 2, mid - part / 2, eaves, eaves + tall, -0.02, shade(wall, 0.9));
  for (const [i, s] of [[1, -1], [1, 1], [2, -1], [2, 1]]) { const a = mid + s * (part / 2 + 0.55 * (i - 1)), b = a + s * 0.55; k.box(Math.min(a, b), Math.max(a, b), eaves, eaves + tall * (1 - i * 0.33), -0.25, 0.3, shade(wall, 1.06)); }
  // Ribs or a tall window run up the middle.
  if (kind === 0) for (const s of [-1, 0, 1]) k.box(mid + s * part * 0.2 - 0.12, mid + s * part * 0.2 + 0.12, 3.3, eaves + tall + (s ? 0.15 : 0.5), OUT, OUT + 0.2, s ? WHITE : accent);
  else if (kind === 1) { k.box(mid - 0.22, mid + 0.22, storey, eaves + tall + 0.7, OUT, OUT + 0.28, accent); for (const s of [-1, 1]) for (let f = 1; f < floors; f++) k.window(mid + s * part * 0.29, 0.6, storey * f + 0.8, storey * f + 2.3, OUT, WHITE, "across"); }
  else for (let f = 1; f < floors; f++) {
    // Round windows, like a ship's.
    const h = storey * f + 1.7, r = 0.48;
    if (!k.free(mid - r - 0.12, mid + r + 0.12, h - r - 0.12, h + r + 0.12)) continue;
    k.arch(mid, r * 2 + 0.24, h, OUT + 0.03, WHITE); k.arch(mid, r * 2, h, OUT + 0.05, rgb("#33424a"));
    for (let i = 0; i < 6; i++) { const at = (n: number, q: number) => [mid + Math.cos(Math.PI + (n * Math.PI) / 6) * q, h + Math.sin(Math.PI + (n * Math.PI) / 6) * q, q > r ? OUT + 0.03 : OUT + 0.05] as const; for (const [q, c] of [[r + 0.12, WHITE], [r, rgb("#33424a")]] as const) k.triangle([mid, h, q > r ? OUT + 0.03 : OUT + 0.05], at(i, q), at(i + 1, q), c); }
  }
  // Windows left and right, close to the corner, with an eyebrow over each row.
  const side = (len - part) / 2, count = Math.max(1, Math.round(side / 2.7)), step = side / count, w = Math.min(1.7, step * 0.62);
  for (const s of [-1, 1]) {
    const from = s < 0 ? 0 : mid + part / 2, to = from + side;
    for (let f = 0; f < floors; f++) {
      const h = storey * f, sill = h + (f || !shop ? 0.95 : 0.45), head = h + Math.min(storey - 0.6, 2.45);
      for (let i = 0; i < count; i++) { const u = from + step * (i + 0.5); k.window(u, f || !shop ? w : step * 0.8, sill, head, 0.06, WHITE, fine ? "both" : "upright"); }
      k.box(from + 0.15, to - 0.05, head + 0.14, head + 0.26, 0.06, 0.72, WHITE);
      if (fine && f) k.box(from, to, sill - 0.42, sill - 0.34, 0.06, 0.1, accent);
    }
    // Three thin lines along the top.
    for (let i = 0; i < 3; i++) k.box(from, to, eaves - 0.22 - i * 0.2, eaves - 0.13 - i * 0.2, 0.06, 0.12, accent);
    k.box(from, to, eaves - 0.04, eaves + 0.12, 0.02, 0.16, WHITE);
  }
  // The entrance: glass doors under a flat canopy, up two steps.
  const deep = Math.min(2.2, Math.max(0.9, gap - 0.4)), head = Math.min(2.6, storey - 0.4);
  k.box(mid - part * 0.45, mid + part * 0.45, 0, 0.16, OUT, 1.1, rgb("#cdbfae"));
  k.panel(mid - part * 0.36, mid + part * 0.36, 0.16, head, OUT + 0.02, accent);
  for (const s of [-1, 1]) k.glass(mid + s * part * 0.17 - part * 0.14, mid + s * part * 0.17 + part * 0.14, 0.22, head - 0.12, OUT + 0.04);
  k.box(mid - part * 0.55, mid + part * 0.55, head + 0.15, head + 0.35, OUT, deep, WHITE); k.box(mid - part * 0.55, mid + part * 0.55, head + 0.22, head + 0.28, deep, deep + 0.03, accent);
}
