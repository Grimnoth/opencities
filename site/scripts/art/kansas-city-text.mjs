// Flat lettering for signs, drawn from the outlines in an open font (Noto Serif, SIL Open Font License).
//   text(k, material, words, capitalHeight, put)
import { readFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";

const { min } = Math;
const within = ([x, y], r) => { let t = false; r.forEach(([ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) t = !t; }); return t; };

let font;
function glyphs() {
  if (font) return font;
  const b = readFileSync(new URL("../../../node_modules/@expo-google-fonts/noto-serif/500Medium/NotoSerif_500Medium.ttf", import.meta.url)), T = {}; for (let i = 0; i < b.readUInt16BE(4); i++) { const o = 12 + i * 16; T[b.toString("latin1", o, o + 4)] = b.readUInt32BE(o + 8); }
  const em = b.readUInt16BE(T.head + 18), long = b.readInt16BE(T.head + 50), many = b.readUInt16BE(T.hhea + 34), subs = b.readUInt16BE(T.cmap + 2); let c4 = 0; for (let i = 0; i < subs; i++) { const o = T.cmap + b.readUInt32BE(T.cmap + 8 + i * 8); if (b.readUInt16BE(o) === 4) c4 = o; }
  const seg = b.readUInt16BE(c4 + 6) / 2, glyphOf = (ch) => { for (let i = 0; i < seg; i++) if (ch <= b.readUInt16BE(c4 + 14 + i * 2)) { const s = b.readUInt16BE(c4 + 16 + seg * 2 + i * 2); if (ch < s) return 0; const d = b.readInt16BE(c4 + 16 + seg * 4 + i * 2), ro = c4 + 16 + seg * 6 + i * 2, r = b.readUInt16BE(ro); return r ? (b.readUInt16BE(ro + r + (ch - s) * 2) + d) & 65535 : (ch + d) & 65535; } return 0; };
  const outline = (g) => {
    const at = (i) => T.glyf + (long ? b.readUInt32BE(T.loca + i * 4) : b.readUInt16BE(T.loca + i * 2) * 2), o = at(g); if (at(g + 1) === o) return []; const n = b.readInt16BE(o); if (n < 0) return [];
    const ends = Array.from({ length: n }, (_, i) => b.readUInt16BE(o + 10 + i * 2)), count = ends.at(-1) + 1; let p = o + 10 + n * 2; p += 2 + b.readUInt16BE(p); const flags = []; while (flags.length < count) { const f = b[p++]; flags.push(f); if (f & 8) for (let r = b[p++]; r--; ) flags.push(f); }
    const axis = (short, same) => { let v = 0; return flags.map((f) => { if (f & short) v += f & same ? b[p++] : -b[p++]; else if (!(f & same)) { v += b.readInt16BE(p); p += 2; } return v / em; }); }, xs = axis(2, 16), ys = axis(4, 32); let s = 0;
    return ends.map((e) => { const pts = []; for (let i = s; i <= e; i++) pts.push({ x: xs[i], y: ys[i], on: flags[i] & 1 }); s = e + 1; const full = []; pts.forEach((q, i) => { const r = pts[(i + 1) % pts.length]; full.push(q); if (!q.on && !r.on) full.push({ x: (q.x + r.x) / 2, y: (q.y + r.y) / 2, on: 1 }); }); while (!full[0].on) full.push(full.shift()); const out = []; for (let i = 0; i < full.length; i++) { const q = full[i]; if (q.on) { out.push(new Vector2(q.x, q.y)); continue; } const a = full[i - 1], c = full[(i + 1) % full.length]; for (const t of [0.33, 0.67]) out.push(new Vector2((1 - t) ** 2 * a.x + 2 * t * (1 - t) * q.x + t * t * c.x, (1 - t) ** 2 * a.y + 2 * t * (1 - t) * q.y + t * t * c.y)); } return out; });
  };
  return (font = { wide: (g) => b.readUInt16BE(T.hmtx + min(g, many - 1) * 4) / em, glyphOf, outline });
}
/** Flat letters. `put(u, z)` gives the spot of a point: u to the right of the text's middle, z up from its foot. `high` is how tall a capital is. */
export function text(k, m, words, high, put, { gap = 0.06 } = {}) {
  const f = glyphs(), q = high / 0.714, list = [...words].map((c) => f.glyphOf(c.codePointAt(0))), wide = list.reduce((t, g) => t + f.wide(g) + gap, -gap); let u = -wide / 2;
  for (const g of list) {
    const rings = f.outline(g), outer = rings.filter((r) => ShapeUtils.area(r) < 0), holes = rings.filter((r) => ShapeUtils.area(r) >= 0);
    for (const r of outer) { const mine = holes.filter((h) => within([h[0].x, h[0].y], r.map((p) => [p.x, p.y]))), all = [r, ...mine].flat(); for (const t of ShapeUtils.triangulateShape(r, mine)) { const [a, b, c] = t.map((i) => all[i]), turn = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); k.tri(m, ...(turn > 0 ? [a, b, c] : [a, c, b]).map((p) => put((u + p.x) * q, p.y * q))); } }
    u += f.wide(g) + gap;
  }
  return wide * q;
}
