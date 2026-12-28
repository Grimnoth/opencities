// The vehicles in the streets: a saloon, a hatchback, a pickup, an SUV and a bus. All are original designs and none is a real make.
// Each faces +z and stands on y = 0. Only the half with x > 0 is made. Run with: node site/scripts/art/traffic.mjs
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { abs, both, box, clamp, curve, cut, exp, hypot, join, max, min, mix, outline, rod, step } from "./sculpt.mjs";
import { AMBER, DARK, GLASS, HEAD, HOUSING, METAL, PAINT, PLATE, RIM, SEAM, TAIL, TIRE, gather, reduce, seam, solid } from "./fleet-kit.mjs";

const bump = (x, w) => exp(-((x / w) ** 2));
// Separate only while sculpting, so thin frames and lamp inserts can merge at a distance.
const FRAME = 12, REAR_CASE = 13, REVERSE = 14;
const detail = { [FRAME]: DARK, [REAR_CASE]: HOUSING, [REVERSE]: HEAD };

/** A rounded box seen from the front, for lamps, grilles and plates. */
const pane = (u, v, u0, u1, v0, v1, r = 0.012) => { const p = abs(u - (u0 + u1) / 2) - (u1 - u0) / 2 + r, q = abs(v - (v0 + v1) / 2) - (v1 - v0) / 2 + r; return hypot(max(p, 0), max(q, 0)) + min(max(p, q), 0) - r; };

/** Dark marks where a plate has its letters. They spell nothing. */
const letters = (y) => [(x, v) => max(abs(v - y) - 0.027, min(...[[0.012, 0.042], [0.062, 0.092], [0.128, 0.158], [0.178, 0.208]].map(([a, b]) => max(a - abs(x), abs(x) - b)))), DARK];

/** A wheel with a tire, a dished rim and spokes, standing at the origin and facing +x. */
function wheel(r, width, spokes, rim = 0.68, cell = 0.011) {
  const R = r * rim, face = width / 2;
  const shape = (x, y, z) => {
    const q = hypot(y, z), turn = Math.atan2(y, z), part = (2 * Math.PI) / spokes, t = abs(((turn % part) + part) % part - part / 2) * q;
    const tire = max(both(abs(x) - face, q - r, 0.05), R - 0.004 - q);
    const lip = max(abs(x - face + 0.03) - 0.02, abs(q - R + 0.008) - 0.014);
    // Solid behind the spokes, so the wheel is closed from the inner side too.
    const dish = max(x - face + 0.073, 0.03 - face - x, q - R + 0.002);
    const spoke = max(abs(x - face + 0.04 + 0.02 * (1 - q / R)) - 0.017, t - mix(0.034, 0.024, q / R) * (r / 0.33) * (5 / spokes) ** 0.6, q - R + 0.003);
    const cap = max(abs(x - face + 0.05) - 0.03, q - 0.045);
    return min(tire, lip, dish, join(spoke, cap, 0.02));
  };
  return { shape, pieces: solid(shape, [-face - 0.03, -r - 0.03, -r - 0.03, face + 0.03, r + 0.03, r + 0.03], cell, RIM, [
    [(x, y, z) => R - 0.001 - hypot(y, z), TIRE],
    [(x, y, z) => max(x - face + 0.069, hypot(y, z) - R + 0.004), DARK],
  ], 0.003) };
}

/** Everything that has a hood and doors. `s` holds the lines of one of them. */
export function car(s) {
  const { front, back, radius } = s, arch = s.arch ?? 0.06, wide = s.wide, half0 = s.half, top = s.top;
  const wheelAt = (y, z) => hypot(y - radius, z - (z > (front + back) / 2 ? front : back));
  const side = (y, z) => wide(z) - s.tuck * clamp((0.48 * s.belt - y) / (0.3 * s.belt)) ** 1.6 - s.lean * max(0, (y - 0.72 * s.belt) / (0.28 * s.belt)) ** 2
    + 0.011 * bump(y - s.crease(z), 0.03) - s.scoop * bump(y - 0.52 * s.belt, 0.13) * step(0.95, 0.6, abs(z - (front + back) / 2)) + s.flare * bump(wheelAt(y, z) - radius - arch - 0.015, 0.05) * step(radius * 0.5, radius, y);
  const lower = (x, y, z) => {
    const a = abs(x), lid = top(z) - s.crown * (a / half0) ** 2.4 + s.hoodLine * step(0.62 * half0, 0.5 * half0, a) * step(front - 0.75, front - 0.3, z) * step(front + 0.75, front + 0.2, z);
    let d = both(a - side(y, z), y - lid, s.soft);
    d = both(d, s.under(z) - y, 0.05);
    d = both(d, z - s.nose(y) + s.bow * (a / half0) ** 2.6, s.noseSoft ?? 0.07);
    d = both(d, s.tail(y) - z + s.sternBow * (a / half0) ** 3, s.sternSoft ?? 0.06);
    return s.bed ? cut(d, s.bed(x, y, z), 0.015) : d;
  };
  const cabinHalf = (y, z) => s.cabin - s.slant * max(0, y - s.belt) - s.pinch * step(s.pinchFrom, s.pinchTo, z);
  const roofAt = (a, z) => s.roof(z > s.mid ? min(s.mid + 9, z + s.bend * (a / s.cabin) ** 2) : z - s.bend * 0.8 * (a / s.cabin) ** 2);
  const cabin = (x, y, z) => { const a = abs(x); return max(both((a - cabinHalf(y, z)) * 0.94, (y - roofAt(a, z) + 0.035 * (a / s.cabin) ** 2.5) / hypot(1, (s.roof(z + 0.03) - s.roof(z - 0.03)) / 0.06), s.roofSoft ?? 0.09), s.belt - 0.2 - y); };
  const wells = (x, y, z) => max(wheelAt(y, z) - radius - arch, half0 - 0.33 - abs(x));
  const intakes = s.grilles, zn = (y, a) => s.nose(y) - s.bow * (a / half0) ** 2.6;
  const hollow = (x, y, z) => { let d = 9; for (const g of intakes) d = min(d, both(g(x, y), zn(y, abs(x)) - 0.022 - z, 0.012)); return d; };
  const bars = (x, y, z) => { let d = 9; for (const b of s.bars) d = min(d, both(b(x, y), abs(z - zn(y, abs(x)) + 0.014) - 0.014, 0.012)); return d; };
  const shell = (x, y, z) => { let d = join(lower(x, y, z), cabin(x, y, z), 0.035); d = cut(d, wells(x, y, z), 0.02); return cut(d, hollow(x, y, z), 0.022); };

  // What lies on the surface.
  const rim = (x, y, z) => cabinHalf(y, z) - abs(x);
  const flank = (x, y, z) => rim(x, y, z) - 0.06, light = outline(s.opening), panes = s.panes.map(outline);
  const screen = (grow) => (x, y, z) => max(0.055 - grow - rim(x, y, z), s.belt + s.cowl - grow - y, y - s.screenTop - grow, s.mid - z);
  const rear = (grow) => (x, y, z) => max(0.075 - grow - rim(x, y, z), s.belt + s.sill - grow - y, y - s.rearTop - grow, z - s.rearFrom);
  const headZone = (x, y, z) => max(s.head(abs(x), y, z), front - z), tailZone = (x, y, z) => max(s.rearLamp(abs(x), y, z), z - back);
  const noseEnd = s.nose(0.6), tailEnd = s.tail(0.6);
  const stains = [
    [(x, y, z) => max(wheelAt(y, z) - radius - arch + 0.004, abs(x) - side(y, z) + 0.02), DARK],
    [(x, y, z) => y - s.trim(z), DARK],
    [(x, y, z) => max(light(z, y), flank(x, y, z)), FRAME], ...panes.map((p) => [(x, y, z) => max(p(z, y), flank(x, y, z)), GLASS]),
    [screen(0.022), FRAME], [screen(0), GLASS], ...(s.rear === false ? [] : [[rear(s.rearEdge ?? 0.02), FRAME], [rear(0), GLASS]]),
    [headZone, HOUSING], ...s.beams.flatMap((b) => [[0, METAL], [s.bulb ?? 0.014, HEAD]].map(([inset, kind]) => [(x, y, z) => max(b(abs(x), y, z) + inset, headZone(x, y, z) + 0.008, front - z), kind])),
    // Split along the center first so even a triangle wider than the strip gets both edges.
    ...(s.strip ? [[(x, y, z) => max(s.strip(y, z), headZone(x, y, z) - 0.001), HOUSING],
      [(x, y, z) => max(abs(s.strip(y, z)) - 0.007, 0.5 - abs(x), 1.95 - z), HEAD]] : []),
    [tailZone, REAR_CASE], [(x, y, z) => max(tailZone(x, y, z) + 0.009, y - s.split + 0.004), TAIL], [(x, y, z) => max(tailZone(x, y, z) + 0.009, s.split + 0.004 - y), TAIL], [(x, y, z) => max(s.reverse(abs(x), y, z), tailZone(x, y, z) + 0.012), REVERSE],
    [(x, y, z) => max(min(...intakes.map((g) => g(x, y))), noseEnd - 0.33 - z), DARK],
    ...(s.chrome ? [[(x, y, z) => max(s.chrome(x, y), noseEnd - 0.33 - z), METAL]] : []),
    ...(s.sternDark ? [[(x, y, z) => max(s.sternDark(x, y), z - tailEnd - 0.3), DARK]] : []),
    ...(s.extra ?? []),
  ];
  const L = s.length / 2 + 0.06, W = half0 + 0.06, cell = 0.0125;
  const pieces = [solid(shell, [-0.05, 0.1, -L, W, s.height + 0.06, L], cell, PAINT, stains, 0.005)];
  // Mirrors, handles, plates and wipers.
  const [mx, my, mz] = s.mirror, mirror = (x, y, z) => join(box(x - mx, y - my, z - mz + (x - mx) * 0.3, 0.105, 0.07, 0.06, 0.05), rod(x, y, z, [mx - 0.17, my - 0.065, mz + 0.03], [mx - 0.03, my - 0.03, mz], 0.022), 0.03);
  pieces.push(solid(mirror, [mx - 0.24, my - 0.13, mz - 0.13, mx + 0.13, my + 0.1, mz + 0.13], 0.014, PAINT, [[(x, y, z) => y - my + 0.035, DARK], [(x, y, z) => max(z - mz + 0.045 + (x - mx) * 0.3, pane(x, y, mx - 0.09, mx + 0.09, my - 0.05, my + 0.052, 0.03)), GLASS]], 0.004));
  for (const [hz, hy] of s.handles) { const at = side(hy, hz) - 0.003; pieces.push(solid((x, y, z) => box(x - at - 0.012, y - hy, z - hz, 0.013, 0.012, 0.085, 0.01), [at - 0.03, hy - 0.04, hz - 0.12, at + 0.05, hy + 0.04, hz + 0.12], 0.01, s.handle ?? PAINT, [], 0.003)); }
  for (const [y, z, w = 0.26, h = 0.056] of [s.frontPlate, s.rearPlate]) pieces.push(solid((x, v, u) => box(x, v - y, u - z, w, h, 0.007, 0.005), [-0.03, y - h - 0.03, z - 0.03, w + 0.03, y + h + 0.03, z + 0.03], 0.012, DARK, [[(x, v) => pane(x, v, -w + 0.008, w - 0.008, y - h + 0.008, y + h - 0.008, 0.004), PLATE], letters(y)], 0.003));
  pieces.push(solid(bars, [-0.03, 0.2, s.nose(0.6) - 0.5, half0, s.belt, s.length / 2 + 0.05], 0.0095, s.barKind ?? DARK, [], 0.003));
  for (const f of s.more?.({ cabin, lower }) ?? []) pieces.push(solid(...f));
  for (const [path, way, thick] of s.seams) pieces.push(seam(shell, path, way, thick));
  const w = wheel(radius, s.tire, s.spokes, s.rimSize), track = half0 - s.tire / 2 - 0.012;
  const scene = (x, y, z) => min(shell(x, y, z), y + 0.02);
  return { shell: gather(pieces.slice(0, 1), scene), trim: gather(pieces.slice(1), scene), wheel: w, track, radius, width: s.tire, rim: s.rimSize ?? 0.68, spokes: s.spokes, front, back };
}

const slope = (a, b) => (t) => a + b * t;
export const saloon = () => {
  const belt = 0.94, front = 1.41, back = -1.38;
  return car({
    length: 4.7, half: 0.92, height: 1.46, front, back, radius: 0.33, tire: 0.225, spokes: 5, arch: 0.05,
    belt, cabin: 0.8, slant: 0.5, pinch: 0.07, pinchFrom: -0.8, pinchTo: -1.8, bend: 0.2, mid: -0.15,
    top: curve([[-2.35, 0.94], [-2.2, 1.005], [-1.9, 1.025], [-1.3, 1.0], [-0.6, 0.965], [0.3, 0.95], [0.95, 0.955], [1.4, 0.915], [1.85, 0.845], [2.15, 0.765], [2.35, 0.66]]),
    under: curve([[-2.35, 0.36], [-2.0, 0.25], [-1.0, 0.2], [1.6, 0.19], [2.1, 0.2], [2.35, 0.24]]),
    wide: curve([[-2.35, 0.8], [-2.1, 0.88], [-1.4, 0.92], [-0.6, 0.905], [0.2, 0.9], [0.9, 0.91], [1.45, 0.92], [1.9, 0.89], [2.2, 0.82], [2.35, 0.75]]),
    nose: curve([[0.18, 2.27], [0.3, 2.335], [0.45, 2.345], [0.6, 2.33], [0.7, 2.29], [0.8, 2.2]]), bow: 0.3, noseSoft: 0.1,
    tail: curve([[0.28, -2.2], [0.42, -2.32], [0.6, -2.34], [0.75, -2.3], [0.9, -2.29], [1.0, -2.32]]), sternBow: 0.2,
    roof: curve([[-2.3, 0.6], [-2.2, 0.8], [-1.95, 0.99], [-1.55, 1.19], [-1.15, 1.35], [-0.7, 1.43], [-0.2, 1.455], [0.15, 1.44], [0.42, 1.36], [0.8, 1.13], [1.12, 0.93], [1.3, 0.75], [1.4, 0.6]]),
    tuck: 0.07, lean: 0.1, scoop: 0.018, flare: 0.022, crown: 0.05, hoodLine: 0.014, soft: 0.07, crease: (z) => 0.76 + 0.02 * z * -0.5,
    grilles: [(x, y) => pane(x, y, -0.4, 0.4, 0.535, 0.635, 0.04), (x, y) => pane(x, y, -0.62, 0.62, 0.255, 0.375, 0.05)],
    barKind: METAL, bars: [(x, y) => pane(x, y, -0.38, 0.38, 0.577, 0.593, 0.006), (x, y) => pane(x, y, -0.59, 0.59, 0.307, 0.323, 0.006)],
    head: (a, y, z) => { const t = 2.3 - z; return max(0.47 - a, abs(y - 0.655 - 0.12 * t) - 0.055 + 0.045 * t, t - 0.55); },
    beams: [(a, y) => hypot(a - 0.57, y - 0.672) - 0.03, (a, y) => hypot(a - 0.68, y - 0.68) - 0.03],
    // Follow the rising lower edge of the housing as it narrows around the corner.
    strip: (y, z) => y - 0.621 - 0.165 * (2.3 - z), split: 0.87,
    rearLamp: (a, y, z) => max(0.42 - a, abs(y - 0.845) - 0.062, z + 1.95 + 0.4 * (0.9 - y)),
    reverse: (a, y) => pane(a, y, 0.45, 0.56, 0.8, 0.835, 0.01),
    trim: curve([[-2.35, 0.4], [-2.05, 0.36], [-1.8, 0.255], [1.8, 0.245], [2.0, 0.25], [2.35, 0.25]]),
    opening: [[0.83, belt + 0.022], [0.33, 1.345], [-0.1, 1.385], [-0.75, 1.36], [-1.2, 1.24], [-1.52, belt + 0.075], [-1.1, belt + 0.035]],
    panes: [[[0.72, belt + 0.04], [0.31, 1.32], [-0.1, 1.362], [-0.27, 1.362], [-0.27, belt + 0.04]], [[-0.35, belt + 0.04], [-0.35, 1.36], [-0.74, 1.338], [-1.05, 1.255], [-1.05, belt + 0.05]], [[-1.09, belt + 0.055], [-1.09, 1.24], [-1.19, 1.215], [-1.44, belt + 0.085]]],
    cowl: 0.03, screenTop: 1.405, sill: 0.085, rearTop: 1.39, rearFrom: -0.9, rearEdge: 0.006,
    mirror: [0.985, 1.0, 0.62], handles: [[-0.12, 0.825], [-1.0, 0.84]],
    frontPlate: [0.45, 2.352], rearPlate: [0.7, -2.312],
    seams: [
      [[[1.3, 0.93, 0.8], [1.3, 0.7, 0.86], [1.3, 0.4, 0.84], [1.3, 0.3, 0.76], [1.3, 0.3, -0.2]], [1, 0, 0]],
      [[[1.3, 0.945, -0.31], [1.3, 0.6, -0.32], [1.3, 0.3, -0.27]], [1, 0, 0]],
      [[[1.3, 0.3, -0.27], [1.3, 0.3, -0.78], [1.3, 0.5, -0.95], [1.3, 0.72, -1.12], [1.3, 0.95, -1.22]], [1, 0, 0]],
      [[[0.76, 1.6, 0.98], [0.75, 1.6, 1.6], [0.7, 1.6, 1.88], [0.55, 1.6, 2.06], [0.3, 1.6, 2.13], [0, 1.6, 2.15]], [0, 1, 0]],
      [[[0.4, 0.96, -3], [0.4, 0.62, -3], [0, 0.62, -3]], [0, 0, -1]],
    ],
  });
};

export const hatchback = () => {
  const belt = 0.98, front = 1.3, back = -1.27;
  return car({
    length: 4.2, half: 0.89, height: 1.5, front, back, radius: 0.32, tire: 0.205, spokes: 7, arch: 0.05,
    belt, cabin: 0.79, slant: 0.4, pinch: 0.05, pinchFrom: -1.0, pinchTo: -2.0, bend: 0.2, mid: -0.1,
    top: curve([[-2.12, 1.0], [-1.9, 1.02], [-1.3, 1.0], [-0.5, 0.985], [0.4, 0.985], [0.9, 0.985], [1.3, 0.945], [1.65, 0.875], [1.95, 0.775], [2.1, 0.68]]),
    under: curve([[-2.12, 0.36], [-1.8, 0.25], [-1.0, 0.2], [1.4, 0.19], [1.9, 0.2], [2.1, 0.24]]),
    wide: curve([[-2.12, 0.79], [-1.9, 0.85], [-1.3, 0.89], [-0.6, 0.87], [0.2, 0.865], [0.8, 0.875], [1.35, 0.89], [1.7, 0.865], [1.95, 0.8], [2.1, 0.73]]),
    nose: curve([[0.18, 2.03], [0.3, 2.085], [0.45, 2.095], [0.62, 2.08], [0.74, 2.03], [0.84, 1.94]]), bow: 0.3, noseSoft: 0.1,
    tail: curve([[0.28, -1.98], [0.42, -2.09], [0.6, -2.1], [0.8, -2.07], [1.02, -2.02], [1.2, -1.94]]), sternBow: 0.16,
    roof: curve([[-2.06, 0.5], [-2.0, 0.85], [-1.93, 1.1], [-1.79, 1.33], [-1.66, 1.425], [-1.2, 1.47], [-0.6, 1.5], [-0.1, 1.495], [0.2, 1.465], [0.47, 1.36], [0.85, 1.12], [1.15, 0.93], [1.3, 0.75], [1.4, 0.55]]),
    tuck: 0.06, lean: 0.09, scoop: 0.016, flare: 0.024, crown: 0.05, hoodLine: 0.012, soft: 0.08, crease: (z) => 0.8 - 0.012 * z,
    grilles: [(x, y) => pane(x, y, -0.36, 0.36, 0.575, 0.635, 0.025), (x, y) => pane(x, y, -0.55, 0.55, 0.27, 0.42, 0.06)],
    bars: [(x, y) => pane(x, y, -0.52, 0.52, 0.337, 0.353, 0.006)],
    head: (a, y, z) => { const t = 2.05 - z; return max(0.44 - a, abs(y - 0.7 - 0.16 * t) - 0.075 + 0.05 * t, t - 0.52); },
    beams: [(a, y) => hypot(a - 0.545, y - 0.72) - 0.043, (a, y) => hypot(a - 0.67, y - 0.735) - 0.036], split: 0.94,
    rearLamp: (a, y, z) => max(0.53 - a - 0.25 * (y - 0.9), abs(y - 0.93) - 0.1, z + 1.8 + 0.3 * (0.93 - y)),
    reverse: (a, y) => pane(a, y, 0.55, 0.68, 0.845, 0.88, 0.01),
    trim: curve([[-2.12, 0.42], [-1.9, 0.38], [-1.65, 0.255], [1.6, 0.245], [2.1, 0.25]]),
    opening: [[0.88, belt + 0.02], [0.4, 1.36], [0, 1.42], [-0.7, 1.415], [-1.3, 1.35], [-1.55, 1.21], [-1.5, belt + 0.12], [-1.1, belt + 0.04]],
    panes: [[[0.77, belt + 0.04], [0.38, 1.335], [0, 1.395], [-0.24, 1.395], [-0.24, belt + 0.04]], [[-0.32, belt + 0.04], [-0.32, 1.395], [-0.7, 1.39], [-1.06, 1.355], [-1.06, belt + 0.055]], [[-1.12, belt + 0.075], [-1.12, 1.345], [-1.29, 1.32], [-1.5, 1.2], [-1.46, belt + 0.135]]],
    cowl: 0.03, screenTop: 1.445, sill: 0.09, rearTop: 1.375, rearFrom: -1.4,
    mirror: [0.955, 1.045, 0.68], handles: [[-0.1, 0.865], [-0.95, 0.88]],
    frontPlate: [0.49, 2.1], rearPlate: [0.68, -2.1],
    seams: [
      [[[1.3, 0.96, 0.84], [1.3, 0.7, 0.86], [1.3, 0.4, 0.8], [1.3, 0.31, 0.72], [1.3, 0.31, -0.2]], [1, 0, 0]],
      [[[1.3, 0.985, -0.28], [1.3, 0.6, -0.29], [1.3, 0.31, -0.25]], [1, 0, 0]],
      [[[1.3, 0.31, -0.25], [1.3, 0.31, -0.68], [1.3, 0.5, -0.85], [1.3, 0.75, -1.0], [1.3, 0.99, -1.1]], [1, 0, 0]],
      [[[0.74, 1.6, 1.0], [0.73, 1.6, 1.5], [0.64, 1.6, 1.72], [0.45, 1.6, 1.86], [0, 1.6, 1.9]], [0, 1, 0]],
      [[[0.5, 1.035, -3], [0.5, 0.82, -3], [0.56, 0.56, -3], [0, 0.56, -3]], [0, 0, -1]],
    ],
  });
};

export const offroad = () => {
  const belt = 1.13, front = 1.42, back = -1.39;
  return car({
    length: 4.7, half: 0.96, height: 1.78, front, back, radius: 0.375, tire: 0.245, spokes: 6, arch: 0.055, rimSize: 0.66,
    belt, cabin: 0.87, slant: 0.34, pinch: 0.04, pinchFrom: -1.2, pinchTo: -2.3, bend: 0.16, mid: -0.1, roofSoft: 0.11,
    top: curve([[-2.35, 1.12], [-2.1, 1.16], [-1.3, 1.15], [-0.5, 1.135], [0.4, 1.135], [0.95, 1.14], [1.5, 1.11], [1.9, 1.06], [2.2, 0.985], [2.35, 0.9]]),
    under: curve([[-2.35, 0.46], [-2.0, 0.33], [-1.0, 0.27], [1.6, 0.27], [2.1, 0.32], [2.35, 0.4]]),
    wide: curve([[-2.35, 0.88], [-2.1, 0.93], [-1.4, 0.96], [-0.6, 0.94], [0.2, 0.935], [0.9, 0.945], [1.45, 0.96], [1.9, 0.94], [2.2, 0.89], [2.35, 0.84]]),
    nose: curve([[0.25, 2.22], [0.42, 2.32], [0.6, 2.345], [0.85, 2.335], [0.98, 2.3], [1.08, 2.2]]), bow: 0.22, noseSoft: 0.09,
    tail: curve([[0.35, -2.22], [0.5, -2.33], [0.7, -2.345], [0.9, -2.31], [1.15, -2.27], [1.4, -2.2]]), sternBow: 0.13,
    roof: curve([[-2.32, 0.6], [-2.27, 0.95], [-2.2, 1.25], [-2.1, 1.53], [-1.96, 1.67], [-1.5, 1.72], [-0.8, 1.755], [-0.2, 1.75], [0.15, 1.71], [0.42, 1.6], [0.78, 1.34], [1.08, 1.1], [1.25, 0.9], [1.4, 0.6]]),
    tuck: 0.05, lean: 0.07, scoop: 0.02, flare: 0.03, crown: 0.045, hoodLine: 0.02, soft: 0.075, crease: (z) => 0.95 - 0.008 * z,
    grilles: [(x, y) => pane(x, y, -0.4, 0.4, 0.79, 0.87, 0.038), (x, y) => pane(x, y, -0.66, 0.66, 0.42, 0.57, 0.06)],
    bars: [(x, y) => pane(x, y, -0.64, 0.64, 0.486, 0.504, 0.006)],
    head: (a, y, z) => { const t = 2.32 - z; return max(0.53 - a, hypot(max(0, 0.7 - a), y - 0.86 - 0.05 * t) - 0.095 + 0.09 * t, t - 0.5); },
    beams: [(a, y) => hypot(a - 0.66, y - 0.862) - 0.06, (a, y) => hypot(a - 0.795, y - 0.872) - 0.036], bulb: 0.018, split: 1.0,
    rearLamp: (a, y, z) => max(0.66 - a, abs(y - 1.03) - 0.14, z + 2.1),
    reverse: (a, y) => pane(a, y, 0.69, 0.79, 0.93, 0.965, 0.01),
    trim: curve([[-2.35, 0.58], [-2.05, 0.55], [-1.85, 0.42], [1.8, 0.42], [2.05, 0.42], [2.35, 0.43]]),
    opening: [[0.8, belt + 0.02], [0.38, 1.56], [0.05, 1.645], [-0.8, 1.65], [-1.5, 1.625], [-1.8, 1.55], [-1.7, belt + 0.17], [-1.55, belt + 0.05], [-1.2, belt + 0.03]],
    panes: [[[0.7, belt + 0.04], [0.36, 1.54], [0.05, 1.62], [-0.27, 1.625], [-0.27, belt + 0.04]], [[-0.36, belt + 0.04], [-0.36, 1.627], [-0.8, 1.627], [-1.17, 1.613], [-1.17, belt + 0.05]], [[-1.29, belt + 0.06], [-1.29, 1.605], [-1.49, 1.6], [-1.75, 1.535], [-1.66, belt + 0.185], [-1.53, belt + 0.075]]],
    cowl: 0.04, screenTop: 1.685, sill: 0.1, rearTop: 1.63, rearFrom: -1.8,
    mirror: [1.05, 1.215, 0.62], handles: [[-0.12, 1.0], [-1.02, 1.01]],
    frontPlate: [0.64, 2.355], rearPlate: [0.86, -2.325],
    more: ({ cabin }) => [[(x, y, z) => max(both(both(cabin(x, y, z) - 0.026, abs(x - 0.66) - 0.022, 0.02), abs(z + 0.85) - 0.95, 0.03), -cabin(x, y, z) - 0.02, 1.6 - y), [0.6, 1.58, -1.84, 0.72, 1.82, 0.14], 0.011, METAL, [], 0.004]],
    seams: [
      [[[1.3, 1.11, 0.8], [1.3, 0.8, 0.86], [1.3, 0.55, 0.82], [1.3, 0.47, 0.74], [1.3, 0.47, -0.2]], [1, 0, 0]],
      [[[1.3, 1.135, -0.31], [1.3, 0.7, -0.32], [1.3, 0.47, -0.28]], [1, 0, 0]],
      [[[1.3, 0.47, -0.28], [1.3, 0.47, -0.76], [1.3, 0.65, -0.9], [1.3, 0.9, -1.06], [1.3, 1.14, -1.21]], [1, 0, 0]],
      [[[0.8, 1.6, 1.0], [0.8, 1.6, 1.8], [0.72, 1.6, 2.05], [0.4, 1.6, 2.16], [0, 1.6, 2.18]], [0, 1, 0]],
      [[[0.64, 1.18, -3], [0.64, 0.72, -3], [0.55, 0.64, -3], [0, 0.64, -3]], [0, 0, -1]],
    ],
  });
};

export const pickup = () => {
  const belt = 1.18, front = 1.78, back = -1.68, floor = 0.9;
  return car({
    length: 5.6, half: 0.98, height: 1.86, front, back, radius: 0.4, tire: 0.26, spokes: 6, arch: 0.065, rimSize: 0.62,
    belt, cabin: 0.88, slant: 0.34, pinch: 0.03, pinchFrom: 0, pinchTo: -0.9, bend: 0.14, mid: 0.2, roofSoft: 0.1,
    top: curve([[-2.8, 1.17], [-2.4, 1.18], [-1.2, 1.18], [0, 1.18], [0.9, 1.18], [1.4, 1.185], [1.9, 1.165], [2.35, 1.12], [2.65, 1.05], [2.8, 0.97]]),
    under: curve([[-2.8, 0.5], [-2.4, 0.42], [-1.0, 0.36], [1.9, 0.36], [2.5, 0.38], [2.8, 0.44]]),
    wide: curve([[-2.8, 0.94], [-2.5, 0.965], [-1.7, 0.98], [-0.8, 0.965], [0.6, 0.96], [1.75, 0.98], [2.3, 0.965], [2.65, 0.92], [2.8, 0.87]]),
    nose: curve([[0.35, 2.7], [0.5, 2.77], [0.7, 2.795], [0.95, 2.785], [1.08, 2.75], [1.18, 2.65]]), bow: 0.2, noseSoft: 0.08,
    tail: curve([[0.4, -2.72], [0.6, -2.74], [1.0, -2.745], [1.2, -2.74]]), sternBow: 0.03, sternSoft: 0.045,
    roof: curve([[-1.02, 0.6], [-0.94, 1.0], [-0.86, 1.5], [-0.78, 1.74], [-0.6, 1.81], [-0.1, 1.845], [0.35, 1.835], [0.65, 1.78], [0.88, 1.65], [1.2, 1.38], [1.48, 1.14], [1.62, 0.95], [1.75, 0.6]]),
    tuck: 0.04, lean: 0.045, scoop: 0.018, flare: 0.034, crown: 0.04, hoodLine: 0.026, soft: 0.06, crease: () => 1.0,
    bed: (x, y, z) => box(x, y - floor - 0.5, z + 1.86, 0.82, 0.5, 0.8, 0.05),
    grilles: [(x, y) => pane(x, y, -0.56, 0.56, 0.76, 0.99, 0.05)],
    barKind: METAL, bars: [(x, y) => pane(x, y, -0.55, 0.55, 0.86, 0.892, 0.01)],
    head: (a, y, z) => { const t = 2.77 - z; return max(0.62 - a, abs(y - 0.905) - 0.09 + 0.03 * t, t - 0.36); },
    beams: [(a, y) => pane(a, y, 0.66, 0.82, 0.915, 0.97, 0.02), (a, y) => pane(a, y, 0.66, 0.82, 0.84, 0.895, 0.02)], split: 1.0,
    rearLamp: (a, y, z) => max(0.84 - a, abs(y - 0.97) - 0.15, z + 2.62),
    reverse: (a, y) => pane(a, y, 0.86, 1.0, 0.92, 0.965, 0.01),
    trim: curve([[-2.8, 0.5], [-2.3, 0.5], [2.2, 0.5], [2.8, 0.47]]),
    opening: [[1.22, belt + 0.02], [0.82, 1.64], [0.5, 1.735], [0, 1.745], [-0.62, 1.725], [-0.72, belt + 0.06], [-0.4, belt + 0.02]],
    panes: [[[1.12, belt + 0.04], [0.8, 1.615], [0.5, 1.712], [0.18, 1.72], [0.18, belt + 0.04]], [[0.09, belt + 0.04], [0.09, 1.72], [-0.59, 1.702], [-0.68, belt + 0.075], [-0.4, belt + 0.04]]],
    cowl: 0.04, screenTop: 1.775, sill: 0.09, rearTop: 1.66, rearFrom: -0.7,
    mirror: [1.08, 1.28, 1.06], handles: [[0.33, 1.05], [-0.55, 1.05]], handle: DARK,
    frontPlate: [0.57, 2.84], rearPlate: [0.72, -2.75],
    more: ({ lower }) => [
      [(x, y, z) => both(both(lower(x, y, z) - 0.04, abs(y - 0.55) - 0.08, 0.04), z + 2.5, 0.03), [-0.03, 0.44, -2.9, 1.08, 0.66, -2.44], 0.014, METAL, [], 0.004],
      [(x, y, z) => both(both(lower(x, y, z) - 0.04, abs(y - 0.57) - 0.085, 0.04), 2.45 - z, 0.03), [-0.03, 0.46, 2.38, 1.08, 0.68, 2.92], 0.014, METAL, [], 0.004],
      [(x, y, z) => box(x, y - 1.06, z + 2.752, 0.1, 0.022, 0.014, 0.01), [-0.03, 1.02, -2.79, 0.13, 1.1, -2.72], 0.011, DARK, [], 0.003],
      [(x, y, z) => box(x - 0.94, y - 0.4, z - 0.3, 0.06, 0.022, 0.92, 0.02), [0.85, 0.36, -0.68, 1.03, 0.45, 1.26], 0.014, DARK, [], 0.004],
    ],
    seams: [
      [[[1.4, 1.16, 1.22], [1.4, 0.8, 1.25], [1.4, 0.62, 1.2], [1.4, 0.54, 1.12], [1.4, 0.54, 0.2]], [1, 0, 0]],
      [[[1.4, 1.18, 0.13], [1.4, 0.7, 0.12], [1.4, 0.54, 0.15]], [1, 0, 0]],
      [[[1.4, 0.54, 0.15], [1.4, 0.54, -0.66], [1.4, 0.62, -0.72], [1.4, 1.18, -0.74]], [1, 0, 0]],
      [[[1.4, 1.2, -0.98], [1.4, 0.4, -0.98]], [1, 0, 0]],
      [[[0.84, 1.6, 1.4], [0.84, 1.6, 2.2], [0.78, 1.6, 2.48], [0.5, 1.6, 2.6], [0, 1.6, 2.63]], [0, 1, 0]],
      [[[0.81, 1.165, -4], [0.81, 0.67, -4], [0, 0.67, -4]], [0, 0, -1]],
    ],
  });
};

export const bus = () => {
  const front = 3.1, back = -2.75, radius = 0.48, H = 3.08, W = 1.275, end = 5.9;
  const wheelAt = (y, z) => hypot(y - radius, z - (z > 0 ? front : back)), wall = (y) => W - 0.07 * max(0, (y - 1.2) / 1.9) ** 2;
  const nose = (x, y) => end - 0.02 - 0.17 * clamp((y - 1.0) / 2) ** 2 - 0.16 * (abs(x) / W) ** 3, tail = (y) => -end + 0.02 + 0.05 * clamp((y - 1.2) / 1.9) ** 2;
  const body = (x, y, z) => cut(both(both(both(abs(x) - wall(y), y - H + 0.05 * (x / W) ** 2, 0.22), z - nose(x, y), 0.2), max(tail(y) - z, 0.3 - y), 0.12), max(wheelAt(y, z) - radius - 0.07, 0.88 - abs(x)), 0.015);
  const side = (x, y, z) => max(wall(y) - 0.03 - abs(x), z - 5.62), nosed = (x, y, z) => 5.45 - z, stern = (x, y, z) => z + 5.7;
  const doors = [[4.02, 5.2], [-0.72, 0.62]], posts = [-5.3, -4.05, -2.8, -1.55, -0.86, 0.76, 2.0, 3.2, 3.9];
  const on = (zone, f, kind) => [(x, y, z) => max(zone(x, y, z), f(x, y, z)), kind];
  const windows = posts.slice(1).map((z, i) => [posts[i] + 0.035, z - 0.035]).filter(([a, b]) => !doors.some(([c, d]) => a < d && b > c));
  const lamp = (y0, y1) => (x, y) => pane(abs(x), y, 0.72, 1.12, y0, y1, 0.06);
  const stains = [
    [(x, y, z) => max(wheelAt(y, z) - radius - 0.066, abs(x) - wall(y) + 0.02), DARK], [(x, y) => y - 0.42, DARK],
    on(side, (x, y, z) => pane(z, y, -5.34, 5.3, 1.2, 2.56, 0.08), HOUSING),
    ...windows.map(([a, b]) => on(side, (x, y, z) => pane(z, y, a, b, 1.25, 2.51, 0.05), GLASS)),
    ...doors.flatMap(([a, b]) => { const m = (a + b) / 2; return [on(side, (x, y, z) => pane(z, y, a, b, 0.42, 2.56, 0.04), DARK), ...[[a + 0.05, m - 0.025], [m + 0.025, b - 0.05]].map(([c, d]) => on(side, (x, y, z) => pane(z, y, c, d, 0.52, 2.46, 0.05), GLASS))]; }),
    on(nosed, (x, y) => pane(x, y, -1.3, 1.3, 1.02, 2.9, 0.12), HOUSING), on(nosed, (x, y) => pane(x, y, -1.13, 1.13, 1.08, 2.46, 0.1), GLASS), on(nosed, (x, y) => pane(x, y, -0.82, 0.82, 2.56, 2.8, 0.03), DARK),
    on(nosed, lamp(0.62, 0.84), HOUSING), ...[0.82, 1.0].flatMap((a) => [[0.075, METAL], [0.05, HEAD]].map(([r, k]) => on(nosed, (x, y) => hypot(abs(x) - a, y - 0.73) - r, k))),
    on(nosed, (x, y) => pane(x, y, -0.55, 0.55, 0.62, 0.8, 0.04), DARK),
    on(stern, (x, y) => pane(x, y, -0.95, 0.95, 1.75, 2.62, 0.1), HOUSING), on(stern, (x, y) => pane(x, y, -0.9, 0.9, 1.8, 2.57, 0.08), GLASS),
    on(stern, (x, y) => pane(x, y, -0.8, 0.8, 0.78, 1.5, 0.05), HOUSING),
    on(stern, (x, y) => pane(abs(x), y, 0.94, 1.12, 0.82, 1.5, 0.04), HOUSING), on(stern, (x, y) => pane(abs(x), y, 0.955, 1.105, 1.16, 1.485, 0.03), TAIL), on(stern, (x, y) => pane(abs(x), y, 0.955, 1.105, 1.0, 1.145, 0.03), AMBER), on(stern, (x, y) => pane(abs(x), y, 0.955, 1.105, 0.835, 0.985, 0.03), HEAD),
  ];
  const slats = (x, y, z) => { let d = 9; for (let i = 0; i < 6; i++) d = min(d, box(x, y - 0.86 - i * 0.11, z + end - 0.02, 0.74, 0.018, 0.02, 0.012)); return d; };
  const mirror = (x, y, z) => join(box(x - 1.4, y - 2.0, z - 5.72, 0.1, 0.2, 0.06, 0.05), rod(x, y, z, [1.14, 2.42, 5.55], [1.38, 2.2, 5.72], 0.025), 0.03);
  const pieces = [
    solid(body, [-0.05, 0.2, -end - 0.1, W + 0.08, H + 0.1, end + 0.1], 0.027, PAINT, stains, 0.008),
    solid(slats, [-0.03, 0.8, -end - 0.05, 0.8, 1.5, -end + 0.1], 0.016, DARK, [], 0.004),
    solid(mirror, [1.05, 1.7, 5.45, 1.56, 2.52, 5.88], 0.018, DARK, [[(x, y, z) => max(z - 5.68, pane(x, y, 1.32, 1.48, 1.83, 2.17, 0.03)), GLASS]], 0.005),
    solid((x, y, z) => box(x, y - H - 0.02, z + 2.6, 0.85, 0.13, 1.35, 0.09), [-0.05, H - 0.2, -4.05, 0.95, H + 0.2, -1.15], 0.035, PAINT, [], 0.01),
    solid((x, y, z) => box(x, y - H - 0.0, z - 1.9, 0.5, 0.09, 0.55, 0.07), [-0.05, H - 0.2, 1.25, 0.6, H + 0.14, 2.55], 0.03, PAINT, [], 0.01),
    ...[[0.5, end - 0.03], [0.6, -end + 0.01]].map(([y, z]) => solid((x, v, u) => box(x, v - y, u - z, 0.26, 0.056, 0.012, 0.005), [-0.03, y - 0.09, z - 0.04, 0.3, y + 0.09, z + 0.04], 0.014, DARK, [[(x, v) => pane(x, v, -0.252, 0.252, y - 0.048, y + 0.048, 0.004), PLATE], letters(y)], 0.003)),
  ];
  for (const [path, way] of [[[[2, 0.5, 5.5], [2, 0.5, 5.25]], [1, 0, 0]], [[[2, 1.12, -5.6], [2, 1.12, -0.8]], [1, 0, 0]], [[[2, 1.12, 0.7], [2, 1.12, 3.95]], [1, 0, 0]], ...[-4.6, -3.5, 1.35, 2.35].map((z) => [[[2, 1.12, z], [2, 0.43, z]], [1, 0, 0]]), [[[0, 0.95, 7], [1.2, 0.95, 7]], [0, 0, 1]], [[[0, 0.7, -7], [1.2, 0.7, -7]], [0, 0, -1]], [[[0, 1.62, -7], [1.2, 1.62, -7]], [0, 0, -1]]]) pieces.push(seam(body, path, way, 0.005));
  const w = wheel(radius, 0.3, 8, 0.62, 0.016), scene = (x, y, z) => min(body(x, y, z), y + 0.02);
  return { shell: gather(pieces.slice(0, 1), scene), trim: gather(pieces.slice(1), scene), wheel: w, track: W - 0.19, radius, width: 0.3, rim: 0.62, spokes: 8, front, back };
};

/** A wheel for a distance: a tire around flat spokes, or around a plain disc. */
function hoop(r, width, rim, spokes, plain = 0) {
  const m = { position: [], normal: [], kind: [], shade: [], index: [] }, face = width / 2, R = r * rim, half = 0.03 * (r / 0.33) * (5 / (spokes || 5)) ** 0.6, pitch = (2 * Math.PI) / (spokes || plain);
  const turns = Array.from({ length: spokes || plain }, (_, i) => (spokes ? [i * pitch - half / R, i * pitch + half / R, (i + 0.5) * pitch] : [i * pitch])).flat(), sides = turns.length;
  const put = (x, q, a, nx, ny, kind, shade) => { const l = hypot(nx, ny); m.position.push(x, q * Math.sin(a), q * Math.cos(a)); m.normal.push(nx / l, (ny / l) * Math.sin(a), (ny / l) * Math.cos(a)); m.kind.push(kind); m.shade.push(shade); return m.kind.length - 1; };
  const face3 = (a, b, c) => m.index.push(a, c, b);
  const rows = [[-face * 0.8, r, 0, 1], [face * 0.8, r, 0.25, 1], [face, r * 0.9, 1, 0.3], [face, R, 1, 0]].map(([x, q, nx, ny]) => turns.map((a) => put(x, q, a, nx, ny, TIRE, 0.8)));
  for (let k = 0; k < 3; k++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides, [p, q] = [rows[k], rows[k + 1]]; face3(p[i], p[j], q[i]); face3(q[i], p[j], q[j]); }
  const back = turns.map((a) => put(-face * 0.8, r, a, -1, 0, TIRE, 0.4));
  for (let i = 1; i < sides - 1; i++) face3(back[0], back[i + 1], back[i]);
  const ring = (kind) => turns.map((a) => put(face, R, a, 1, 0, kind, 0.8)), edge = ring(RIM);
  if (!spokes) { for (let i = 1; i < sides - 1; i++) face3(edge[0], edge[i], edge[i + 1]); return m; }
  // Spokes meet in the corners of the hub, and the gaps between them are dark.
  const gap = ring(DARK), corners = (kind) => Array.from({ length: spokes }, (_, i) => put(face, half / Math.sin(pitch / 2), (i + 0.5) * pitch, 1, 0, kind, 0.8)), hub = corners(RIM), dark = corners(DARK);
  for (let i = 1; i < spokes - 1; i++) face3(hub[0], hub[i], hub[i + 1]);
  for (let i = 0; i < spokes; i++) {
    const before = (i + spokes - 1) % spokes, k = i * 3, next = (k + 3) % sides;
    face3(hub[before], edge[k], edge[k + 1]); face3(hub[before], edge[k + 1], hub[i]);
    face3(dark[i], gap[k + 1], gap[k + 2]); face3(dark[i], gap[k + 2], gap[next]);
  }
  return m;
}

const add = (into, m, at = [0, 0, 0], hub = [0, 0]) => {
  const from = into.kind.length;
  for (let i = 0; i < m.position.length; i++) { into.position.push(m.position[i] + at[i % 3]); into.normal.push(m.normal[i]); }
  for (let i = 0; i < m.kind.length; i++) { into.kind.push(m.kind[i]); into.shade.push(m.shade[i]); into.hub.push(...hub); }
  for (const i of m.index) into.index.push(from + i);
};
/** Leave out what nobody sees from there, and join materials that look alike. */
const plainer = (m, drop, same) => {
  const kind = m.kind.map((k) => same[k] ?? k), index = [], P = m.position, one = new Map(), out = { ...m, kind, index };
  const id = (i) => { const key = `${P[i * 3]},${P[i * 3 + 1]},${P[i * 3 + 2]},${kind[i]}`; if (!one.has(key)) one.set(key, i); return one.get(key); };
  for (let i = 0; i < m.index.length; i += 3) {
    const [a, b, c] = m.index.slice(i, i + 3);
    if (drop.includes(m.kind[a])) continue;
    index.push(id(a), id(b), id(c));
  }
  return out;
};

const FAR = { [FRAME]: GLASS, [REAR_CASE]: TAIL, [REVERSE]: TAIL };

/** The three sizes of a vehicle: beside you, down the street, and far away. */
export async function levels(v, budget) {
  const own = gather([v.wheel.pieces], v.wheel.shape, false, 0.12), out = [];
  const middle = await reduce(plainer(v.shell, [], { [METAL]: HEAD }), budget[1], 0.02);
  const bodies = [
    [await reduce(plainer(v.shell, [], detail), budget[0], 0.0016, 0.12, [HEAD, METAL]), await reduce(plainer(v.trim, [], {}), budget[0] / 4, 0.0018)],
    [plainer(middle, [], detail), await reduce(plainer(v.trim, [SEAM], {}), budget[1] / 5, 0.03)],
    [await reduce(plainer(middle, [], FAR), budget[2], 0.06)],
  ];
  const wheels = [await reduce(plainer(own, [], {}), 1900, 0.004, 0.08), hoop(v.radius, v.width, v.rim, v.spokes), hoop(v.radius, v.width, v.rim, 0, 8)];
  for (let i = 0; i < 3; i++) {
    const all = { position: [], normal: [], kind: [], shade: [], hub: [], index: [] };
    for (const m of bodies[i]) add(all, m);
    for (const z of [v.front, v.back]) add(all, wheels[i], [v.track, v.radius, z], [v.radius, z]);
    out.push(all);
  }
  return out;
}

export const MAKE = { saloon, hatchback, pickup, offroad, bus };
export const BUDGET = [6800, 1000, 490];
if (process.argv[1]?.endsWith("traffic.mjs")) {
  const cars = [], chunks = [];
  let at = 0;
  /** Neighbors are alike, so their differences pack smaller. The site adds them up again. */
  const steps = (a, width) => a.map((v, i) => (i < width ? v : v - a[i - width]));
  const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - (b.length % 4)) % 4), from = at; chunks.push(b, pad); at += b.length + pad.length; return [from, a.length]; };
  for (const [id, make] of Object.entries(MAKE)) {
    const lods = await levels(make(), BUDGET);
    const reach = lods[0].position.reduce((m, v, i) => (i % 3 === 2 ? [min(m[0], v), max(m[1], v)] : m), [0, 0]);
    cars.push({ id, long: reach[1] - reach[0], lods: lods.map((m) => ({
      pos: put(steps(Int16Array.from(m.position, (v) => Math.round(v * 4000)), 3)),
      // Reflections show rounding in the normals as rings, so they get 12 bits. The fourth number is the baked shade.
      nor: put(steps(Int16Array.from(m.kind.flatMap((_, i) => [...m.normal.slice(i * 3, i * 3 + 3), m.shade[i]]), (v) => Math.round(clamp(v, -1, 1) * 2047)), 4)),
      part: put(Uint8Array.from(m.kind)), hub: put(Int16Array.from(m.hub, (v) => Math.round(v * 4000))), index: put(steps(Uint16Array.from(m.index), 1)),
    })) });
    console.log(id, `${(reach[1] - reach[0]).toFixed(2)} m`, lods.map((m) => `${(m.index.length / 3) * 2} triangles`).join(", "));
  }
  let head = Buffer.from(JSON.stringify({ cars })); head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 32)]);
  const size = Buffer.alloc(4); size.writeUInt32LE(head.length);
  const file = gzipSync(Buffer.concat([size, head, ...chunks]), { level: 9 });
  writeFileSync(new URL("../../public/drive/traffic.bin", import.meta.url), file);
  console.log(`traffic.bin: ${(file.length / 1000).toFixed(0)} KB`);
}
