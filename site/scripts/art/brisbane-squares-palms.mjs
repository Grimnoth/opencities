// Rough trunks and arched feather-shaped fronds at the lower end of Anzac Square.
import sharp from "sharp";
import { roll } from "./ribbon.mjs";

const { sin, cos, PI, round } = Math;
const trees = [
  [-4.76, -39.65, 5.91], [3.43, -40.05, 5.45], [-13.22, -40.34, 5.96], [11.89, -39.36, 5.37],
  [-4.49, -51.69, 6.36], [4.02, -51.71, 5.88], [-16.97, -50.93, 4.91], [16.38, -50.04, 6.31],
  [-5.1, -61.67, 5.19], [4.12, -61.63, 4.75], [-20.61, -62.93, 4.98], [20.88, -62.75, 6.83],
  [-3.57, -74.61, 4.36], [2.25, -74.61, 3.74],
];

// A single transparent feather bends with each leaf. The two sides meet
// at a lighter, raised midrib and end in many long tapering points.
export async function fronds() {
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="512">';
  const palette = ["#8c9856", "#a3ad68", "#708348", "#869559", "#b1b969", "#819252"];
  for (const e of [-1, 1]) for (let i = 0; i < 54; i++) {
    const y = 58 + 8.1 * i + 2.3 * e, t = i / 54;
    const span = 88 * (0.77 + 0.23 * roll(i, e)) * sin(0.32 + 2.78 * t) ** 0.64;
    const x = 96 + e * span, tip = y + (505 - y) * (0.12 + 0.18 * t) + 12 * roll(e, i);
    const mid = 96 + e * span * 0.64, colour = palette[Math.floor(roll(i, e * 3) * palette.length)];
    svg += '<path fill="' + colour + '" d="M96 ' + y + ' Q' + mid + ' ' + (y + 19) + ' ' + x + ' ' + tip +
      ' Q' + mid + ' ' + (y + 28) + ' 96 ' + (y + 8) + 'Z"/>';
  }
  svg += '<path fill="#ad9c53" d="M91 2H101L97 505H95Z"/><path fill="#788047" d="M95 2H101L97 498Z"/></svg>';
  return { png: await sharp(Buffer.from(svg)).png().toBuffer(), surface: "planting", lit: false, position: [], uv: [] };
}

function trunk(d, x, v, base, h, r, seed) {
  const wood = ["paint #6c533d", "paint #826649", "paint #96785a", "paint #5e4937"];
  // Staggered rows of cut leaf bases, with the lower edge in shadow.
  const n = 11, rows = round((h - base) / 0.179);
  const point = (i, j, outer) => {
    const a = (i + j * 0.5) * 2 * PI / n;
    const w = r * (1 + (outer ? 0.14 : -0.05) + 0.14 * roll(i % n, j + seed) + (j < 2 ? 0.14 : 0));
    return [x + w * cos(a), base + (h - base) * j / rows, -v - w * sin(a)];
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const m = wood[Math.floor(roll(i + seed, j) * wood.length)];
    const a = point(i, j, false), b = point(i + 1, j, false), c = point(i, j + 1, false);
    const p = point(i + 0.31, j + 0.42, true);
    d.s.tri(wood[3], a, b, p);
    d.s.tri(m, b, c, p);
    d.s.tri(m, c, a, p);
    d.s.tri(wood[(i + j) % 3], b, point(i + 1, j + 1, false), c);
  }
  d.turned(wood[0], x, v, [[r, h - 0.25], [r * 1.52, h + 0.24], [r * 0.73, h + 0.87]], 9);
}

export function palms(d, data, leaf, far, up, at, stop) {
  if (!far) data.pictures.push(leaf);
  for (const [seed, [x, v, height]] of trees.entries()) {
    const small = v < -70, z = up(x, v), base = z + (small ? 1.06 : -0.18), h = z + height;
    const r = small ? 0.138 : 0.187 + 0.036 * roll(x, v);
    if (far) d.turned("paint #715741", x, v, [[r, base], [r, h + 0.25]], 6);
    else {
      trunk(d, x, v, base, h, r, seed);
      if (!small) stop(Array.from({ length: 8 }, (_, i) => [x + r * cos(i * PI / 4), v + r * sin(i * PI / 4)]));
    }
    const n = far ? 9 : small ? 31 : 37;
    for (let i = 0; i < n; i++) {
      const a = 2.39996 * i + seed, c = cos(a), s = sin(a), top = i / n;
      const size = (small ? 0.64 : 1) * (0.92 + 0.19 * roll(i, seed));
      const reach = (3.2 - 1.97 * top ** 3) * size;
      const lift = (2.3 + 2.49 * top) * size, fall = ((small ? 2.41 : 4.58) - (small ? 1.57 : 3.5) * top) * size;
      const p = (t, e) => {
        const a = reach * (1.44 * t - 0.44 * t * t);
        const b = size * (e * (0.57 + 0.09 * sin(i)) + 0.24 * t * sin(i));
        const high = h + lift * t - fall * t * t - 0.24 * Math.abs(e) * size + e * size * 0.16 * cos(i);
        return [x + a * c - b * s, v + a * s + b * c, high];
      };
      if (far) {
        const q = (t, e) => { const [x, y, z] = p(t, e); return [x, z, -y]; };
        d.s.quad("planting #6a783e", q(0, 0), q(0.54, -1), q(1, 0), q(0.54, 1));
        continue;
      }
      const put = (t, e) => {
        const [x, v, h] = p(t, e);
        leaf.position.push(...data.put(...at(x, v), h - up(x, v)));
        leaf.uv.push(0.5 + 0.499 * e, 0.001 + 0.998 * t);
      };
      for (let j = 0; j < 6; j++) for (const e of [-1, 0]) {
        const u = j / 6, w = (j + 1) / 6;
        put(u, e); put(w, e); put(w, e + 1);
        put(w, e + 1); put(u, e + 1); put(u, e);
      }
    }
  }
}
