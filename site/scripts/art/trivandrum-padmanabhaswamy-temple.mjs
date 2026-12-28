// Sree Padmanabhaswamy Temple. The plans are from OpenStreetMap.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix } from "./tools.mjs";
import { bow, grow, lift, masonry, sides } from "./masonry.mjs";

const NAME = "padmanabhaswamy-temple";
const ORIGIN = [8.482781, 76.9444097];
const D = -2;
const CREAM = "stone #d8c49c";
const LIGHT = "stone #e5d3ac";
const WARM = "stone #c5ad84";
const RECESS = "stone #ae9876";
const GRANITE = "ashlar #8f7562";
const DARK_STONE = "ashlar #75665a";
const GREY = "stone #ad9f8f";
const STEP = "stone #938477";
const SHADOW = "stone #51493e";
const OPENING = "stone #413b34";
const LIME = "paint #ded6c6";
const TIMBER = "paint #554136";
const TILE = "tile #8e5240";
const TILE_LIGHT = "tile #a26650";
const TILE_DARK = "tile #744b3d";
const GOLD = "gold #b38a46";

const { PI, sin, cos, hypot, abs } = Math;
const plan = (points) => {
  const ring = points.map(([e, s]) => [e, -s]);
  const area = ring.reduce((sum, [x, n], i) => {
    const [a, b] = ring[(i + 1) % ring.length];
    return sum + x * b - n * a;
  }, 0);
  return area > 0 ? ring : ring.reverse();
};
const rectangle = (x0, x1, z0, z1) => plan([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
const at = ([x, z], y) => [x, y, z];
const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

// Stone posts and figures are cut in shallow relief on the tower.
function post(k, f, m, u, y, h, w, d, depth = 1) {
  const block = (a, b, width, out) => k.block(m, f, u - width / 2, u + width / 2, y + a * h, y + b * h, d, d + w * out * depth);
  block(0, 0.13, w * 1.30, 0.68);
  block(0.13, 0.83, w * 0.67, 0.48);
  block(0.83, 1, w * 1.28, 0.72);
}

function figure(k, f, u, y, h, d, pose, m = LIGHT) {
  const point = (x, a, z = 0) => f.at(u + x * h, y + a * h, d + z * h);
  const block = (a, b, w, out, x = 0) => k.block(m, f, u + (x - w / 2) * h, u + (x + w / 2) * h, y + a * h, y + b * h, d - 0.025, d + out * h);
  const limb = (a, b, w) => k.s.bar(m, point(...a), point(...b), w * h);
  const e = pose % 2 === 0 ? -1 : 1;
  const seated = pose % 5 === 2;
  if (h < 1.7) {
    const ankle = seated ? 0.23 : 0.12, knee = seated ? 0.29 : 0.15;
    const small = [[-ankle - 0.06, 0.04], [ankle + 0.06, 0.04], [knee, 0.23], [0.14, 0.41],
      [0.27, 0.62], [0.17, 0.75], [0.085, 0.79], [0.13, 0.88], [0.06, 0.97], [0, 1.02],
      [-0.10, 0.94], [-0.13, 0.87], [-0.075, 0.78], [-0.20, 0.70], [-0.26, pose % 3 === 0 ? 0.87 : 0.46],
      [-0.17, 0.52], [-0.12, 0.36], [-knee, 0.23]];
    const outline = small.map(([a, b]) => [u + e * a * h, y + b * h]);
    relief(k, f, m, e > 0 ? outline : outline.reverse(), -0.01, d + 0.15 * h);
    block(0.45, 0.68, 0.22, 0.21);
    return;
  }
  block(0, 0.09, seated ? 0.61 : 0.41, 0.23);
  block(seated ? 0.15 : 0.28, 0.55, 0.29, 0.24);
  block(0.52, 0.76, 0.36, 0.25);
  block(0.74, 0.81, 0.14, 0.19);
  const head = [[-0.10, 0.81], [0.10, 0.81], [0.135, 0.88], [0.10, 0.97], [0, 1.03], [-0.10, 0.97], [-0.135, 0.88]];
  k.slab(m, f, head.map(([x, a]) => [u + x * h, y + a * h]), d, d + 0.24 * h);
  for (const side of [-1, 1]) {
    const ankle = seated ? 0.26 : 0.088;
    const knee = seated ? 0.23 : 0.13;
    limb([side * 0.09, 0.43, 0.15], [side * knee, seated ? 0.19 : 0.27, 0.22], 0.12);
    limb([side * knee, seated ? 0.19 : 0.27, 0.22], [side * ankle, 0.07, 0.14], 0.09);
    const high = side === e && pose % 3 !== 0;
    limb([side * 0.15, 0.73, 0.14], [side * 0.25, high ? 0.68 : 0.51, 0.15], 0.086);
    limb([side * 0.25, high ? 0.68 : 0.51, 0.15], [side * (high ? 0.22 : 0.16), high ? 0.89 : 0.48, 0.22], 0.067);
  }
}

function relief(k, f, m, outline, base, out) {
  const face = outline.map(([u, y]) => f.at(u, y, out));
  for (const [i, j, l] of ShapeUtils.triangulateShape(outline.map((p) => new Vector2(...p)), [])) {
    const [a, b, c] = [outline[i], outline[j], outline[l]];
    const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    k.s.tri(m, face[i], face[turn > 0 ? j : l], face[turn > 0 ? l : j]);
  }
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    k.s.quad(m, f.at(...outline[i], base), f.at(...outline[j], base), face[j], face[i]);
  }
}

function rosette(k, f, u, y, r, d, m = LIGHT) {
  const sides = r < 0.26 ? 8 : 12;
  k.hoop(m, f, [u, y], [[r, d], [r * 0.65, d + r * 0.20]], sides);
  const tip = (a, radius, out) => f.at(u + cos(a) * radius, y + sin(a) * radius, out);
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4;
    k.s.tri(m, tip(a - 0.28, 0.59 * r, d + 0.04), tip(a + 0.28, 0.59 * r, d + 0.04), tip(a, 0.19 * r, d + 0.09));
  }
}

function archTrim(k, f, m, u, foot, spring, width, rise, d, band = 0.31) {
  const r = width / 2;
  for (let i = 0; i < 12; i++) {
    const [a, b, c, e] = [[r + band, i], [r + band, i + 1], [r, i + 1], [r, i]].map(([radius, t]) => {
      const [x, y] = bow(radius, rise + radius - r, t / 12);
      return f.at(u + x, spring + y, d);
    });
    k.s.quad(m, a, e, c, b);
  }
  for (const side of [-1, 1]) {
    const x = u + side * (r + band / 2);
    k.block(m, f, x - band / 2, x + band / 2, foot, spring, d - 0.09, d);
  }
}

function shrineBay(k, f, u, y, h, pitch, i, top) {
  const w = pitch * (i % 3 === 0 ? 0.89 : 0.79);
  const half = w / 2;
  const d = 0.16;
  k.block(WARM, f, u - half, u + half, y, y + h * 0.12, -0.015, d + 0.33);
  k.block(RECESS, f, u - half * 0.86, u + half * 0.86, y + h * 0.12, y + h * 0.61, -0.01, d * 0.17);
  for (const side of [-1, 1]) {
    post(k, f, CREAM, u + side * half * 0.78, y + h * 0.10, h * 0.53, pitch * 0.14, d - 0.05);
  }
  if (top && i % 4 === 0) {
    figure(k, f, u, y + h * 0.12, h * 0.68, d * 0.72, 2 + i);
  } else if (i % 3 === 1 || top) {
    for (const e of [-1, 1]) figure(k, f, u + e * w * 0.20, y + h * 0.13, h * (e === 1 ? 0.48 : 0.43), d * 0.63, i + e);
  } else {
    figure(k, f, u, y + h * 0.12, h * 0.48, d * 0.58, i);
  }
  const head = y + h * 0.63;
  k.block(LIGHT, f, u - half, u + half, head, head + h * 0.076, d * 0.3, d + 0.30);
  if (i % 3 === 0) {
    k.mould(CREAM, f, u - half * 0.94, u + half * 0.94, [[d + 0.31, head + h * 0.076], [d + 0.30, head + h * 0.125], [d + 0.22, head + h * 0.18], [d + 0.09, head + h * 0.22]]);
  } else {
    const a = half * 0.60, b = head + h * 0.068;
    const cap = [[-a, 0], [a, 0], [a * 0.89, 0.10], [a * 0.48, 0.18], [0, 0.235], [-a * 0.48, 0.18], [-a * 0.89, 0.10]];
    relief(k, f, CREAM, cap.map(([x, v]) => [u + x, b + h * v]), 0, d + 0.21);
    rosette(k, f, u, b + h * 0.114, Math.min(a * 0.57, h * 0.075), d + 0.218);
  }
  if (!top) {
    const foot = y + h * 0.02;
    k.mould(CREAM, f, u - half, u + half, [[d + 0.33, foot], [d + 0.39, foot + h * 0.045], [d + 0.39, foot + h * 0.075]]);
    for (const e of [-1, 1]) {
      const a = u + e * pitch * 0.464, w = pitch * 0.0345;
      k.block(LIGHT, f, a - w, a + w, y + h * 0.044, y + h * 0.404, 0, 0.17);
    }
  }
}

function crest(k, f, u, y, w, h, d) {
  const outline = [[-0.5, 0], [0.5, 0], [0.48, 0.37], [0.39, 0.59], [0.29, 0.69], [0.17, 0.73], [0.1, 0.87], [0.041, 0.90], [0, 1], [-0.041, 0.90], [-0.1, 0.87], [-0.17, 0.73], [-0.29, 0.69], [-0.39, 0.59], [-0.48, 0.37]];
  k.slab(CREAM, f, outline.map(([a, b]) => [u + a * w, y + b * h]), d - 0.3, d);
  k.slab(WARM, f, outline.map(([a, b]) => [u + a * w * 0.89, y + (b * 0.91 + 0.015) * h]), d - 0.01, d + 0.11);
  figure(k, f, u, y + h * 0.09, h * 0.55, d + 0.13, 2);
  rosette(k, f, u, y + h * 0.75, Math.min(w * 0.091, h * 0.095), d + 0.16);
  for (const e of [-1, 1]) {
    rosette(k, f, u + e * w * 0.20, y + h * 0.47, Math.min(w * 0.12, h * 0.125), d + 0.13);
    rosette(k, f, u + e * w * 0.33, y + h * 0.24, Math.min(w * 0.085, h * 0.105), d + 0.13);
    figure(k, f, u + e * w * 0.30, y + h * 0.02, h * 0.28, d + 0.12, e + 2);
  }
}

function gopuram() {
  const k = masonry();
  const x = 0.55, z = 1.6, floor = 1.91;
  const base = plan([[-3.57, -15.82], [10.4, -15.82], [10.4, 19.02], [-9.25, 19.02], [-9.25, -13.6], [-3.57, -13.6]]);
  const wallTop = 9.4, baseFaces = sides(base);
  for (const f of baseFaces) {
    const broad = f.long > 32;
    const east = f.out[0] > 0.9;
    const gate = broad ? (east ? -z - f.mid[1] : z + f.mid[1]) : 0;
    const opening = broad ? [{ u0: gate - 2.02, u1: gate + 2.02, y0: floor, y1: 7.12, arch: true, rise: 1.87, deep: 9.825, side: SHADOW, open: true }] : [];
    k.wall(GRANITE, f, -f.long / 2, f.long / 2, D, wallTop, 0, opening);
    const bands = [[0.10, 0.001], [0.28, 0.12], [1.36, 0.12], [1.58, 0.24], [1.83, 0.001]];
    k.mould(DARK_STONE, f, -f.long / 2, f.long / 2, bands.map(([y, d]) => [d, y]));
    for (const [low, high] of [[-0.1, 1.82], [2.02, 8.55]]) {
      const count = Math.max(1, Math.round(f.long / 2.25));
      for (let i = 0; i < count; i++) {
        const u = f.long * ((i + 0.5) / count - 0.5);
        if (broad && abs(u - gate) < 2.65) continue;
        if (low < 0) k.block(DARK_STONE, f, u - 0.42, u + 0.42, low, high, 0.003, 0.20);
        else {
          k.block(DARK_STONE, f, u - 0.75, u + 0.75, 5.75, 8.50, 0.002, 0.045);
          post(k, f, GRANITE, u, 2.05, 6.42, i % 3 === 0 ? 0.80 : 0.57, 0, 0.65);
        }
      }
    }
    if (broad) archTrim(k, f, GREY, gate, floor, 5.25, 4.04, 1.87, 0.11);
  }
  k.ledge(GRANITE, base, [[0, 8.48], [0.15, 8.62], [0.38, 8.70], [0.38, 8.92], [0.16, 9.15], [0.16, 9.40]]);
  k.lid(GRANITE, grow(base, 0.16), 9.4);
  k.s.box(STEP, 0.57, z, 19.72, 4.02, D, floor - 0.008);

  // Five carved galleries above the granite, under the seventh storey's crown.
  const tiers = [
    [9.38, 13.61, 33.97, 18.58, 2.08, 7],
    [13.61, 17.29, 32.14, 16.84, 1.88, 7],
    [17.29, 20.61, 30.45, 15.28, 1.66, 6],
    [20.61, 23.72, 28.86, 13.82, 1.51, 6],
    [23.72, 26.66, 27.56, 12.39, 1.40, 6],
  ];
  tiers.forEach(([y, y1, length, depth, open, bays], tier) => {
    const p = rectangle(x - depth / 2, x + depth / 2, z - length / 2, z + length / 2);
    const h = y1 - y, ledge = y + 0.43, head = y1 - 0.50;
    k.ledge(LIGHT, p, [[0, y], [0.26, y + 0.06], [0.42, y + 0.12], [0.42, y + 0.23], [0.30, y + 0.27], [0.25, y + 0.33], [0.06, ledge]]);
    k.ledge(CREAM, p, [[0.02, head - 0.12], [0.15, head - 0.04], [0.45, head + 0.09], [0.47, head + 0.22], [0.36, head + 0.31], [0.36, y1 - 0.04], [0.29, y1], [0, y1]]);
    k.lid(CREAM, p, y1);
    for (const f of sides(p)) {
      const broad = abs(f.out[0]) > 0.9;
      const a = ledge + 0.11, b = head - 0.11;
      const hole = {
        u0: -open / 2, u1: open / 2, y0: a, y1: b, deep: 1.40, side: SHADOW,
        fill: ({ u0, u1, y0, y1 }, recess) => k.pane(OPENING, f, u0, u1, y0, y1, recess),
      };
      k.wall(CREAM, f, -f.long / 2, f.long / 2, y, y1, 0, broad ? [hole] : []);
      if (broad) {
        k.block(WARM, f, -open / 2 - 0.39, open / 2 + 0.39, a - 0.16, a + 0.012, 0, 0.46);
        k.block(LIGHT, f, -open / 2 - 0.48, open / 2 + 0.48, b, b + 0.13, 0, 0.48);
        for (const e of [-1, 1]) {
          post(k, f, LIGHT, e * (open / 2 + 0.20), a + 0.01, b - a - 0.03, 0.32, 0.016, 1.32);
          figure(k, f, e * (open / 2 + 0.54), a + 0.11, (b - a) * 0.69, 0.06, tier + e, WARM);
        }
      }
      k.row(WARM, f, -f.long / 2 + 0.18, f.long / 2 - 0.18, 0.43, 0.16, head - 0.085, head + 0.09, 0.04, 0.26);
      const count = broad ? bays : (tier > 2 ? 5 : 7);
      const ends = f.long / 2 - 0.32, skip = broad ? open / 2 + 0.85 : 0;
      const spans = broad ? [[-ends, -skip], [skip, ends]] : [[-ends, ends]];
      for (const [from, to] of spans) {
        const pitch = (to - from) / count;
        for (let j = 0; j < count; j++) {
          const u = from + pitch * (j + 0.5);
          shrineBay(k, f, u, ledge, head - ledge, pitch, j + tier + (from > 0 ? 2 : 0), tier === 4);
        }
      }
      if (!broad) {
        const w = f.long * 0.16, b = ledge + (head - ledge) * 0.62;
        k.mould(LIGHT, f, -w, w, [[0.36, b], [0.54, b + 0.04], [0.54, b + 0.18], [0.42, b + 0.29], [0.36, b + 0.43]]);
        k.mould(CREAM, f, -w * 0.72, w * 0.72, [[0.34, b + 0.41], [0.52, b + 0.44], [0.52, b + 0.55], [0.34, b + 0.66]]);
        for (const e of [-1, 1]) {
          post(k, f, LIGHT, e * w * 0.78, ledge + 0.11, b - ledge - 0.11, 0.30, 0.18);
          rosette(k, f, e * w * 0.38, b + 0.30, 0.18, 0.47);
        }
      }
      for (let i = 0; i < Math.floor(f.long / 1.08); i++) {
        const u = (i + 0.5) * 1.08 - ends;
        k.s.tri(LIGHT, f.at(u - 0.15, y1 - 0.27, 0.40), f.at(u + 0.15, y1 - 0.27, 0.40), f.at(u, y1 - 0.10, 0.38));
      }
    }
  });

  // The long vaulted cap has a sculpted crest at each end and seven kalasams.
  const capLength = 26.4, capEnd = capLength / 2;
  const profile = [[-5.49, 26.65], [-5.87, 27.26], [-6.02, 28.13], [-5.86, 29.06], [-5.18, 29.97], [-4.02, 30.62], [-2.30, 31.18], [0, 31.42]];
  const barrel = [...profile, ...profile.slice(0, -1).reverse().map(([a, y]) => [-a, y])];
  const vault = ([a, y], e) => [x + a, y, z + e * capEnd];
  for (let i = 0; i < barrel.length - 1; i++) {
    k.s.quad(CREAM, vault(barrel[i], -1), vault(barrel[i], 1), vault(barrel[i + 1], 1), vault(barrel[i + 1], -1));
  }
  const capPlan = rectangle(x - 5.67, x + 5.67, z - capEnd, z + capEnd);
  k.ledge(LIGHT, capPlan, [[0.06, 26.59], [0.25, 26.65], [0.32, 26.80], [0.26, 27.02], [0.03, 27.22]]);
  for (const f of sides(capPlan)) {
    if (abs(f.out[0]) > 0.9) {
      k.mould(LIGHT, f, -capEnd, capEnd, [[-0.40, 29.64], [-0.09, 29.74], [0.13, 29.93], [0.13, 30.23], [-0.18, 30.36], [-0.90, 30.45]]);
      for (let i = -17; i <= 17; i++) {
        const u = i * 0.747;
        k.slab(LIGHT, f, [[u - 0.23, 30.24], [u - 0.20, 29.97], [u, 29.83], [u + 0.20, 29.97], [u + 0.23, 30.24]], 0.09, 0.22);
      }
      crest(k, f, 0, 26.96, 3.65, 3.40, 0.60);
      for (const e of [-1, 1]) {
        crest(k, f, e * 8.3, 26.95, 2.9, 2.45, 0.50);
        for (const u of [3.9, 5.35, 6.56, 10.41, 11.68]) rosette(k, f, e * u, 28.07, 0.30, 0.35);
        figure(k, f, e * 12.60, 24.14, 2.27, 0.49, 2);
        const curl = [[11.34, 30.19], [13.22, 30.19], [13.60, 30.82], [13.65, 31.55], [13.42, 32.15],
          [13.48, 32.58], [13.05, 32.62], [12.85, 32.17], [12.91, 31.73], [12.54, 31.09], [11.98, 30.56]];
        const silhouette = curl.map(([u, y]) => [e * u, 30.19 + (y - 30.19) * 0.82]);
        const horn = { at: (u, y, d) => f.at(u, y, mix(d, -0.75, (y - 30.19) / 3.0)) };
        k.slab(CREAM, horn, e > 0 ? silhouette : silhouette.reverse(), -1.71, -0.75);
        rosette(k, f, e * 13.15, 31.05, 0.29, -0.74);
      }
    } else {
      const outline = [[-6.0, 26.63], [6.0, 26.63], [6.12, 28.20], [5.85, 29.42], [5.15, 30.05], [4, 30.21], [2.52, 30.19], [1.34, 30.48], [0.76, 31.36], [0.42, 31.34], [0.25, 32.86], [-0.25, 32.86], [-0.42, 31.34], [-0.76, 31.36], [-1.34, 30.48], [-2.52, 30.19], [-4, 30.21], [-5.15, 30.05], [-5.85, 29.42], [-6.12, 28.20]];
      k.slab(CREAM, f, barrel, -0.18, 0.004);
      k.slab(CREAM, f, outline, -0.08, 0.14);
      crest(k, f, 0, 26.9, 4.15, 5.44, 0.48);
      for (const e of [-1, 1]) {
        crest(k, f, e * 4.05, 26.94, 3.52, 3.22, 0.36);
        k.hoop(LIGHT, f, [e * 2.29, 28.41], [[1.23, 0.27], [1.08, 0.39], [0.99, 0.31]], 15, 0.07, 0.80);
        rosette(k, f, e * 2.31, 28.46, 0.47, 0.33);
        for (const u of [0.77, 1.44]) rosette(k, f, e * u, 29.87, 0.31, 0.51);
        for (let j = 0; j < 7; j++) {
          const u = e * (2.25 + j * 0.45), y = 30.17 - Math.max(0, j - 3) * 0.09;
          k.slab(LIGHT, f, [[u - 0.12, y - 0.13], [u + 0.12, y - 0.13], [u + e * 0.16 + 0.09, y + 0.42], [u + e * 0.16 - 0.09, y + 0.55]], -0.10, 0.31);
        }
        figure(k, f, e * 4.6, 24.14, 2.53, 1.01, 2);
      }
    }
  }
  for (let i = -3; i <= 3; i++) {
    const n = -(z + i * 2.69);
    k.turned(CREAM, x, n, [[0.32, 31.33], [0.32, 31.58], [0.22, 31.72]], 12);
    k.turned(GOLD, x, n, [[0.16, 31.70], [0.18, 31.82], [0.32, 31.94], [0.39, 32.06], [0.37, 32.17], [0.24, 32.27], [0.13, 32.32], [0.13, 32.58], [0.21, 32.64], [0.14, 32.73], [0.10, 32.89], [0.025, 33.0]], 12);
  }

  // The shallow entrance shelter and stair are on the east side.
  const front = sides(rectangle(9.8, 13.1, z - 10.9, z + 10.9)).find((f) => f.out[0] > 0.9);
  for (const e of [-1, 1]) {
    const u = e * 6.48;
    k.block(LIME, front, u - 4.35, u + 4.35, floor, 7.28, -3.32, 0);
    for (let j = 0; j < 2; j++) {
      const q = u + (j - 0.5) * 2.04;
      k.block(DARK_STONE, front, q - 0.81, q + 0.81, 4.2, 5.88, -0.025, 0.025);
      for (let a = -2; a <= 2; a++) k.block(TIMBER, front, q + a * 0.25 - 0.023, q + a * 0.25 + 0.023, 4.2, 5.88, 0.02, 0.075);
    }
    post(k, front, GRANITE, e * 3.03, floor, 6.26, 0.86, -0.18, 1.28);
    post(k, front, GRANITE, e * 9.96, floor, 5.53, 0.70, -0.11, 1.06);
  }
  const entry = { u0: -2.02, u1: 2.02, y0: floor, y1: 7.12, arch: true, rise: 1.87, deep: 0.6, open: true, side: SHADOW };
  k.wall(DARK_STONE, front, -2.53, 2.53, floor - 0.03, 7.49, -1.11, [entry]);
  archTrim(k, front, GREY, 0, floor, 5.25, 4.04, 1.87, -1.06, 0.39);
  k.block(DARK_STONE, front, -3.42, 3.42, 7.48, 8.43, -3.38, 0.31);
  k.block(GRANITE, front, -3.54, 3.54, 8.38, 8.69, -3.51, 0.43);
  crest(k, front, 0, 8.67, 6.44, 3.79, 0.43);
  for (const e of [-1, 1]) {
    const a = e * 10.97, b = e * 3.54;
    const p = [[13.23, 7.27, z + a], [13.23, 7.27, z + b], [10.30, 8.35, z + b], [10.30, 7.90, z + a]];
    upward(k.s, CREAM, ...p);
    k.block(GREY, front, Math.min(a, b), Math.max(a, b), 7.1, 7.29, -0.08, 0.15);
  }
  k.s.box(STEP, 12.0, 3.54, 3.45, 21.66, D, floor);
  const steps = 12, run = 0.46, start = 13.725, half = 10.83;
  const stair = (x, y, side) => [x, y, 3.54 + side * half];
  const riser = (x, a, b) => k.s.quad(STEP, stair(x, a, 1), stair(x, a, -1), stair(x, b, -1), stair(x, b, 1));
  for (let i = 0; i < steps; i++) {
    const x0 = start + i * run, x1 = x0 + run, y = floor * (steps - i - 1) / steps, y1 = floor * (steps - i) / steps;
    riser(x0, y, y1);
    upward(k.s, GREY, stair(x0, y, -1), stair(x0, y, 1), stair(x1, y, 1), stair(x1, y, -1));
    for (const e of [-1, 1]) {
      const p = [stair(x0, D, e), stair(x1, D, e), stair(x1, y, e), stair(x0, y, e)];
      k.s.quad(GRANITE, ...(e > 0 ? p : p.reverse()));
    }
  }
  k.ledge(STEP, rectangle(19.245, 47.53, -7.29, 14.38), [[0, -0.64], [0, 0.012]]);
  k.lid(STEP, rectangle(19.245, 47.53, -7.29, 14.38), 0.012);
  k.turn(0.97);
  return k.s;
}

function upward(s, m, a, b, c, d) {
  const face = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  const p = face >= 0 ? [a, b, c, d] : [d, c, b, a];
  for (const [v, w, x] of [[p[0], p[1], p[2]], [p[0], p[2], p[3]]]) {
    const j = (w[2] - v[2]) * (x[0] - v[0]) - (w[0] - v[0]) * (x[2] - v[2]);
    if (abs(j) > 1e-7) s.tri(m, v, w, x);
  }
}

function tileSlope(k, a, b, c, d) {
  const across = Math.max(hypot(...c.map((v, i) => v - b[i])), hypot(...d.map((v, i) => v - a[i])));
  const rows = Math.max(1, Math.round(across / 0.51));
  const span = hypot(b[0] - a[0], b[2] - a[2]);
  const stripes = Math.max(1, Math.round(span / 13.0));
  for (let i = 0; i < rows; i++) {
    const v0 = i / rows, v1 = (i + 1) / rows;
    const p = between(a, d, v0), q = between(b, c, v0);
    const r = between(a, d, v1), s = between(b, c, v1);
    for (let j = 0; j < stripes; j++) {
      const t0 = j / stripes, t1 = (j + 1) / stripes;
      const tone = (i * 3 + j * 7) % 19;
      upward(k.s, tone < 2 ? TILE_DARK : tone < 5 ? TILE_LIGHT : TILE,
        between(p, q, t0), between(p, q, t1), between(r, s, t1), between(r, s, t0));
    }
    if (i === 0 || i % 2 === 0) continue;
    const t = Math.min(1, v0 + 0.045 / across);
    const lip = (v) => [v[0], v[1] + 0.023, v[2]];
    upward(k.s, TILE_DARK, lip(p), lip(q), lip(between(b, c, t)), lip(between(a, d, t)));
  }
}

function roof(k, points, y0, y1, hip = 0.24) {
  const [a, b, c, d] = points;
  const ends = [between(a, d, 0.5), between(b, c, 0.5)];
  const p = at(between(...ends, hip), y1), q = at(between(...ends, 1 - hip), y1);
  tileSlope(k, at(a, y0), at(b, y0), q, p);
  tileSlope(k, at(c, y0), at(d, y0), p, q);
  tileSlope(k, at(d, y0), at(a, y0), p, p);
  tileSlope(k, at(b, y0), at(c, y0), q, q);
  for (let i = 0; i < points.length; i++) {
    k.s.bar(TIMBER, at(points[i], y0 - 0.10), at(points[(i + 1) % points.length], y0 - 0.10), 0.16, 0.18);
  }
  if (hypot(p[0] - q[0], p[2] - q[2]) > 0.1) k.s.bar(TILE_LIGHT, p, q, 0.14);
}

function stonework(k, f, m, h, lower = 0, place = 0) {
  const count = Math.ceil((h - lower) / 0.94), hRow = (h - lower) / count;
  const length = f.long - 0.10;
  for (let i = 0; i < count; i++) {
    let u = -length / 2;
    let j = 0;
    while (u < length / 2 - 0.16) {
      const w = 1.35 + 1.03 * ((i * 7 + j * 11) % 19) / 18;
      const next = Math.min(length / 2, u + (j === 0 && i % 2 ? w * 0.53 : w));
      const tone = (i * 11 + j * 23) % 31;
      k.pane(tone < 3 ? GREY : tone < 8 ? DARK_STONE : m, f, u + 0.011, next - 0.014, lower + i * hRow + 0.008, lower + (i + 1) * hRow - 0.010, place + 0.015 + 0.018 * (tone % 3));
      u = next;
      j++;
    }
  }
}

function range(k, points, eave, ridge, { wall = GRANITE, hip = 0.23, blocks = false, timber = false } = {}) {
  const p = plan(points);
  const under = grow(p, -0.22);
  for (const f of sides(under)) {
    k.pane(wall, f, -f.long / 2, f.long / 2, D, eave - 0.10, 0);
    if (blocks && f.long > 2) stonework(k, f, GRANITE, eave - 0.22);
    if (wall === LIME && f.long > 8) {
      const count = Math.max(1, Math.floor(f.long / 4.38));
      for (let i = 0; i < count; i++) {
        const u = f.long * ((i + 0.5) / count - 0.5);
        const y = (i % 4 === 2) ? 0.34 : 1.55;
        k.block(TIMBER, f, u - 0.49, u + 0.49, y, y + 1.10, -0.01, 0.039);
        k.block(DARK_STONE, f, u - 0.035, u + 0.035, y + 0.09, y + 1.03, 0.03, 0.07);
      }
    }
    if (timber && f.long > 5) {
      k.block(TIMBER, f, -f.long / 2, f.long / 2, eave - 0.8, eave - 0.1, -0.07, 0.05);
      k.row(DARK_STONE, f, -f.long / 2 + 0.32, f.long / 2 - 0.32, 2.8, 0.11, eave - 1.43, eave - 0.12, -0.06, 0.14);
    }
  }
  k.lid(TIMBER, p, eave - 0.10, true);
  roof(k, points, eave, ridge, hip);
}

function compoundWall(k, points, h = 5.6) {
  const p = plan(points);
  for (const f of sides(p)) {
    k.pane(DARK_STONE, f, -f.long / 2, f.long / 2, D, h - 0.19, 0);
    if (f.long > 3) stonework(k, f, GRANITE, h - 0.20);
  }
  k.ledge(DARK_STONE, p, [[0, h - 0.20], [0.072, h - 0.17], [0.072, h], [0.035, h + 0.045]]);
  k.lid(DARK_STONE, grow(p, 0.035), h + 0.045);
}

function corridorPost(k, f, u, y, h, w) {
  const [x, , z] = f.at(u, y, 0);
  k.square(GREY, x, -z, [[w * 0.55, y - 0.08], [w * 0.55, y + 0.18], [w * 0.33, y + 0.28],
    [w * 0.30, y + h - 0.29], [w * 0.52, y + h - 0.18], [w * 0.52, y + h]]);
}

function veranda(k, outer, inner, eave, ridge, closedOuter) {
  const top = outer.map((p, i) => between(p, inner[i], 0.5));
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    tileSlope(k, at(outer[i], eave), at(outer[j], eave), at(top[j], ridge), at(top[i], ridge));
    tileSlope(k, at(inner[j], eave), at(inner[i], eave), at(top[i], ridge), at(top[j], ridge));
    k.s.quad(TIMBER, at(outer[i], eave - 0.08), at(outer[j], eave - 0.08), at(inner[j], eave - 0.08), at(inner[i], eave - 0.08));
    k.s.bar(TILE_LIGHT, at(top[i], ridge), at(top[j], ridge), 0.13);
    for (const [a, b] of [[outer[i], outer[j]], [inner[i], inner[j]]]) {
      k.s.bar(TIMBER, at(a, eave - 0.12), at(b, eave - 0.12), 0.15, 0.20);
    }
  }
  // The corridor stays open on the courtyard side.
  const eavePlan = plan(inner);
  k.ledge(DARK_STONE, eavePlan, [[0, 0.0], [0, 0.21], [0.13, 0.34], [0.46, 0.34]]);
  const columnPlan = grow(eavePlan, 0.55);
  for (const f of sides(columnPlan)) {
    if (f.long < 3) continue;
    const count = Math.max(1, Math.round(f.long / (closedOuter ? 3.07 : 3.0)));
    for (let i = 0; i < count; i++) {
      const u = f.long * ((i + 0.5) / count - 0.5);
      corridorPost(k, f, u, 0.34, eave - 0.54, 0.43);
    }
  }
  const outside = grow(plan(outer), -0.19);
  for (const f of sides(outside)) {
    if (closedOuter) {
      const gate = f.out[0] > 0.8 ? [{ u0: -2.55, u1: 2.55, y0: 0.12, y1: eave - 0.45, open: true, deep: 0.75, side: TIMBER }] : [];
      k.wall(GRANITE, f, -f.long / 2, f.long / 2, D, eave - 0.16, 0, gate);
      if (gate.length === 0) stonework(k, f, GRANITE, eave - 0.28);
    } else {
      const count = Math.max(4, Math.round(f.long / 3.27));
      for (let i = 0; i < count; i++) {
        const u = f.long * ((i + 0.5) / count - 0.5);
        if (abs(u) < 2.31) continue;
        corridorPost(k, f, u, 0.12, eave - 0.32, 0.51);
      }
      k.block(TIMBER, f, -f.long / 2, f.long / 2, eave - 0.38, eave - 0.12, -0.10, 0.10);
    }
  }
}

function keralaGate(k, x, z, w, depth, ratio, bearing) {
  const g = masonry();
  const eave = 3.75 * ratio, beam = 5.63 * ratio, lower = 0.28;
  const corners = (a, b) => [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]];
  const p = rectangle(-w / 2 + 0.33, w / 2 - 0.33, -depth / 2 + 0.28, depth / 2 - 0.28);
  const gap = 1.28 * ratio;
  for (const f of sides(p)) {
    if (abs(f.out[1]) > 0.9) {
      g.wall(LIME, f, -f.long / 2, f.long / 2, D, eave - 0.06, 0,
        [{ u0: -gap, u1: gap, y0: lower, y1: eave - 0.11, deep: depth / 2 - 0.28, open: true, side: TIMBER }]);
      for (const e of [-1, 1]) {
        post(g, f, GRANITE, e * (gap + 0.31), lower, eave - lower - 0.10, 0.54, 0, 1.35);
        const u = e * (gap + (f.long / 2 - gap) * 0.54);
        g.block(TIMBER, f, u - 0.58, u + 0.58, 1.15, 2.70 * ratio, -0.01, 0.07);
        for (let j = 0; j < 5; j++) g.block(DARK_STONE, f, u - 0.57, u + 0.57, 1.22 + j * 0.19, 1.28 + j * 0.19, 0.07, 0.11);
      }
    } else {
      g.pane(GRANITE, f, -f.long / 2, f.long / 2, D, eave - 0.065, 0);
      stonework(g, f, GRANITE, eave - 0.1);
    }
  }
  g.lid(STEP, p, lower - 0.011);
  roof(g, corners(w, depth), eave, beam, 0.23);
  const upper = rectangle(-w * 0.38, w * 0.38, -depth * 0.32, depth * 0.32);
  for (const f of sides(upper)) {
    g.pane(TIMBER, f, -f.long / 2, f.long / 2, eave + 0.18, beam + 0.76 * ratio, 0);
    g.row(GRANITE, f, -f.long / 2 + 0.12, f.long / 2 - 0.12, 0.50, 0.075, eave + 0.24, beam + 0.72 * ratio, 0, 0.086);
  }
  roof(g, corners(w + 0.36, depth * 0.92), beam + 0.77 * ratio, beam + 3.10 * ratio, 0.22);
  for (const e of [-1, 1]) {
    const v = e * depth * 0.466;
    const a = [-w * 0.24, beam + 0.75 * ratio, v], b = [w * 0.24, beam + 0.75 * ratio, v];
    const c = [0, beam + 2.70 * ratio, v * 0.99], back = [0, beam + 2.73 * ratio, v * 0.20];
    g.s.tri(TIMBER, ...(e < 0 ? [b, a, c] : [a, b, c]));
    upward(g.s, TILE_LIGHT, a, c, back, between(a, back, 0.63));
    upward(g.s, TILE_LIGHT, b, c, back, between(b, back, 0.63));
    for (const p of [a, b]) g.s.bar(GREY, p, c, 0.12);
  }
  g.turn(bearing);
  g.move(x, 0, z);
  append(k.s, g.s);
}

function compound() {
  const k = masonry();
  // r19399687, the ring of tiled roofs and the four covered approaches.
  veranda(k, [[-144.89, -45.33], [-13.89, -46.90], [-12.68, 53.57], [-143.68, 55.14]],
    [[-135.24, -37.29], [-22.92, -38.59], [-21.95, 44.34], [-134.27, 45.65]], 4.67, 7.48, false);
  keralaGate(k, -88.94, -57.21, 8.00, 16.31, 0.94, 0.68);
  keralaGate(k, -89.00, 63.40, 7.17, 18.21, 0.93, 0.68);
  keralaGate(k, -148.77, 3.82, 8.31, 9.32, 0.80, 90.68);
  range(k, [[-22.78, -9.30], [-9.42, -9.50], [-9.02, 14.28], [-22.49, 14.42]], 5.12, 7.77, { hip: 0.12, timber: true });

  // r19399686, the low main range with an open court.
  veranda(k, [[-107.77, -17.77], [-40.97, -18.28], [-40.22, 23.87], [-68.3, 24.09], [-71.2, 24.11], [-107.44, 24.39]],
    [[-96.61, -9.01], [-52.36, -9.34], [-52.19, 13.06], [-69.46, 13.19], [-69.44, 16.38], [-96.42, 16.59]], 5.68, 9.3, true);
  range(k, [[-40.95, -1.15], [-33.33, -1.20], [-33.25, 7.77], [-40.34, 7.83]], 4.55, 6.17, { timber: true });
  // w1418121378 and the long outer ranges.
  range(k, [[-36.62, 8.91], [-22.37, 8.83], [-21.95, 44.34], [-36.41, 44.51]], 4.03, 6.52, { wall: LIME, timber: true });
  range(k, [[-0.39, 19.02], [6.28, 18.90], [7.49, 75.33], [0.97, 74.88]], 5.21, 7.23, { wall: LIME, timber: true, hip: 0.06 });
  range(k, [[-154.61, 68.04], [-102.48, 67.42], [-102.37, 76.94], [-154.48, 77.58]], 4.96, 7.62, { blocks: true, hip: 0.09 });
  range(k, [[-81.77, -71.60], [1.51, -73.16], [1.88, -61.75], [-81.68, -61.12]], 5.55, 8.86, { blocks: true, hip: 0.075 });
  range(k, [[-12.74, -62.16], [1.88, -61.75], [2.55, -39.15], [-12.16, -38.91]], 5.2, 8.58, { blocks: true });
  range(k, [[-6.17, -39.05], [2.55, -39.15], [3.27, -15.89], [-6.17, -15.76]], 5.3, 7.86, { blocks: true, hip: 0.14 });
  range(k, [[-161.74, -70.35], [-94.65, -71.17], [-94.59, -64.25], [-161.65, -63.44]], 4.57, 6.36, { blocks: true, hip: 0.05 });
  range(k, [[-83.31, -60.17], [-39.75, -60.71], [-39.60, -49.82], [-83.18, -49.28]], 4.85, 7.18, { wall: LIME, timber: true, hip: 0.11 });

  // w1418121387, w1418121390 and w1418121391, the stone boundary.
  compoundWall(k, [[-82.61, 78.56], [0.70, 77.40], [2.04, 77.53], [2.01, 75.69], [-12.74, 75.86], [-82.63, 76.71]], 5.05);
  compoundWall(k, [[-95.35, 78.70], [-161.44, 79.50], [-162.24, 13.37], [-160.73, 13.35], [-159.96, 77.63], [-95.37, 76.87]], 5.18);
  compoundWall(k, [[-160.95, -5.11], [-161.74, -70.35], [-163.25, -70.34], [-162.47, -5.09]], 5.19);
  // The three modest padippuras break the boundary walls.
  keralaGate(k, -161.86, 2.01, 20.69, 6.90, 1.08, 90.68);
  keralaGate(k, -89.02, -69.22, 9.68, 7.38, 1.02, 0.68);
  keralaGate(k, -88.95, 76.34, 12.05, 5.22, 1.02, 0.68);
  return k.s;
}

function append(target, source) {
  for (const [material, coordinates] of source.sets) {
    const other = target.sets.get(material);
    target.sets.set(material, other ? other.concat(coordinates) : coordinates);
  }
}

const [out] = process.argv.slice(2);
if (!out) {
  console.error(`Usage: node site/scripts/art/trivandrum-${NAME}.mjs OUT_FOLDER`);
  process.exit(1);
}
const temple = gopuram();
append(temple, compound());
const bytes = glb(temple);
const triangles = [...temple.sets.values()].reduce((n, points) => n + points.length / 9, 0);
mkdirSync(out, { recursive: true });
writeFileSync(join(out, `${NAME}.glb`), bytes);
console.log(`${NAME}: ${bytes.length} bytes, ${triangles} triangles, origin [${ORIGIN.join(", ")}]`);
