// Napier Museum, drawn from the OpenStreetMap footprint, Commons photos and the INTACH study.
// Run with: node site/scripts/art/trivandrum-napier-museum.mjs OUT_FOLDER
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bow, masonry, sides } from "./masonry.mjs";
import { cross, dot, glb, mix, plus, rect, shape, sub, unit } from "./tools.mjs";

const { abs, ceil, cos, hypot, max, min, PI, sin } = Math;
const origin = [8.50893243, 76.95514726];
const turn = 37.7;

// The long axis points 52.3 degrees. Local negative z is the main entrance.
const outline = [
  [-30.98, -10.45], [-8.35, -10.44], [-8.24, -13.88], [5.61, -13.90],
  [6.06, -10.04], [31.54, -10.04], [31.66, -5.08], [36.36, -5.01],
  [36.37, 3.03], [31.77, 3.26], [31.50, 9.87], [7.56, 10.29],
  [7.44, 12.91], [-7.65, 12.96], [-7.66, 10.41], [-31.31, 10.22],
  [-31.62, 6.18], [-34.31, 5.86], [-34.42, -3.05], [-31.33, -3.09],
];
const C = {
  red: "brick #ad4f3d", band: "brick #c46350", pink: "brick #d4978b",
  blue: "paint #647e89", cream: "stone #e0cdb0", gold: "paint #bc9154",
  base: "ashlar #877d70", dark: "paint #392921", wood: "paint #694231",
  cut: "paint #916247", infill: "paint #252b29", glass: "glass #566268",
  tile: "tile #8e5845", lightTile: "tile #9b614d", deepTile: "tile #754537",
};
const k = masonry(), s = k.s;
const plan = (x, z, w, d) => rect(x, z, w, d, 0).map(([a, , b]) => [a, -b]);
const boxSides = (x, z, w, d) => sides(plan(x, z, w, d));
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

function prism(mat, from, to, w, h = w) {
  const part = shape();
  part.bar(mat, from, to, w, h);
  // The shared bar tool winds inward. Reverse each triangle for this model.
  const p = part.sets.get(mat);
  for (let i = 0; i < p.length; i += 9) {
    s.tri(mat, p.slice(i, i + 3), p.slice(i + 6, i + 9), p.slice(i + 3, i + 6));
  }
}

function strip(mat, f, a, b, low, high, depth = 0.025) {
  k.pane(mat, f, a, b, low, high, depth);
}

function crossTile(f, u, y, r) {
  const d = r / 3, p = 0.052;
  strip(C.blue, f, u - d, u + d, y - r, y + r, p);
  strip(C.blue, f, u - r, u - d, y - d, y + d, p);
  strip(C.blue, f, u + d, u + r, y - d, y + d, p);
  strip(C.band, f, u - d * 0.63, u + d * 0.63, y - d * 0.63, y + d * 0.63, p + 0.009);
}

function ornament(f, a, b, y, r, pitch) {
  const count = max(1, Math.round((b - a) / pitch));
  for (let i = 0; i < count; i++) {
    crossTile(f, mix(a, b, (i + 0.5) / count), y, min(r, (b - a) / count * 0.32));
  }
}

function bands(f, a, b, low, high, rows, frieze = false) {
  const step = (high - low) / rows;
  for (let i = 0; i < rows; i++) {
    const y = low + i * step;
    strip(C.band, f, a, b, y + 0.045, y + step - 0.045);
    strip(C.pink, f, a + 0.16, b - 0.16, y + step * 0.20, y + step * 0.79, 0.037);
    ornament(f, a + 0.18, b - 0.18, y + step / 2, min(0.23, step * 0.24), frieze ? 0.64 : 1.03);
  }
}

function lattice(f, u0, u1, y0, y1, out, cream) {
  const pitch = cream ? 0.20 : 0.35;
  const nx = max(2, ceil((u1 - u0) / pitch)), ny = max(2, ceil((y1 - y0) / pitch));
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = mix(u0, u1, (i + (j % 2 ? 0.74 : 0.48)) / nx);
      const y = mix(y0, y1, (j + 0.51) / ny);
      const r = cream ? 0.055 : 0.040;
      s.quad(cream ? C.infill : C.cut, f.at(x, y - r, out), f.at(x + r, y, out),
        f.at(x, y + r, out), f.at(x - r, y, out));
    }
  }
}

function frame(f, u, w, low, top, trim = C.cream, d = 0.11) {
  const a = u - w / 2, b = u + w / 2;
  k.block(trim, f, a - 0.11, a + 0.065, low - 0.07, top + 0.07, d - 0.08, d);
  k.block(trim, f, b - 0.065, b + 0.11, low - 0.07, top + 0.07, d - 0.08, d);
  k.block(trim, f, a + 0.065, b - 0.065, top - 0.07, top + 0.08, d - 0.08, d);
  k.block(trim, f, a + 0.065, b - 0.065, low - 0.08, low + 0.06, d - 0.08, d);
}

function grille(f, u, w, low, top, out, cream = false) {
  const a = u - w / 2, b = u + w / 2;
  strip(cream ? C.cream : C.infill, f, a, b, low, top, out);
  lattice(f, a, b, low, top, out + 0.008, cream);
}

function recess(u, w, y0, y1, options = {}) {
  return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.24, side: C.wood, ...options };
}

function opening(f, hole, fill = C.infill) {
  strip(fill, f, hole.u0, hole.u1, hole.y0, hole.y1, -hole.deep + 0.015);
}

function cusped(r, rise, t) {
  const [x, y] = bow(r, rise, t);
  const scallop = 1 - 0.36 * sin(5 * PI * t) ** 2 * sin(PI * t) ** 0.54;
  return [x * scallop, y * (0.94 + scallop * 0.06)];
}

function archTrim(f, u, w, sill, spring, rise, wide, fine = false) {
  const r = w / 2;
  const n = fine ? 10 : 24, front = fine ? 0.08 : 0.26;
  const lower = i => cusped(r, rise, i / n);
  const upper = i => bow(r + wide, rise + wide, i / n);
  for (let i = 0; i < n; i++) {
    const [a, b] = lower(i), [c, d] = lower(i + 1);
    const [e, g] = upper(i + 1), [j, l] = upper(i);
    s.quad(fine ? C.cut : C.cream, f.at(u + a, spring + b, front), f.at(u + c, spring + d, front),
      f.at(u + e, spring + g, front), f.at(u + j, spring + l, front));
    if (!fine) s.quad(C.gold, f.at(u + a, spring + b, 0), f.at(u + c, spring + d, 0),
      f.at(u + c, spring + d, front), f.at(u + a, spring + b, front));
  }
  for (const sign of [-1, 1]) {
    const x = u + sign * (r + wide / 2);
    if (fine) strip(C.cut, f, x - wide / 2, x + wide / 2, sill, spring, front);
    else k.block(C.cream, f, x - wide / 2, x + wide / 2, sill, spring, 0.08, front);
  }
}

function groundCourses(f, low, high) {
  const a = -f.long / 2, b = -a;
  k.block(C.base, f, a, b, low, high, -0.14, 0.11);
  k.mould(C.cream, f, a, b, [[0.12, max(low + 0.01, high - 0.22)], [0.19, max(low + 0.025, high - 0.14)], [0.19, high], [0, high + 0.09]]);
}

function cornice(f, y, mat = C.cream) {
  const a = -f.long / 2, b = -a;
  k.mould(mat, f, a, b, [[0.035, y - 0.14], [0.16, y - 0.10], [0.21, y],
    [0.21, y + 0.10], [0.03, y + 0.16]]);
}

function braces(f, y, reach, pitch = 0.56) {
  const n = max(2, Math.round(f.long / pitch));
  for (let i = 0; i < n; i++) {
    const u = f.long * ((i + 0.5) / n - 0.5);
    prism(C.wood, f.at(u, y - 0.64, 0.036), f.at(u, y - 0.13, reach * 0.70), 0.103);
    prism(C.cut, f.at(u, y - 0.14, 0.02), f.at(u, y + 0.095, reach * 0.93), 0.076);
  }
}

function roofFace(a, b, c, d) {
  const normal = unit(cross(sub(b, a), sub(d, a)));
  const flip = normal[1] < 0;
  const panel = (m, p, q, r, t) => {
    if (hypot(...sub(q, p)) > 0.00001 && hypot(...sub(r, p)) > 0.00001) {
      s.tri(m, p, ...(flip ? [r, q] : [q, r]));
    }
    if (hypot(...sub(t, p)) > 0.00001 && hypot(...sub(t, r)) > 0.00001) {
      s.tri(m, p, ...(flip ? [t, r] : [r, t]));
    }
  };
  panel(C.deepTile, a, b, c, d);
  const length = (hypot(...sub(d, a)) + hypot(...sub(c, b))) / 2;
  const rows = max(2, Math.round(length / 0.39));
  const at = (x, y) => blend(blend(a, b, x), blend(d, c, x), y);
  const out = flip ? -1 : 1;
  for (let row = 0; row < rows; row++) {
    const lo = (row + 0.03) / rows, hi = (row + 0.986) / rows;
    const count = max(1, Math.round(hypot(...sub(at(1, lo), at(0, lo))) / 0.56));
    const cuts = [0, ...Array.from({ length: count - 1 }, (_, i) => (i + (row % 2 ? 1.32 : 0.83)) / count), 1];
    for (let i = 0; i < cuts.length - 1; i++) {
      const u0 = mix(cuts[i], cuts[i + 1], 0.019), u1 = mix(cuts[i], cuts[i + 1], 0.984);
      panel((i * 7 + row * 13) % 17 < 4 ? C.lightTile : C.tile,
        plus(at(u0, lo), normal, 0.045 * out), plus(at(u1, lo), normal, 0.045 * out),
        plus(at(u1, hi), normal, 0.022 * out), plus(at(u0, hi), normal, 0.022 * out));
    }
  }
}

function eaves(a, b, depth = 0.20) {
  const down = p => plus(p, [0, -depth, 0]);
  s.quad(C.wood, b, a, down(a), down(b));
  prism(C.lightTile, a, b, 0.075);
  const n = max(1, Math.round(hypot(...sub(a, b)) / 0.33));
  const out = unit(cross([0, 1, 0], sub(b, a)));
  for (let i = 0; i < n; i++) {
    const p = plus(blend(a, b, (i + 0.39) / n), out, 0.013);
    const q = plus(blend(a, b, (i + 0.61) / n), out, 0.013);
    const lower = plus(blend(p, q, 0.5), [0, -depth + 0.020, 0]);
    s.tri(C.cut, plus(q, [0, -0.042, 0]), plus(p, [0, -0.042, 0]), lower);
  }
}

function hip(x, z, w, d, low, high, { ridge = "z", inset = 0, ridgeHalf } = {}) {
  const base = rect(x, z, w, d, low);
  const raised = rect(x, z, w - 0.86, d - 0.86, low + min(0.28, (high - low) * 0.35));
  const half = ridgeHalf ?? max(0.12, ((ridge === "z" ? d - w : w - d) / 2) + 0.18);
  const top = inset ? rect(x, z, w - inset * 2, d - inset * 2, high)
    : ridge === "z" ? [[x, high, z + half], [x, high, z + half], [x, high, z - half], [x, high, z - half]]
    : [[x - half, high, z], [x + half, high, z], [x + half, high, z], [x - half, high, z]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    roofFace(base[i], base[j], raised[j], raised[i]);
    roofFace(raised[i], raised[j], top[j], top[i]);
    eaves(base[i], base[j]);
    const a = plus(base[i], [0, -0.19, 0]), b = plus(base[j], [0, -0.19, 0]);
    s.tri(C.dark, a, [x, low - 0.19, z], b);
    prism(C.lightTile, raised[i], top[i], 0.09);
  }
  if (!inset) prism(C.lightTile, top[0], top[2], 0.14);
}

function frontAt(x, z, along, sign) {
  if (along === "z") return { at: (u, y, d = 0) => [x + u * sign, y, z + d * sign] };
  return { at: (u, y, d = 0) => [x + d * sign, y, z - u * sign] };
}

function finial(p) {
  k.turned(C.cut, p[0], -p[2], [[0.12, p[1] - 0.025], [0.09, p[1] + 0.10],
    [0.045, p[1] + 0.21], [0.012, p[1] + 0.40]], 6);
}

function dormer(f, half, base, peak, depth, sink, skirt = 0.22, tall = false, drop = 0.38) {
  const y0 = base - skirt, span = half + 0.13;
  const profile = [[-half, y0], [half, y0], [half, base], [0, peak - 0.12], [-half, base]];
  k.slab(C.dark, f, profile, -0.10, 0.02);
  const eave = sign => f.at(sign * span, base - 0.03, 0.18);
  const front = f.at(0, peak, 0.20), back = f.at(0, peak - drop, -depth);
  for (const sign of [-1, 1]) {
    const a = eave(sign), b = f.at(sign * (half + 0.04), base - sink, -depth);
    roofFace(a, b, back, front);
    prism(C.dark, a, front, 0.15);
    prism(C.cut, plus(a, [0, -0.09, 0]), plus(front, [0, -0.09, 0]), 0.075);
    const cheek = [f.at(sign * half, y0 - sink, -0.04), f.at(sign * half, base - 0.08, -0.04),
      f.at(sign * half, base - sink - 0.06, -depth), f.at(sign * half, y0 - sink, -depth)];
    const normal = cross(sub(cheek[1], cheek[0]), sub(cheek[2], cheek[0]));
    const outward = sub(f.at(sign * half, 0), f.at(0, 0));
    s.quad(C.wood, ...(dot(normal, outward) > 0 ? cheek : cheek.reverse()));
    const n = max(5, Math.round(half / 0.16));
    for (let i = 0; i < n; i++) {
      const p = blend(a, front, (i + 0.44) / n);
      prism(C.cut, plus(p, [0, -0.18, 0]), plus(p, [0, -0.095, 0]), 0.058);
    }
  }
  finial(front);
  const rise = peak - base;
  const rows = max(2, Math.round((rise + skirt) / 0.35));
  for (let j = 0; j < rows; j++) {
    const y = mix(y0 + 0.10, peak - 0.23, (j + 0.5) / rows);
    const room = half * min(0.94, (peak - y - 0.12) / rise);
    const n = max(1, Math.round(room * 2 / 0.42));
    for (let i = 0; i < n; i++) {
      const u = mix(-room, room, (i + 0.5) / n), width = room / n * 0.92;
      strip(C.wood, f, u - width, u + width, y - 0.105, y + 0.105, 0.065);
      const r = min(0.065, width * 0.66);
      s.quad(C.cut, f.at(u, y - r, 0.075), f.at(u + r, y, 0.075),
        f.at(u, y + r, 0.075), f.at(u - r, y, 0.075));
    }
    if (tall) strip(C.cut, f, -room, room, y - 0.143, y - 0.120, 0.076);
  }
  if (tall) {
    for (const u of [-half * 0.66, -half * 0.32, 0, half * 0.32, half * 0.66]) {
      const cap = peak - (abs(u) / half) * rise - 0.28;
      strip(C.wood, f, u - 0.038, u + 0.038, y0, cap, 0.079);
    }
  }
}

function clerestory(x, z, w, d, low, high, narrow = false) {
  s.box(C.dark, x, z, w, d, low, high);
  for (const f of boxSides(x, z, w, d)) {
    const count = max(2, Math.round(f.long / (narrow ? 0.56 : 0.88)));
    for (let i = 0; i < count; i++) {
      const u = f.long * ((i + 0.5) / count - 0.5), bar = f.long / count;
      grille(f, u, bar * 0.70, low + 0.12, high - 0.15, 0.016);
      k.block(C.wood, f, u - bar * 0.49, u - bar * 0.38, low + 0.03, high, 0.018, 0.062);
      strip(C.cut, f, u - bar * 0.32, u + bar * 0.32, high - 0.19, high - 0.12, 0.032);
    }
    cornice(f, low + 0.04, C.wood);
  }
}

function canopy(f, span, high, reach, columns = [], centerGable = false) {
  const a = f.at(-span, high - 0.50, reach), b = f.at(span, high - 0.50, reach);
  const c = f.at(span + 0.07, high, -0.09), d = f.at(-span - 0.07, high, -0.09);
  roofFace(a, b, c, d);
  eaves(b, a, 0.14);
  s.quad(C.dark, b, a, d, c);
  for (let i = -span + 0.23; i < span; i += 0.46) {
    prism(C.wood, f.at(i, high - 0.48, 0.01), f.at(i, high - 0.66, reach - 0.12), 0.065);
  }
  for (const u of columns) {
    const p = f.at(u, 0, reach - 0.29);
    k.square(C.cream, p[0], -p[2], [[0.22, 0.45], [0.22, 0.66], [0.16, 0.80],
      [0.13, high - 0.93], [0.19, high - 0.79], [0.21, high - 0.61]], 0);
  }
  if (centerGable) {
    const g = { at: (u, y, e = 0) => f.at(u, y, reach + 0.04 + e) };
    dormer(g, 1.56, high - 0.57, high + 0.24, reach + 0.02, 0.03, 0.07);
  }
}

function centralFront(x, z, w, d, north) {
  const face = boxSides(x, z, w, d);
  const lower = 0.56, shelf = 4.85, top = 9.86;
  const upperBase = shelf + 0.23;
  for (const [index, f] of face.entries()) {
    const a = -f.long / 2, b = -a, front = index === (north ? 2 : 0);
    if (index === (north ? 0 : 2)) continue;
    groundCourses(f, 0.42, lower);
    if (!front) {
      k.wall(C.red, f, a, b, lower, top, 0);
      bands(f, a, b, 0.72, shelf - 0.18, 4);
      bands(f, a, b, upperBase + 0.12, top - 0.18, 4, true);
      cornice(f, top);
      canopy(f, -a + 0.22, shelf + 0.12, 0.83);
      braceClerestory(f, top, 1.14, 1.12);
      continue;
    }
    const door = recess(0, 2.22, lower, 3.98);
    const openings = [door, ...[-1, 1].map(sign => recess(sign * 3.3, 1.93, 1.45, 3.76))];
    k.wall(C.red, f, a, b, lower, shelf, 0, openings);
    opening(f, door);
    for (const hole of openings.slice(1)) {
      const u = (hole.u0 + hole.u1) / 2;
      for (const sign of [-1, 1]) grille(f, u + sign * 0.43, 0.77, 1.53, 3.64, -0.20, true);
      frame(f, u, hole.u1 - hole.u0, 1.46, 3.78);
      k.block(C.cream, f, u - 0.06, u + 0.06, 1.50, 3.73, -0.23, 0.065);
    }
    frame(f, 0, 2.26, lower, 4.07);
    for (const [u0, u1] of [[a + 0.13, -4.51], [-2.15, -1.32], [1.32, 2.15], [4.51, b - 0.13]]) {
      bands(f, u0, u1, 0.73, shelf - 0.14, 4);
    }
    canopy(f, -a + 0.24, shelf + 0.10, 1.00, [a + 0.17, b - 0.17], true);

    const room = min(9.00, f.long - 3.80), pitch = room / 7, r = pitch * 0.32, spring = 8.48, rise = 1.02;
    const arches = Array.from({ length: 7 }, (_, i) =>
      recess((i - 3) * pitch, 2 * r, upperBase + 0.14, spring + rise, { arch: true, rise }));
    k.wall(C.cream, f, -room / 2, room / 2, shelf, top, 0, arches);
    for (const [i, hole] of arches.entries()) {
      const u = (i - 3) * pitch;
      opening(f, hole, C.glass);
      for (const y of [6.24, 7.30, 8.28]) strip(C.dark, f, hole.u0, hole.u1, y, y + 0.054, -0.19);
      archTrim(f, u, 2 * r, hole.y0, spring, rise, 0.145);
      for (const sign of [-1, 1]) {
        const x = u + sign * (r + 0.10);
        k.block(C.cream, f, x - 0.105, x + 0.105, spring - 0.14, spring + 0.03, 0.14, 0.29);
        strip(C.gold, f, x - 0.024, x + 0.024, hole.y0 + 0.20, spring - 0.17, 0.27);
      }
      k.block(C.cream, f, u - r - 0.18, u + r + 0.18, 9.66, 9.78, 0.04, 0.15);
      k.block(C.cream, f, u - r - 0.11, u + r + 0.11, upperBase + 0.04, upperBase + 0.16, 0.06, 0.20);
    }
    k.wall(C.red, f, a, -room / 2, shelf, top, 0);
    k.wall(C.red, f, room / 2, b, shelf, top, 0);
    bands(f, a + 0.16, -room / 2 - 0.10, upperBase, top - 0.25, 4);
    bands(f, room / 2 + 0.10, b - 0.16, upperBase, top - 0.25, 4);
    for (const u of [a + 0.03, b - 0.20]) k.block(C.cream, f, u, u + 0.17, shelf, top, 0.018, 0.098);
    cornice(f, top);
    braceClerestory(f, top, 1.14, 1.12);
    for (let step = 0; step < 4; step++) {
      const height = lower - step * 0.165;
      k.block(C.base, f, -1.64 - step * 0.1, 1.64 + step * 0.1, -0.18, height, 0.01, 0.34 + step * 0.31);
    }
  }
}

function braceClerestory(f, low, height, reach) {
  strip(C.dark, f, -f.long / 2, f.long / 2, low + 0.1, low + height, 0.014);
  const n = max(2, Math.round(f.long / 0.57));
  for (let i = 0; i < n; i++) {
    const u = f.long * ((i + 0.5) / n - 0.5);
    grille(f, u, f.long / n * 0.70, low + 0.19, low + height - 0.12, 0.026);
  }
  braces(f, low + height + 0.04, reach);
}

function tower(x, z) {
  const w = 3.03, shaft = 12.05, eave = 17.02;
  for (const f of boxSides(x, z, w, w)) {
    const a = -f.long / 2, b = -a;
    const slots = [3.85, 7.24, 10.42].map(y => recess(0, 0.52, y, y + 0.90));
    k.wall(C.red, f, a, b, 0.4, shaft, 0, slots);
    let bottom = 0.55;
    for (const hole of slots) {
      bands(f, a + 0.12, b - 0.12, bottom, hole.y0 - 0.16, 2);
      opening(f, hole);
      frame(f, 0, 0.55, hole.y0, hole.y1, C.cream, 0.105);
      k.block(C.wood, f, -0.041, 0.041, hole.y0 + 0.05, hole.y1, -0.23, 0.05);
      for (const [u0, u1] of [[a + 0.09, -0.46], [0.46, b - 0.09]]) {
        bands(f, u0, u1, hole.y0, hole.y1, 1);
      }
      bottom = hole.y1 + 0.2;
    }
    bands(f, a + 0.12, b - 0.12, bottom, shaft - 0.13, 1);
    cornice(f, shaft, C.cream);
    k.wall(C.band, f, a, b, shaft, eave - 0.94, 0);
    for (const u of [-1.0, 1.0]) bands(f, u - 0.27, u + 0.27, shaft + 0.25, eave - 1.16, 6, true);
    for (const u of [a + 0.085, b - 0.19]) {
      k.block(C.cream, f, u - 0.10, u + 0.13, shaft + 0.06, eave - 0.92, 0.015, 0.12);
    }
    k.block(C.cream, f, -0.67, 0.67, shaft + 0.20, 16.04, -0.02, 0.12);
    const win = recess(0, 0.92, shaft + 0.54, 15.74, { arch: true, rise: 0.76 });
    k.wall(C.cream, f, -0.51, 0.51, shaft + 0.53, 15.77, 0.145, [win]);
    const pts = [[win.u0, win.y0], [win.u1, win.y0]];
    for (let i = 16; i >= 0; i--) {
      const [u, y] = cusped(0.46, 0.76, i / 16);
      pts.push([u, win.y1 - 0.76 + y]);
    }
    k.slab(C.wood, f, pts, 0.13, 0.17);
    strip(C.infill, f, -0.29, 0.29, shaft + 0.61, shaft + 1.86, 0.18);
    for (let y = shaft + 1.90; y < 14.92; y += 0.13) strip(C.cut, f, -0.43, 0.43, y, y + 0.031, 0.178);
    braceClerestory(f, eave - 1.01, 0.98, 0.85);
  }
  hip(x, z, 4.8, 4.8, eave, 19.26, { ridge: "x", ridgeHalf: 0.90 });
  for (const sign of [-1, 1]) {
    dormer(frontAt(x, z + sign * 1.91, "z", sign), 0.85, eave + 0.34, 18.80, 1.79, 0.21);
    dormer(frontAt(x + sign * 1.50, z, "x", sign), 0.74, eave + 0.67, 19.12, 1.36, 0.19);
  }
  finial([x + 0.90, 19.21, z]);
  finial([x - 0.90, 19.21, z]);
}

function bay(f) {
  const outline = [[-1.57, 0.10], [-1.38, 0.84], [-0.68, 1.43],
    [0.68, 1.43], [1.38, 0.84], [1.57, 0.10]];
  const low = 5.12, top = 7.90;
  outline.slice(0, -1).forEach(([a, d], i) => {
    const [b, e] = outline[i + 1], l = hypot(b - a, e - d);
    const panel = { long: l, at(u, y, v = 0) {
      return f.at(mix(a, b, u / l + 0.5) + (d - e) / l * v, y, mix(d, e, u / l + 0.5) + (b - a) / l * v);
    } };
    k.wall(C.wood, panel, -l / 2, l / 2, low, top, 0);
    grille(panel, 0, l - 0.15, low + 0.44, top - 0.18, 0.034);
    cornice(panel, low + 0.22, C.cut);
    k.block(C.cut, panel, -l / 2, -l / 2 + 0.06, low + 0.14, top, 0.022, 0.086);
    const p = f.at(a * 1.21, top + 0.21, d * 1.10 + 0.53), q = f.at(b * 1.21, top + 0.21, e * 1.10 + 0.53);
    const ridge = f.at(0, 9.39, 0.70);
    roofFace(p, q, ridge, ridge);
    eaves(q, p, 0.15);
    s.tri(C.dark, p, q, f.at(0, top + 0.01, 0));
    const arm = [f.at(a * 0.27, 3.35, 0.13), f.at(a * 0.54, 3.94, 0.48),
      f.at(a * 0.90, 4.55, d * 0.92 + 0.21), f.at(a, low + 0.04, d + 0.04)];
    for (let j = 0; j < arm.length - 1; j++) {
      prism(j === 1 ? C.cut : C.wood, arm[j], arm[j + 1], 0.17 + j * 0.07);
    }
    prism(C.wood, f.at(b * 0.81, 4.07, 0.18), f.at(b, low, e), 0.145);
  });
  const plinth = f.at(0, 0, 0.15);
  k.turned(C.gold, plinth[0], -plinth[2], [[0.08, 3.08], [0.19, 3.26], [0.29, 3.58], [0.22, 3.78]], 8);
}

function endHall(x, w, z, d, sign, porticoZ, porticoDepth, porticoWidth) {
  const height = 7.80, corniceY = 5.23;
  const faces = boxSides(x, z, w, d);
  for (const [index, f] of faces.entries()) {
    const a = -f.long / 2, b = -a, isBay = index % 2 === 0;
    const mainEnd = index === (sign > 0 ? 1 : 3);
    const inner = index === (sign > 0 ? 3 : 1);
    const porticoU = -sign * (porticoZ - z);
    if (inner) {
      k.wall(C.red, f, a, b, 0.42, height, 0);
      continue;
    }
    const windows = isBay
      ? [-2.53, 2.53].map(u => recess(u, 1.34, 1.04, 4.03))
      : [recess(porticoU, 1.85, 0.55, 4.04)];
    k.wall(C.red, f, a, b, 0.42, corniceY, 0, windows);
    let u0 = a + 0.12;
    for (const hole of windows) {
      const u = (hole.u0 + hole.u1) / 2, wide = hole.u1 - hole.u0;
      bands(f, u0, hole.u0 - 0.23, 0.51, 4.30, 4);
      if (isBay) grille(f, u, wide, hole.y0, hole.y1, -0.21);
      else opening(f, hole);
      frame(f, u, wide, hole.y0, hole.y1, mainEnd ? C.gold : C.cream);
      u0 = hole.u1 + 0.22;
    }
    bands(f, u0, b - 0.12, 0.51, 4.30, 4);
    bands(f, a + 0.14, b - 0.14, 4.40, 5.06, 1, true);
    cornice(f, corniceY);
    for (const edge of [a + 0.035, b - 0.30]) {
      for (let i = 0; i < 5; i++) {
        const y = 0.48 + i * 0.96, wide = i % 2 ? 0.19 : 0.27;
        const u = edge < 0 ? edge : edge + 0.27 - wide;
        k.block(C.cream, f, u, u + wide, y, min(y + 0.91, corniceY), 0.035, 0.102);
      }
    }
    strip(C.red, f, a, b, corniceY + 0.09, height, 0);
    const n = Math.round(f.long / 1.18);
    for (let i = 0; i < n; i++) {
      const u = f.long * ((i + 0.5) / n - 0.5), bayGap = isBay && abs(u) < 1.73;
      if (bayGap) continue;
      grille(f, u, 0.81, corniceY + 0.22, height - 0.25, 0.026);
      frame(f, u, 0.85, corniceY + 0.22, height - 0.27, C.wood, 0.08);
      const v = u + f.long / n / 2;
      if (v < b - 0.10) ornament(f, v - 0.13, v + 0.13, height - 0.62, 0.12, 1);
    }
    braces(f, height + 0.04, 1.02, 0.71);
    if (isBay) bay(f);
  }

  hip(x, z, w + 2.02, d + 2.05, height, 13.28, { ridge: "z", ridgeHalf: 4.85 });
  for (const direction of [-1, 1]) {
    dormer(frontAt(x, z + direction * 7.52, "z", direction), 2.06, 10.95, 13.56, 3.24, 0.32, 0.33, true, 0.50);
    dormer(frontAt(x + direction * 2.56, z, "x", direction), 1.43, 11.21, 13.21, 2.40, 0.37, 0.22, true, 0.34);
  }

  const wallX = x + sign * w / 2;
  const p = wallX + sign * porticoDepth * 0.51;
  hip(p, porticoZ, porticoDepth + 0.46, porticoWidth + 0.45, 4.15, 5.02, { ridgeHalf: 2.15 });
  for (const x of [wallX + sign * (porticoDepth - 0.17), wallX + sign * 0.67]) {
    for (const f of [-1, 1]) {
      k.square(C.cream, x, -(porticoZ + f * (porticoWidth / 2 - 0.31)),
        [[0.24, 0.38], [0.24, 0.61], [0.18, 0.78], [0.15, 3.67], [0.22, 3.87], [0.24, 4.14]]);
    }
  }
  s.box(C.base, p, porticoZ, porticoDepth + 0.21, porticoWidth, 0.40, 0.57);
}

function linkHall(x, w, z, d) {
  const height = 6.79;
  for (const index of [0, 2]) {
    const f = boxSides(x, z, w, d)[index], a = -f.long / 2, b = -a;
    const holes = [recess(0, 1.96, 0.53, 3.58), ...[-1, 1].map(sign => recess(sign * 4.7, 1.32, 1.27, 2.92))];
    k.wall(C.red, f, a, b, 0.42, 4.62, 0, holes);
    const door = holes[0];
    opening(f, door);
    frame(f, 0, door.u1 - door.u0, door.y0, door.y1, C.gold);
    for (const hole of holes.slice(1)) {
      const u = (hole.u0 + hole.u1) / 2;
      grille(f, u, hole.u1 - hole.u0, hole.y0, hole.y1, -0.22);
      frame(f, u, hole.u1 - hole.u0, hole.y0, hole.y1, C.gold);
    }
    for (const [u0, u1] of [[a + 0.13, -5.52], [-3.88, -1.24], [1.24, 3.88], [5.52, b - 0.13]]) {
      bands(f, u0, u1, 0.58, 3.49, 3, true);
    }
    strip(C.gold, f, a + 0.09, b - 0.09, 3.70, 4.10, 0.025);
    ornament(f, a + 0.12, b - 0.12, 3.90, 0.135, 0.52);
    canopy(f, b + 0.14, 4.50, 1.17, [-4.55, -2.4, 2.4, 4.55]);
    cornice(f, 4.57);
    strip(C.dark, f, a, b, 4.64, height, 0.01);
    const n = Math.round(f.long / 0.73);
    for (let i = 0; i < n; i++) {
      const u = mix(a, b, (i + 0.5) / n);
      grille(f, u, 0.53, 4.73, 6.21, 0.028);
      archTrim(f, u, 0.54, 4.73, 6.10, 0.40, 0.041, true);
      strip(C.cut, f, u - 0.28, u + 0.28, 5.87, 5.91, 0.082);
    }
    braces(f, height + 0.05, 0.82, 0.68);
  }
  hip(x, z, w + 2.16, d + 1.88, height, 11.34, { ridge: "x", ridgeHalf: w / 2 - 0.90 });
  for (const sign of [-1, 1]) {
    const f = frontAt(x + 0.45, z + sign * 3.1, "z", sign);
    dormer(f, 1.20, 9.89, 11.65, 2.84, 0.53, 0.22, false, 0.47);
  }
}

const footprint = outline.map(([x, z]) => [x, -z]).reverse();
k.lid(C.base, footprint, 0.42);
k.lid(C.base, footprint, -2, true);
for (const f of sides(footprint)) groundCourses(f, -2, 0.42);

linkHall(-15.5, 16.4, -0.08, 19.76);
linkHall(15.3, 17.3, -0.01, 19.60);
endHall(-25.62, 10.95, -0.05, 20.63, -1, 1.39, 3.44, 8.88);
endHall(26.05, 10.99, -0.03, 19.92, 1, -0.98, 4.80, 8.06);

// The four stair towers are set around the tall hall and its two projecting fronts.
centralFront(-1.22, -11.42, 13.91, 4.91, true);
centralFront(-0.11, 10.79, 15.03, 4.27, false);
s.box(C.red, -0.68, 0, 15.58, 18.12, 0.41, 11.03);
for (const x of [-9.01, 8.39]) {
  for (const z of [-8.00, 7.93]) tower(x, z);
}

// Lower hip, narrow glazed band, then the upper hip and its carved ridge gables.
hip(-0.64, -0.35, 17.43, 29.21, 11.02, 14.40, { inset: 3.29 });
clerestory(-0.64, -0.35, 10.89, 22.68, 14.38, 15.55, true);
hip(-0.64, -0.35, 12.87, 24.49, 15.53, 18.64, { ridgeHalf: 6.91 });
dormer(frontAt(-1.22, -15.03, "z", -1), 2.84, 11.03, 14.30, 4.60, 0.46, 1.06, true, 0.11);
dormer(frontAt(-0.11, 14.27, "z", 1), 2.92, 11.03, 14.30, 4.50, 0.46, 1.06, true, 0.11);
for (const sign of [-1, 1]) {
  dormer(frontAt(-0.64, -0.35 + sign * 9.32, "z", sign), 1.84, 16.79, 19.10, 3.55, 0.41, 0.26, true, 0.54);
}

s.turn(turn);
const out = process.argv[2];
if (!out) {
  console.error("Say where the .glb file goes.");
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const path = join(out, "napier-museum.glb");
// Triangulation at the crown of a segmented arch can leave a zero-area face.
for (const [mat, positions] of s.sets) {
  const clean = [];
  for (let i = 0; i < positions.length; i += 9) {
    const a = positions.slice(i, i + 3), b = positions.slice(i + 3, i + 6), c = positions.slice(i + 6, i + 9);
    if (hypot(...cross(sub(b, a), sub(c, a))) > 1e-7) clean.push(...a, ...b, ...c);
  }
  s.sets.set(mat, clean);
}
const model = glb(s);
writeFileSync(path, model);
let triangles = 0, height = 0;
for (const p of s.sets.values()) {
  triangles += p.length / 9;
  for (let i = 1; i < p.length; i += 3) height = max(height, p[i]);
}
console.log(`napier-museum: ${model.length} bytes, ${triangles} triangles, ${height.toFixed(2)} m, --at "${origin.join(", ")}"`);
