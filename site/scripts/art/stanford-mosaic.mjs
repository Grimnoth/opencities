// The mosaic on the front of Stanford Memorial Church, drawn anew from simple shapes: a gold sky, palms, hills, and a crowd in robes. It follows the arrangement of the original of 1902 and copies no photo.
import { deflateSync } from "node:zlib";

/** A PNG of W by H pixels. `paint(x, y)` gives [r, g, b]. */
export function png(W, H, paint) {
  const raw = Buffer.alloc((W * 3 + 1) * H), crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) raw.set(paint(x, y), y * (W * 3 + 1) + 1 + x * 3);
  const part = (name, data) => { const n = Buffer.alloc(4), body = Buffer.concat([Buffer.from(name), data]), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(crc(body)); return Buffer.concat([n, body, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part("IHDR", head), part("IDAT", deflateSync(raw, { level: 9 })), part("IEND", Buffer.alloc(0))]);
}

/** Paints shapes on a canvas that is `wide` by `tall` meters, with its zero in the middle of its lower edge. */
export function canvas(wide, tall, W, back) {
  const k = W / wide, H = Math.round(tall * k), px = new Float32Array(W * H * 3);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), noise = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const c = {
    /** Fills where `inside(x, y)` holds, in meters, within a box. */
    fill(color, x0, x1, y0, y1, inside = () => true) {
      const rgb = Array.isArray(color) ? color : hex(color);
      for (let r = Math.max(0, Math.floor((tall - y1) * k)); r < Math.min(H, Math.ceil((tall - y0) * k)); r++) for (let q = Math.max(0, Math.floor((x0 + wide / 2) * k)); q < Math.min(W, Math.ceil((x1 + wide / 2) * k)); q++) {
        const x = (q + 0.5) / k - wide / 2, y = tall - (r + 0.5) / k;
        if (inside(x, y)) for (let j = 0; j < 3; j++) px[(r * W + q) * 3 + j] = rgb[j];
      }
    },
    oval(color, x, y, a, b = a) { c.fill(color, x - a, x + a, y - b, y + b, (p, q) => ((p - x) / a) ** 2 + ((q - y) / b) ** 2 < 1); },
    line(color, [x0, y0], [x1, y1], w) { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1; c.fill(color, Math.min(x0, x1) - w, Math.max(x0, x1) + w, Math.min(y0, y1) - w, Math.max(y0, y1) + w, (p, q) => { const t = Math.max(0, Math.min(1, ((p - x0) * dx + (q - y0) * dy) / l)); return Math.hypot(x0 + dx * t - p, y0 + dy * t - q) < w / 2; }); },
    /** Everything as a PNG, in small tesserae that differ a little. */
    save(bit = 2) { return png(W, H, (x, y) => { const u = Math.floor(x / bit), v = Math.floor(y / bit), i = (Math.min(H - 1, v * bit) * W + Math.min(W - 1, u * bit)) * 3, t = 0.9 + 0.18 * noise(u, v); return [0, 1, 2].map((j) => Math.max(0, Math.min(255, px[i + j] * t))); }); },
  };
  c.fill(back, -wide / 2, wide / 2, 0, tall);
  return c;
}

const ROBES = ["#e6dcc4", "#8e3b30", "#b98a3c", "#3f5f86", "#5c7a52", "#c26b4a", "#d8c07e", "#6d5575", "#f0e9d8", "#4c6f7c", "#a4502f", "#7d8a4a"], SKIN = ["#c79a72", "#a87850", "#8d6240"];
/** One standing figure in a robe, `tall` meters high. */
export function figure(c, x, y, tall, i, { lean = 0, raise = false } = {}) {
  const robe = ROBES[i % ROBES.length], over = ROBES[(i * 5 + 3) % ROBES.length], skin = SKIN[i % 3], w = tall * 0.17;
  c.fill(robe, x - w * 1.6, x + w * 1.6, y, y + tall * 0.8, (p, q) => { const t = (q - y) / (tall * 0.8), m = x + lean * t; return Math.abs(p - m) < w * (1.25 - 0.45 * t); });
  c.fill(over, x - w * 2, x + w * 2, y + tall * 0.12, y + tall * 0.8, (p, q) => { const t = (q - y) / (tall * 0.8), m = x + lean * t; return Math.abs(p - m) < w * (1.2 - 0.4 * t) && p - m < w * (1.7 * t - 0.75); });
  for (const e of [-0.45, 0.1, 0.55]) c.line("#5e4a34", [x + e * w * 1.2, y + 0.04], [x + lean * 0.5 + e * w * 0.8, y + tall * 0.42], 0.035);
  if (raise) for (const e of [-1, 1]) c.line(skin, [x + e * w * 0.7, y + tall * 0.68], [x + e * w * 2.3, y + tall * 0.98], tall * 0.05);
  else c.line(skin, [x + lean - w * 0.5, y + tall * 0.5], [x + lean + w * 0.6, y + tall * 0.56], tall * 0.05);
  c.oval(i % 4 === 1 ? over : "#3e2e22", x + lean, y + tall * 0.9, tall * 0.085, tall * 0.1); c.oval(skin, x + lean, y + tall * 0.885, tall * 0.055, tall * 0.075);
}
export function palm(c, x, y, tall) {
  c.line("#7a5f3c", [x, y], [x + tall * 0.05, y + tall], tall * 0.05);
  for (let i = 0; i < 13; i++) { const a = (i / 12) * Math.PI * 1.3 - 0.47, r = tall * 0.55, m = [x + tall * 0.05 + Math.cos(a) * r * 0.55, y + tall + Math.sin(a) * r * 0.5 + r * 0.1], e = [x + tall * 0.05 + Math.cos(a) * r, y + tall + Math.sin(a) * r * 0.45 - r * 0.22]; c.line("#5f7440", [x + tall * 0.05, y + tall], m, tall * 0.045); c.line("#4d6335", m, e, tall * 0.035); }
}
