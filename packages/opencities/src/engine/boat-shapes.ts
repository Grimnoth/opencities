import * as THREE from "three";
import { BOATS } from "./boat-kinds.mjs";

type P = [across: number, up: number, along: number];

/** What a triangle belongs to, for the shader. A hull's corners add how high up the side they are, from 0 at the water to 0.4 at the deck. */
export const HULL = 0, DECK = 1, CABIN = 2, GLASS = 3, MAST = 4, COVER = 5, TEAK = 6, MOTOR = 7, STEEL = 8, FENDER = 9;

/** Triangles with the part each belongs to. Corners of one round piece share their shading. */
class Shape {
  position: number[] = []; part: number[] = []; round: number[] = []; pieces = 0;
  tri(what: number, a: P, b: P, c: P, round = 0, up?: [number, number, number]) {
    this.position.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) { this.part.push(up ? what + Math.min(Math.max(up[i], 0), 1) * 0.4 : what); this.round.push(round); }
  }
  quad(what: number, a: P, b: P, c: P, d: P, round = 0) { this.tri(what, a, b, c, round); this.tri(what, a, c, d, round); }
  /** A sheet through rows of points. `smooth` shades it as one curved surface. */
  sheet(what: number, rows: P[][], smooth = true, ups?: number[]) {
    const id = smooth ? ++this.pieces : 0;
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) {
      const [a, b, c, d] = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]], u = ups?.[j] ?? 0, v = ups?.[j + 1] ?? 0;
      this.tri(what, a, b, c, id, ups && [u, v, v]); this.tri(what, a, c, d, id, ups && [u, v, u]);
    }
  }
  /** A block that can be narrower at its top, and lean at its front and back. */
  block(what: number, z0: number, z1: number, y0: number, y1: number, low: number, high: number, front = 0, back = 0, top = what, frontLow = low, frontHigh = high) {
    const a: P[] = [[-low, y0, z0], [low, y0, z0], [frontLow, y0, z1], [-frontLow, y0, z1]], b: P[] = [[-high, y1, z0 + back], [high, y1, z0 + back], [frontHigh, y1, z1 - front], [-frontHigh, y1, z1 - front]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(what, a[i], b[i], b[j], a[j]); }
    this.quad(top, b[0], b[3], b[2], b[1]);
  }
  /** A round pole or rope through some points, `r` thick at the start and `end` at the finish. */
  tube(what: number, line: P[], r: number, sides = 5, end = r) {
    const rows = line.map((p, i) => {
      const a = line[Math.max(i - 1, 0)], b = line[Math.min(i + 1, line.length - 1)], way = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), one = new THREE.Vector3(...(Math.abs(way.y) > 0.9 ? [0, 0, 1] : [0, 1, 0]) as P).cross(way).normalize(), two = way.clone().cross(one), wide = r + ((end - r) * i) / (line.length - 1);
      return Array.from({ length: sides + 1 }, (_, k): P => { const t = ((k % sides) / sides) * Math.PI * 2, c = Math.cos(t) * wide, s = Math.sin(t) * wide; return [p[0] + one.x * c + two.x * s, p[1] + one.y * c + two.y * s, p[2] + one.z * c + two.z * s]; });
    });
    this.sheet(what, rows);
  }
  /** A body that is round across, from a list of [along, how wide, how low, how high]. */
  loaf(what: number, cuts: [number, number, number, number][], across = 0, steps = 6, square = 0.5) {
    const rows = cuts.map(([z, w, y0, y1]) => Array.from({ length: steps + 1 }, (_, k): P => { const t = (k / steps) * Math.PI, c = Math.cos(t), s = Math.sin(t); return [across + w * Math.sign(c) * Math.abs(c) ** square, y0 + (y1 - y0) * s ** square, z]; }));
    this.sheet(what, rows);
    for (const r of [rows[0], rows[rows.length - 1]]) { const m: P = [across, cuts[r === rows[0] ? 0 : cuts.length - 1][2], r[0][2]]; for (let k = 0; k < steps; k++) this.tri(what, m, r[k], r[k + 1]); }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), p = this.position, normal = new Float32Array(p.length), sums = new Map<string, number[]>(), keys: string[] = [];
    for (let i = 0; i < p.length; i += 9) {
      const u = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], v = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (let k = 0; k < 3; k++) {
        const at = i / 3 + k, r = this.round[at], key = r ? `${r},${Math.round(p[i + k * 3] * 1e5)},${Math.round(p[i + k * 3 + 1] * 1e5)},${Math.round(p[i + k * 3 + 2] * 1e5)}` : `${at}`, s = sums.get(key);
        keys[at] = key;
        if (s) for (let q = 0; q < 3; q++) s[q] += n[q]; else sums.set(key, [...n]);
      }
    }
    keys.forEach((k, i) => { const n = sums.get(k)!, l = Math.hypot(...n) || 1; for (let q = 0; q < 3; q++) normal[i * 3 + q] = n[q] / l; });
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("aPart", new THREE.Float32BufferAttribute(this.part, 1));
    g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
    return g;
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t, ease = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/** The side of a hull: `u` runs from the stern to the bow and `v` from the water up to the deck. */
function hullOf(name: string) {
  const wide = BOATS.find((b) => b.name === name)!.wide / 2, sail = name === "sail", stern = sail ? 0.1 : 0.115, bow = sail ? 0.135 : name === "open" ? 0.15 : 0.165, rake = sail ? 0.075 : 0.12, tail = sail ? 0.2 : 0.07;
  const deck = (u: number) => stern + (bow - stern) * u * u, beam = (u: number) => wide * (u < 0.45 ? 1 - tail * ((0.45 - u) / 0.45) ** 2 : 1 - ((u - 0.45) / 0.55) ** (sail ? 2.3 : 2.7));
  const side = (u: number, v: number, k = 1): P => {
    // Full and round in the middle, and sharp with sides that lean out at the bow.
    const h = Math.max(v, 0), full = sail ? 0.8 + 0.2 * Math.sqrt(h) - Math.max(-v, 0) * 0.5 : 0.84 + 0.16 * h - Math.max(-v, 0) * 0.3, sharp = 0.35 + 0.65 * h ** 1.4 - Math.max(-v, 0) * 0.4, y = v < 0 ? v * 0.1 : v * deck(u);
    return [k * beam(u) * mix(full, sharp, ease(0.4, 1, u)), y, -0.5 + (sail ? 0.035 * h * (1 - u) : 0) + u * (1 - rake * (1 - v) - (sail ? 0 : 0))];
  };
  /** How far the side is from the middle at some height, where the hull is `z` along. */
  const beyond = (z: number, y: number) => {
    let u = z + 0.5;
    for (let i = 0; i < 6; i++) u += z - side(u, y / deck(u))[2];
    return side(u, y / deck(u))[0];
  };
  /** How far along `u` lies at the deck. */
  return { wide, deck, beam, side, beyond, at: (z: number) => z + 0.5 };
}

/** A boat 1 m long with its bow at +z and the water at 0. `rig` is only the mast and what hangs on it. `fine` is the boat as seen from a dock, with its rails, ropes and windows. */
export function boatShape(name: string, rig = false, fine = false) {
  const s = new Shape(), { wide, deck, beam, side, beyond, at } = hullOf(name), sail = name === "sail", open = name === "open";
  if (sail && rig) {
    const top = 1.28, r = fine ? 0.0062 : 0.0075;
    s.tube(MAST, [[0, 0.13, 0.084], [0, top * 0.75, 0.082], [0, top, 0.079]], r, fine ? 8 : 4, r * 0.65);
    s.tube(MAST, [[0, 0.262, 0.075], [0, 0.25, -0.35]], fine ? 0.0055 : 0.007, fine ? 6 : 3);
    // The sail lies folded on the boom under a cover, and the one in front is rolled around its stay.
    s.loaf(COVER, [[-0.34, 0.004, 0.252, 0.268], [-0.25, 0.012, 0.253, 0.283], [-0.05, 0.017, 0.258, 0.305], [0.055, 0.017, 0.26, 0.335], [0.07, 0.01, 0.262, 0.37]], 0, fine ? 8 : 4, 0.8);
    s.tube(COVER, [[0, 0.165, 0.475], [0, 0.35, 0.406], [0, 0.85, 0.219], [0, 1.2, 0.089]], fine ? 0.0056 : 0.005, fine ? 7 : 3, 0.0028);
    for (const [y, w] of [[0.55, 0.1], [0.88, 0.075]]) s.tube(MAST, [[-w, y + 0.012, 0.07], [0, y, 0.083], [w, y + 0.012, 0.07]], fine ? 0.0028 : 0.004, fine ? 5 : 3);
    if (fine) {
      const wire = 0.0009;
      for (const k of [-1, 1]) {
        s.tube(STEEL, [[k * wide * 0.94, 0.12, 0.06], [k * 0.1, 0.562, 0.07], [k * 0.075, 0.892, 0.07], [0, 1.25, 0.08]], wire, 3);
        s.tube(STEEL, [[k * wide * 0.92, 0.12, 0.09], [0, 0.55, 0.083]], wire, 3);
        s.tube(STEEL, [[k * wide * 0.6, 0.12, -0.47], [0, 0.4, -0.4]], wire, 3);
        s.tube(COVER, [[k * 0.012, 0.29, -0.2], [k * 0.05, 0.558, 0.075]], wire * 0.7, 3);
      }
      s.tube(STEEL, [[0, 0.4, -0.4], [0, 1.275, 0.075]], wire, 3);
      s.tube(STEEL, [[0, 0.26, -0.3], [0, 0.12, -0.33]], 0.0018, 3);
      s.tube(STEEL, [[0, top, 0.079], [0, top + 0.05, 0.079]], 0.0008, 3);
      s.block(MAST, 0.05, 0.1, top + 0.004, top + 0.007, 0.002, 0.002);
    }
    return s.geometry();
  }
  // The hull is one curved surface on each side.
  const long = fine ? [0, 0.08, 0.18, 0.3, 0.42, 0.52, 0.6, 0.67, 0.74, 0.8, 0.86, 0.91, 0.95, 0.98, 1] : [0, 0.25, 0.5, 0.7, 0.86, 1], high = fine ? [-0.4, 0, 0.2, 0.4, 0.6, 0.8, 1] : [-0.4, 0.45, 1];
  for (const k of [-1, 1]) s.sheet(HULL, (k > 0 ? long : [...long].reverse()).map((u) => high.map((v) => side(u, v, k))), true, high);
  const back = high.map((v) => [side(0, v, -1), side(0, v, 1)]);
  s.sheet(open || !sail ? HULL : HULL, back, false);
  // The deck ends at a well, where people sit.
  const well = open ? [-0.4, 0.3] : sail ? [-0.46, -0.2] : [-0.485, -0.24], floor = open ? 0.05 : 0.07, room = open ? 0.8 : sail ? 0.5 : 0.84, crown = (z: number, f: number) => deck(at(z)) + (1 - f * f) * wide * 0.06 * Math.min(beam(at(z)) / wide, 1), spot = (z: number, f: number): P => [f * beam(at(z)), crown(z, f), Math.max(z, side(0, 1)[2])];
  const stops = [...new Set([...long.map((u) => u - 0.5), ...well])].sort((a, b) => a - b), steps = fine ? [-1, -0.9, -0.5, 0, 0.5, 0.9, 1] : [-1, 1], inner = (z: number) => room * (open ? Math.min(1, beam(at(z)) / wide + 0.05) : 1);
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i], stops[i + 1]], hole = fine && a >= well[0] - 1e-6 && b <= well[1] + 1e-6;
    if (!hole) { s.sheet(!fine && (open || b <= well[1] + 1e-6) && !(!sail && !open && a > -0.25) ? TEAK : DECK, [a, b].map((z) => steps.map((f) => spot(z, f))), false); continue; }
    for (const k of [-1, 1]) {
      const e = (z: number, y?: number): P => [k * inner(z) * beam(at(z)) * 0.98, y ?? crown(z, 1) + 0.003, Math.max(z, side(0, 1)[2])];
      s.quad(DECK, spot(a, k), spot(b, k), e(b), e(a)); s.quad(CABIN, e(a), e(b), e(b, floor), e(a, floor));
      if (sail) { const seat = (z: number, y: number): P => [k * 0.5 * room * beam(at(z)), y, z]; s.quad(TEAK, e(a, 0.095), e(b, 0.095), seat(b, 0.095), seat(a, 0.095)); s.quad(CABIN, seat(a, 0.095), seat(b, 0.095), seat(b, floor), seat(a, floor)); }
    }
    s.quad(TEAK, [-inner(a) * beam(at(a)), floor, a], [inner(a) * beam(at(a)), floor, a], [inner(b) * beam(at(b)), floor, b], [-inner(b) * beam(at(b)), floor, b]);
    for (const z of [a, b]) if (z === well[0] || z === well[1]) { const w = inner(z) * beam(at(z)); s.quad(CABIN, [-w, floor, z], [w, floor, z], [w, deck(at(z)) + 0.004, z], [-w, deck(at(z)) + 0.004, z]); }
  }
  const rail = (from: number, to: number, up: number, n: number, k: number, inset = 0.95): P[] => Array.from({ length: n + 1 }, (_, i) => { const z = mix(from, to, i / n); return [k * beam(at(z)) * inset, deck(at(z)) + up, z]; });
  if (fine) {
    // A raised edge along the deck, cleats for ropes, and fenders over the side.
    for (const k of [-1, 1]) {
      s.tube(sail ? TEAK : STEEL, rail(-0.46, 0.485, 0.002, 14, k, 1), 0.0028, 4);
      for (const z of [-0.42, 0.02, 0.34]) { const y = deck(at(z)) + 0.006, x = k * beam(at(z)) * 0.88; s.block(STEEL, z - 0.011, z + 0.011, y, y + 0.003, 0, 0); s.tube(STEEL, [[x, y, z - 0.011], [x, y + 0.002, z], [x, y, z + 0.011]], 0.0016, 4); }
      for (const z of open ? [-0.25, 0.05] : [-0.32, -0.12, 0.08]) {
        // They lie against the side, which leans in below the deck.
        const y = deck(at(z)), r = 0.0085, hang = (down: number): P => [k * (beyond(z, y - down) + r * 0.9), y - down, z];
        s.tube(FENDER, [0.075, 0.055, 0.03, 0.012].map(hang), r, 7);
        s.tube(FENDER, [hang(0.014), [k * beam(at(z)), y + 0.003, z], [k * beam(at(z)) * 0.97, y + 0.012, z]], 0.0009, 3);
      }
    }
    // The anchor on its roller.
    if (!open) { const y = deck(1); s.block(STEEL, 0.44, 0.507, y + 0.003, y + 0.009, 0.007, 0.007); s.tube(STEEL, [[0, y + 0.012, 0.44], [0, y + 0.006, 0.515], [0, y - 0.02, 0.503]], 0.0028, 4); s.block(STEEL, 0.49, 0.512, y - 0.026, y - 0.014, 0.014, 0.004); }
  }
  /** Rails around the bow: posts, and a pipe or wire along their tops. */
  const railing = (from: number, up: number, posts: number, wires: number[], thick: number) => {
    for (const k of [-1, 1]) {
      for (let i = 0; i < posts; i++) { const z = mix(from, 0.45, i / (posts - 1)), [p] = rail(z, z, 0, 1, k); s.tube(STEEL, [p, [p[0], p[1] + up, z + 0.004]], thick, 4); }
      for (const y of wires) s.tube(STEEL, rail(from, 0.45, up * y, 10, k), y === 1 ? thick * 0.8 : thick * 0.45, 3);
    }
    const [a, b] = [-1, 1].map((k) => rail(0.45, 0.45, up, 1, k)[0]);
    s.tube(STEEL, [a, [a[0] * 0.6, a[1], 0.485], [0, a[1], 0.497], [b[0] * 0.6, b[1], 0.485], b], thick, 5);
  };
  if (sail) {
    if (!fine) {
      s.block(CABIN, -0.18, 0.26, 0.1, 0.172, wide * 0.62, wide * 0.54, 0.05, 0, CABIN, wide * 0.42, wide * 0.34);
      for (const k of [-1, 1]) s.quad(GLASS, [k * wide * 0.6, 0.128, -0.1], [k * wide * 0.52, 0.128, 0.13], [k * wide * 0.5, 0.155, 0.12], [k * wide * 0.572, 0.155, -0.1]);
      s.block(COVER, -0.24, -0.14, 0.16, 0.225, wide * 0.56, wide * 0.42, 0.045, 0);
    } else {
      // The low cabin has rounded edges, small windows in its sides and hatches on top.
      const cuts: [number, number, number, number][] = [[-0.2, 0.63, 0.1, 0.172], [-0.05, 0.62, 0.1, 0.174], [0.08, 0.56, 0.1, 0.17], [0.18, 0.47, 0.1, 0.16], [0.25, 0.37, 0.1, 0.145], [0.29, 0.27, 0.11, 0.128]];
      s.loaf(CABIN, cuts.map(([z, w, a, b]) => [z, w * wide, a, b]), 0, 10, 0.34);
      const cabin = (z: number) => { const i = Math.max(cuts.findIndex((c) => c[0] >= z), 1), a = cuts[i - 1], b = cuts[i]; return mix(a[1], b[1], (z - a[0]) / (b[0] - a[0])) * wide; };
      for (const k of [-1, 1]) for (const [a, b] of [[-0.15, -0.085], [-0.06, 0.005], [0.03, 0.08], [0.105, 0.14]]) {
        const x = (z: number, y: number) => k * (cabin(z) * (y > 0.145 ? 0.965 : 0.99) + 0.0012), pts: P[] = [[a, 0.138], [a + 0.006, 0.13], [b - 0.006, 0.13], [b, 0.138], [b, 0.145], [b - 0.006, 0.152], [a + 0.006, 0.152], [a, 0.145]].map(([z, y]) => [x(z, y), y, z]);
        for (let i = 1; i + 1 < pts.length; i++) s.tri(GLASS, pts[0], pts[i], pts[i + 1]);
        s.tube(STEEL, [...pts, pts[0]], 0.0011, 3);
      }
      s.block(GLASS, 0.0, 0.045, 0.172, 0.178, 0.022, 0.021); s.block(GLASS, 0.3, 0.34, deck(0.82) + 0.004, deck(0.82) + 0.014, 0.02, 0.018);
      s.block(TEAK, -0.2, -0.08, 0.173, 0.18, 0.026, 0.025);
      for (const k of [-1, 1]) s.tube(TEAK, [[k * wide * 0.4, 0.173, -0.06], [k * wide * 0.38, 0.18, -0.04], [k * wide * 0.3, 0.178, 0.12], [k * wide * 0.29, 0.168, 0.14]], 0.0018, 4);
      // The cloth hood in front of the helm is stretched over hoops and has a window.
      const hood = [[-0.24, 0.59, 0.24], [-0.2, 0.58, 0.243], [-0.17, 0.56, 0.232], [-0.13, 0.52, 0.178]].map(([z, w, y]) => Array.from({ length: 9 }, (_, i): P => { const t = (i / 8) * Math.PI, c = Math.cos(t); return [Math.sign(c) * Math.abs(c) ** 0.5 * w * wide, 0.15 + (y - 0.15) * Math.sin(t) ** 0.5, z]; }));
      s.sheet(COVER, hood);
      s.quad(GLASS, [-wide * 0.3, 0.19, -0.1355], [wide * 0.3, 0.19, -0.1355], [wide * 0.32, 0.224, -0.1625], [-wide * 0.32, 0.224, -0.1625]);
      // The wheel, its post, and winches beside the seats.
      s.tube(STEEL, [[0, 0.07, -0.37], [0, 0.145, -0.365]], 0.006, 6);
      const ring = Array.from({ length: 15 }, (_, i): P => { const t = (i / 14) * Math.PI * 2; return [Math.cos(t) * 0.036, 0.135 + Math.sin(t) * 0.036, -0.378]; });
      s.tube(STEEL, ring, 0.0014, 4); for (const i of [0, 3, 6, 9, 12]) s.tube(STEEL, [[0, 0.135, -0.378], ring[i]], 0.0008, 3);
      for (const k of [-1, 1]) for (const z of [-0.29, -0.24]) s.tube(STEEL, [[k * wide * 0.72, 0.108, z], [k * wide * 0.72, 0.114, z], [k * wide * 0.72, 0.128, z]], 0.0065, 8, 0.0045);
      railing(-0.33, 0.052, 7, [0.52, 1], 0.0011);
      const back: P[] = [[-beam(0.17) * 0.95, 0.165, -0.33], [-beam(0.05) * 0.95, 0.165, -0.44], [0, 0.165, -0.455], [beam(0.05) * 0.95, 0.165, -0.44], [beam(0.17) * 0.95, 0.165, -0.33]];
      s.tube(STEEL, back, 0.0014, 4); s.tube(STEEL, back.map(([x, , z]) => [x, 0.135, z] as P), 0.001, 3);
      for (const p of [back[1], back[2], back[3]]) s.tube(STEEL, [[p[0], 0.1, p[2]], p], 0.0013, 4);
      for (const z of [0.32, 0.385]) s.tube(DECK, [[0, deck(at(z)) + 0.012, z], [0, deck(at(z)) + 0.02, z + 0.004]], 0.006, 6, 0.008);
    }
  } else if (open) {
    s.block(CABIN, -0.1, 0.03, fine ? floor : 0.12, 0.23, 0.05, 0.045, 0.02);
    if (!fine) { s.block(GLASS, 0, 0.03, 0.23, 0.29, 0.05, 0.045, 0.03); s.block(MOTOR, -0.56, -0.5, 0.02, 0.21, 0.035, 0.03); }
    else {
      // A console with a curved screen and a wheel, seats, and an outboard motor.
      s.sheet(GLASS, [0, 1].map((h) => Array.from({ length: 7 }, (_, i): P => { const t = ((i / 6) * 2 - 1) * 1.2; return [Math.sin(t) * 0.052, 0.228 + h * 0.055, 0.012 + Math.cos(t) * 0.03 - 0.028 * h - 0.02]; })));
      s.block(MOTOR, -0.102, -0.099, 0.175, 0.22, 0.036, 0.034);
      const ring = Array.from({ length: 11 }, (_, i): P => { const t = (i / 10) * Math.PI * 2; return [Math.cos(t) * 0.024, 0.19 + Math.sin(t) * 0.022, -0.118 - Math.sin(t) * 0.008]; });
      s.tube(STEEL, ring, 0.0018, 4); s.tube(STEEL, [[0, 0.19, -0.1], [0, 0.19, -0.118]], 0.003, 4);
      s.block(CABIN, -0.23, -0.17, floor, 0.12, 0.052, 0.052); s.loaf(COVER, [[-0.235, 0.056, 0.12, 0.136], [-0.165, 0.056, 0.12, 0.136]], 0, 6, 0.3); s.loaf(COVER, [[-0.238, 0.056, 0.136, 0.2], [-0.225, 0.056, 0.136, 0.2]], 0, 6, 0.3);
      s.block(CABIN, 0.06, 0.12, floor, 0.115, 0.05, 0.05); s.loaf(COVER, [[0.055, 0.052, 0.115, 0.13], [0.125, 0.052, 0.115, 0.13]], 0, 6, 0.3);
      s.loaf(MOTOR, [[-0.585, 0.02, 0.135, 0.185], [-0.572, 0.031, 0.13, 0.212], [-0.53, 0.034, 0.13, 0.225], [-0.495, 0.026, 0.135, 0.2]], 0, 8, 0.6);
      s.block(MOTOR, -0.565, -0.52, -0.05, 0.135, 0.009, 0.014); s.block(MOTOR, -0.525, -0.485, 0.07, 0.135, 0.022, 0.022);
      railing(0.12, 0.035, 4, [1], 0.0016);
    }
  } else if (!fine) {
    s.block(CABIN, -0.24, 0.27, 0.11, 0.185, wide * 0.8, wide * 0.76, 0.05, 0, CABIN, wide * 0.62, wide * 0.56);
    s.block(GLASS, -0.22, 0.2, 0.185, 0.25, wide * 0.75, wide * 0.66, 0.1, 0.02, GLASS, wide * 0.56, wide * 0.56);
    s.block(CABIN, -0.3, 0.11, 0.25, 0.268, wide * 0.74, wide * 0.72, 0.02);
  } else {
    /** The outline of the cabin at one height, seen from above, from the back on one side around the front to the other. */
    const around = (y: number, back: number, front: number, w: number, bend = 0.09): P[] => { const one: P[] = [[w, y, back], [w, y, mix(back, front, 0.35)], [w * 0.97, y, mix(back, front, 0.65)], [w * 0.88, y, front - bend * 0.75], [w * 0.66, y, front - bend * 0.28], [w * 0.34, y, front - bend * 0.05], [0, y, front]]; return [...one, ...one.slice(0, -1).reverse().map(([x, a, b]) => [-x, a, b] as P)]; };
    const low = around(0.11, -0.24, 0.31, wide * 0.8, 0.14), shoulder = around(0.176, -0.24, 0.255, wide * 0.77, 0.12), sill = around(0.185, -0.24, 0.215, wide * 0.735, 0.1), head = around(0.248, -0.22, 0.1, wide * 0.655, 0.07), brow = around(0.251, -0.31, 0.112, wide * 0.7, 0.07), roof = around(0.264, -0.31, 0.107, wide * 0.7, 0.07), lid = around(0.27, -0.3, 0.085, wide * 0.6, 0.06);
    s.sheet(CABIN, [low, shoulder, sill]); s.sheet(GLASS, [sill, head]); s.sheet(CABIN, [brow, roof, lid]);
    const fill = (what: number, ring: P[]) => { for (let i = 0; i + 1 < ring.length - 1 - i; i++) { const j = ring.length - 1 - i; s.quad(what, ring[i], ring[i + 1], ring[j - 1], ring[j]); } };
    fill(CABIN, lid); fill(CABIN, brow); fill(CABIN, sill);
    // Posts between the windows.
    for (const i of [0, 1, 2, 3, 4, 6, 8, 9, 10, 11, 12]) s.tube(CABIN, [sill[i], head[i]], i === 0 || i === 12 ? 0.007 : 0.0032, 4);
    s.quad(GLASS, [-wide * 0.3, 0.075, -0.242], [wide * 0.3, 0.075, -0.242], [wide * 0.3, 0.235, -0.236], [-wide * 0.3, 0.235, -0.236]);
    s.quad(CABIN, [-wide * 0.73, 0.07, -0.24], [wide * 0.73, 0.07, -0.24], [wide * 0.66, 0.25, -0.235], [-wide * 0.66, 0.25, -0.235]);
    // Long windows in the hull, a hatch in front, and wipers.
    for (const k of [-1, 1]) for (const [a, b] of [[0.5, 0.62], [0.65, 0.72]]) { const p = (u: number, v: number): P => { const q = side(u, v, k); return [q[0] + k * 0.0016, q[1], q[2]]; }; const m = (a + b) / 2; s.quad(GLASS, p(a, 0.56), p(m, 0.54), p(m, 0.72), p(a + 0.01, 0.7)); s.quad(GLASS, p(m, 0.54), p(b - 0.01, 0.58), p(b, 0.72), p(m, 0.72)); }
    s.block(GLASS, 0.34, 0.385, deck(0.86) + 0.006, deck(0.86) + 0.014, 0.024, 0.021);
    for (const k of [-1, 1]) s.tube(MOTOR, [[k * wide * 0.2, 0.188, 0.213], [k * wide * 0.32, 0.226, 0.143]], 0.0011, 3);
    // A mast for the radar and radio, seats, and the step at the back.
    for (const k of [-1, 1]) { s.tube(CABIN, [[k * wide * 0.56, 0.266, -0.14], [k * wide * 0.42, 0.31, -0.17], [0, 0.314, -0.172]], 0.0058, 6); s.tube(MAST, [[k * wide * 0.54, 0.27, -0.2], [k * wide * 0.56, 0.45, -0.25]], 0.0014, 4, 0.0006); s.tube(STEEL, [[k * wide * 0.66, deck(0.22), -0.29], [k * wide * 0.66, 0.252, -0.29]], 0.003, 5); s.tube(STEEL, [[k * wide * 0.5, 0.272, 0.05], [k * wide * 0.5, 0.28, 0.02], [k * wide * 0.52, 0.28, -0.07], [k * wide * 0.52, 0.272, -0.1]], 0.0014, 4); }
    s.tube(CABIN, [[0, 0.314, -0.172], [0, 0.32, -0.172], [0, 0.332, -0.172]], 0.022, 10, 0.019); s.tube(MAST, [[0, 0.33, -0.172], [0, 0.375, -0.172]], 0.0016, 4); s.block(CABIN, -0.176, -0.168, 0.375, 0.383, 0.004, 0.004);
    s.block(CABIN, -0.475, -0.43, floor, 0.1, wide * 0.6, wide * 0.6); s.loaf(COVER, [[-0.478, wide * 0.62, 0.1, 0.113], [-0.425, wide * 0.62, 0.1, 0.113]], 0, 6, 0.3); s.loaf(COVER, [[-0.482, wide * 0.62, 0.11, 0.15], [-0.47, wide * 0.62, 0.11, 0.15]], 0, 6, 0.3);
    s.block(TEAK, -0.545, -0.495, 0.026, 0.034, wide * 0.78, wide * 0.84);
    railing(-0.05, 0.055, 6, [0.5, 1], 0.0018);
  }
  return s.geometry();
}
