// Adapted from Jetpack City, flora/body.ts, grow.ts, palms.ts and species/{banyan,ficus,monkeypod}.ts.
// Copyright (c) 2026 dannomayernotabot, MIT (see DATA-LICENSE.md).
import * as THREE from "three";
import { cherryBoughs, crownOf, frondAt, trunkOf } from "../detail.ts";
import { BANYAN, BOTTLEBRUSH, CHERRY, COLUMN, CONE, EVERGREEN, formOf, JACARANDA, KANZAN, LAYERED, LIVEOAK, OLIVE, OPEN, OVAL, PALM, PARASOL, RED, ROUND, SLENDER, SPREADING, STRAWBERRY, UMBRELLA, WEEPING } from "../tree-shapes.mjs";

const CARD = { oval: 0, lobed: 2, big: 4, glossy: 5, fig: 6, pod: 8, fir: 10, skirt: 12, cedar: 13, hemlock: 14, feather: 15 };
const V = THREE.Vector3, TAU = Math.PI * 2, TURN = 2.39996;
const polar = (a: number, r: number, y: number) => new V(Math.cos(a) * r, y, Math.sin(a) * r);
const mix = THREE.MathUtils.lerp;
export type Level = 0 | 1 | 2;
function dice(seed: number) {
  let s = seed * 7919 + 13;
  return (a = 0, b = 1) => mix(a, b, (s = s * 16807 % 2147483647) / 2147483647);
}

/** One mesh for bark and leaves. The last four numbers are exposure, flexibility, phase and bark layer.
 * Keep a conifer bough's attachment height in the unused exposure on wood and negative layer on sprays. */
class Body {
  position: number[] = [];
  normal: number[] = [];
  offset: number[] = [];
  uv: number[] = [];
  leaf: number[] = [];
  bough: number[] = [];
  faces: number[] = [];
  bark: number;
  level: Level;
  whorl = 0;
  constructor(shape: number, level: Level) {
    this.level = level;
    this.bark = shape === SPREADING ? 2 : shape === COLUMN || shape === PARASOL ? 1
      : [SLENDER, OPEN, RED, BANYAN, PALM, CHERRY, KANZAN, STRAWBERRY].includes(shape) ? 3 : 0;
  }
  corner(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, light: number, sway: number, beat: number, off?: THREE.Vector3) {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.offset.push(off?.x ?? 0, off?.y ?? 0, off?.z ?? 0);
    this.uv.push(u, v);
    this.leaf.push(off ? 1 : 0);
    this.bough.push(off ? light : this.whorl, sway, beat, off ? -1 - this.whorl : this.bark);
  }
  /** At street distance a thin fork is narrower than a pixel. Keep its taper, not the whole tube. */
  twig(from: THREE.Vector3, to: THREE.Vector3, radius: number, beat = 0) {
    const d = to.clone().sub(from).normalize(), side = new V(-d.z, 0, d.x).normalize();
    if (!side.lengthSq()) side.set(1, 0, 0);
    side.applyAxisAngle(d, 0.9);
    const n = side.clone().cross(d).normalize(), i = this.leaf.length;
    for (const p of [from, to]) for (const s of [-1, 1]) {
      const end = p === to;
      this.corner(p.clone().addScaledVector(side, radius * s * (end ? 0.35 : 1)), n, s, +end, 1, end ? 0.2 : 0, beat);
    }
    this.faces.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }
  /** Carry the first ring's seam along the bend instead of twisting the bark at each joint. */
  tube(path: THREE.Vector3[], radii: number[], sides: number, beat = 0, sway = 0, flare = 0, fork = 0) {
    if (this.level) {
      const last = path.length - 1;
      if (fork) {
        path = [path[0], path[fork], path[last]];
        radii = [radii[0], radii[fork], radii[last]];
        sides = this.level === 1 ? 5 : 4;
      } else if (flare || (radii[0] >= 0.012 && this.level === 1)) {
        path = [path[0], path[last]];
        radii = [radii[0], radii[last]];
        sides = flare && radii[0] > 0.012 ? (this.level === 1 ? 6 : 4) : 3;
      } else {
        if (radii[0] >= 0.008) this.twig(path[0], path[last], radii[0], beat);
        return;
      }
    }
    const side = new V(1), d = new V(), other = new V(), n = new V(), p = new V();
    const around = Math.max(1, Math.round(radii[0] * 55));
    let far = 0;
    for (let i = 0; i < path.length; i++) {
      d.copy(path[Math.min(i + 1, path.length - 1)]).sub(path[Math.max(i - 1, 0)]).normalize();
      side.addScaledVector(d, -side.dot(d));
      if (side.lengthSq() < 0.0001) side.set(0, 0, 1).addScaledVector(d, -d.z);
      side.normalize(); other.crossVectors(d, side);
      if (i) far += path[i].distanceTo(path[i - 1]);
      for (let j = 0; j <= sides; j++) {
        const a = j / sides * TAU, wider = i ? 1 : 1 + flare * (0.55 + 0.45 * Math.sin(a * 5 + 1) * Math.sin(a * 2 + 0.4));
        n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
        const v = this.leaf.length;
        this.corner(p.copy(path[i]).addScaledVector(n, radii[i] * wider), n, j / sides * around, far * (this.bark === 1 ? 4 : 8), 1, sway * i / (path.length - 1), beat);
        if (i && j) this.faces.push(v - sides - 2, v - sides - 1, v, v, v - 1, v - sides - 2);
      }
    }
  }
  /** One strip along a bough or across a frond. At the last mip there are still eight texels to a tile. */
  blade(tile: number, p: THREE.Vector3, off: THREE.Vector3, n: THREE.Vector3, u: number, v: number, light: number, sway: number, beat: number, bands = 1) {
    const i = this.leaf.length;
    this.corner(p, n, (tile % 4 + 0.0625 + u * 0.875) / 4, (Math.floor(tile / 4) + 0.0625 + v * 0.875) / 4, light, sway, beat, off);
    if (u && v) this.faces.push(i - bands - 2, i - bands - 1, i, i, i - 1, i - bands - 2);
  }
  done() {
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex(this.faces);
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute("aOffset", new THREE.Float32BufferAttribute(this.offset, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("aLeaf", new THREE.Float32BufferAttribute(this.leaf, 1));
    g.setAttribute("aBough", new THREE.Float32BufferAttribute(this.bough, 4));
    return g;
  }
}

/** Keep the ordinary palm's ribs. Arch, fold and twist the two sides away from them. */
function* palm(b: Body, r: ReturnType<typeof dice>) {
  const [fork, radius] = trunkOf(PALM);
  b.tube([new V(0, -0.01), new V(0, 0.06), new V(0, 0.71), new V(0, fork)], [radius * 1.1, radius, 0.014, 0.012], 10, 0, 0, 0.32);
  const steps = b.level ? 3 : 9, bands = [4, 2, 1][b.level];
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4, across = polar(a + Math.PI / 2, 1, 0), beat = r(), roll = r(-0.28, 0.28), curl = r(-0.08, 0.08);
    const rib = [0, 1, 2, 3].map((k) => new V().fromArray(frondAt(i, k)));
    for (let j = 0; j <= steps; j++) {
      const u = j / steps, k = Math.min(2, Math.floor(u * 3)), dir = rib[k + 1].clone().sub(rib[k]).normalize();
      const p = rib[k].clone().lerp(rib[k + 1], u * 3 - k).addScaledVector(across, curl * 0.26 * u * u);
      const up = polar(a, -dir.y, Math.hypot(dir.x, dir.z));
      for (let h = 0; h <= bands; h++) {
        const s = 1 - 2 * h / bands, tilt = roll + curl * 4 * u;
        const off = across.clone().multiplyScalar((bands === 1 ? 0.075 : 0.063) * s).addScaledVector(up, 0.063 * (tilt * s - (bands === 1 ? 0.12 : 0.62) * s * s));
        const n = p.clone().add(off).sub(new V(0, 0.7)).normalize().addScaledVector(across, 0.38 * s - tilt).normalize();
        b.blade(CARD.feather, p, off, n, u, h / bands, 0.83 + 0.32 * u + (1 - i % 3) * 0.08, u * u, beat, bands);
      }
    }
    yield;
  }
}

/** A spiral of paired ribbons: one lies over the bough, another hangs down from it. */
function* conifer(b: Body, r: ReturnType<typeof dice>, column: boolean) {
  const low = column ? 0.065 : 0.16, count = column ? 122 : 112, [, radius] = trunkOf(column ? COLUMN : CONE);
  b.tube([-0.01, 0.06, 0.32, 0.68, 0.97].map((y) => new V(0, y)), [radius, radius, radius * 0.78, radius * 0.4, 0.002], 8, 0, 0, b.level && !column ? 0.12 : 0.45);
  let turn = r(0, TAU), kept = 0;
  for (let i = 0; i < count; i++) {
    const t = (i + r()) / count, y = column ? mix(low, 0.92, t) : mix(low, 0.99, t) + 0.008 * Math.sin(11 * TAU * t);
    turn += TURN + r(-0.28, 0.28);
    const length = (column ? 0.153 * (1 - 0.36 * t ** 4) : 0.19 * (1 - t) ** 0.82 + 0.012) * r(0.8, 1.07);
    const beat = r(), roll = r(-0.3, 0.3), fat = b.level ? (column ? 1.3 + b.level * 0.14 : 1.55) : 1, half = length * (column ? 0.39 : 0.36) * fat;
    const top = column ? CARD.cedar : CARD.fir + i % 2, skirt = column ? CARD.cedar : CARD.skirt;
    const rise = (column ? 0.91 + 0.17 * t ** 4 : mix(0.02, 0.88, t)) + r(-0.12, 0.12);
    if (b.level && Math.floor((i + 1) * 60 / count) === kept) continue;
    if (!column) b.whorl = y;
    // Re-space the few remaining boughs around the trunk, or they line up like stairs.
    const a = b.level && !column ? kept * TURN + 0.46 * (beat - 0.5) : turn;
    kept++;
    const path = [new V(0, y)], side = polar(a + Math.PI / 2, Math.cos(roll), Math.sin(roll));
    for (const slope of [rise, rise - (column ? 0.1 : 0.39), rise + (column ? 0.52 : 0.18)]) {
      path.push(path.at(-1)!.clone().add(polar(a, Math.cos(slope), Math.sin(slope)).multiplyScalar(length / 3)));
    }
    const down = column ? polar(a, -Math.sin(rise), Math.cos(rise)) : new V(0, 1, 0);
    const steps = 3 - b.level;
    for (const hanging of [false, true]) for (let j = 0; j <= steps; j++) {
      const u = j / steps, sway = u * length * 3.4;
      const light = (0.67 + 0.55 * u + 0.09 * t) * (b.level === 1 ? 1.105 : b.level === 2 ? 1.05 : 1);
      const n = polar(a, 1, column ? 0.08 : 0.36).normalize();
      if (!column) n.multiplyScalar(0.35).addScaledVector(polar(a, length, (y - 0.55) * 1.1).normalize(), 0.65).normalize();
      for (const v of [0, 1]) {
        const off = hanging ? down.clone().multiplyScalar(((column ? 0.16 : 0.24) - v) * length * (column ? 0.32 : 0.46) * fat) : side.clone().multiplyScalar((1 - 2 * v) * half);
        b.blade(hanging ? skirt : top, path[Math.round(u * 3)], off, n, u, v, hanging ? light * 0.92 : light, sway, beat);
      }
    }
    if (!b.level && i < 32 && !(i % 2)) b.tube(path.slice(0, 3), [0.004, 0.002, 0.0006], 3, beat, length * 2.27);
    if (!(kept % 6)) yield;
  }
}

type Bunch = { from: THREE.Vector3; tip: THREE.Vector3; beat: number };

/** Five arching limbs fork into an upper leader and two elbows, then run nearly level to the rim. */
function* rainTree(b: Body, r: ReturnType<typeof dice>, tips: Bunch[]) {
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + r(-0.08, 0.08), y = 0.136 + (i * 2 % 5) * 0.016, lift = r(-0.05, 0.05);
    const start = new V(0, y), fork = polar(a, r(0.22, 0.27), 0.46 + lift), twist = a + r(-0.22, 0.22);
    const arc = new THREE.CubicBezierCurve3(start, polar(twist, 0.06, y + 0.17), polar(twist, 0.14, fork.y - 0.08), fork);
    b.tube(arc.getPoints(3), [0.03, 0.026, 0.022, 0.018], 5);
    const shoot = (from: THREE.Vector3, tip: THREE.Vector3) => {
      const beat = r();
      b.tube([from, tip], [0.007, 0.0018], 3, beat, 0.2);
      tips.push({ from, tip, beat });
    };
    const high = polar(a + 0.31, 0.29, 0.68 + lift);
    b.tube([fork, high], [0.014, 0.008], 4);
    shoot(high, polar(a + 0.58, 0.17, 0.873 + lift * 0.4));
    shoot(high, polar(a, 0.39, 0.835 + lift * 0.4));
    shoot(high, polar(a + 0.66, 0.38, 0.85 + lift * 0.5));
    for (const s of [-1, 1]) {
      const angle = a + s * r(0.24, 0.37), joint = polar(angle, r(0.43, 0.48), 0.64 + lift);
      b.tube([fork, polar(a + s * 0.12, 0.35, joint.y - 0.05), joint], [0.016, 0.012, 0.009], 4);
      shoot(joint, polar(angle + s * 0.12, 0.53, 0.79 + lift));
      for (const turn of [-0.16, 0.16]) shoot(joint, polar(angle + turn, r(0.63, 0.71), 0.71 + lift + r(-0.04, 0.04)));
    }
    yield;
  }
}

/** The prop roots and the thinner hanging curtain start on the same timber. */
function aerial(b: Body, r: ReturnType<typeof dice>, arm: THREE.Vector3[], a: number) {
  const head = arm[1].clone().lerp(arm[2], r(0.1, 0.9));
  const foot = head.clone().add(polar(a + Math.PI / 2, r(-0.02, 0.02), 0)).setY(-0.01);
  const knee = foot.clone().lerp(head, 0.46).add(polar(a, r(-0.013, 0.013), 0));
  b.tube([foot, knee, head], [0.012, 0.008, 0.014], 4, 0, 0, 0.42);
  for (let j = 0; j < 4; j++) {
    const root = arm[1].clone().lerp(arm[2], 0.35 + j * 0.095);
    b.tube([root, root.clone().add(polar(a, r(-0.008, 0.008), -r(0.08, 0.25)))], [0.0026, 0.0005], 3);
  }
}

/** A low scaffold for the two broad skirts. Each fork carries a fan of shoots, including some below it. */
function* skirt(b: Body, r: ReturnType<typeof dice>, tips: Bunch[], fig: boolean) {
  const parts = crownOf(fig ? BANYAN : LIVEOAK);
  for (const [x, y, z, wide, high, k] of parts) {
    const a = Math.atan2(z, x), centre = new V(x, y, z);
    const arm = [new V(0, (fig ? 0.26 : 0.19) - k % 3 * 0.015), polar(a + 0.15, 0.16, fig ? 0.335 : 0.22),
      polar(a - 0.06, fig ? 0.31 : 0.39, fig ? 0.37 : 0.27), centre];
    if (k === 1) b.tube([arm[0], centre], [0.038, 0.009], 5);
    else {
      if (fig) {
        // Each buttress turns into a low limb over its own prop root.
        arm[0] = polar(a, 0.058, 0.22);
        if (b.level) {
          b.tube([new V(0, 0.2), arm[2]], [0.031, 0.017], 5);
          b.twig(arm[2], centre, 0.017);
        } else b.tube([polar(a, 0.16, -0.01), polar(a + 0.12, 0.064, 0.07), ...arm], [0.012, 0.032, 0.033, 0.024, 0.017, 0.008], 4);
        aerial(b, r, arm, a);
      } else b.tube(arm, [0.031, 0.024, 0.017, 0.008], 5);
    }
    const count = k === 1 ? 8 : 6;
    for (let j = 0; j < count; j++) {
      const t = 2 * (j + 0.5) / count - 1, angle = a + j * TURN + 0.37 * k, reach = Math.sqrt(1 - t * t);
      const tip = centre.clone().add(polar(angle, reach * wide * 0.72, t * high * (k === 1 ? 0.49 : 0.64)));
      const from = k === 1 ? centre : centre.clone().lerp(arm[2], (1 - t) * 0.24), beat = r();
      b.tube([from, tip], [0.006, 0.0016], 3, beat, 0.2);
      tips.push({ from, tip, beat });
    }
    yield;
  }
}

/** The plain cherry's branches, with smaller ones that curve away from them and short shoots at the ends. */
function* cherry(b: Body, r: ReturnType<typeof dice>, tips: Bunch[], shape: number) {
  const parts = crownOf(shape), { limbs, branches } = cherryBoughs(shape, 4);
  const taper = (foot: number, tip: number) => [0, 1, 2, 3, 4].map((i) => mix(foot, tip, i / 4));
  // Each limb starts thin inside the trunk, or its open end would stick out on the other side.
  for (const path of limbs) b.tube(path, [0.009, 0.0165, 0.0148, 0.0132, 0.0115], 5, 0, 0, 0, 2);
  yield;
  for (const [i, path] of branches.entries()) {
    const beat = r();
    if (b.level === 2) b.twig(path[0], path[4], 0.01, beat);
    else if (b.level) { b.twig(path[0], path[2], 0.011, beat); b.twig(path[2], path[4], 0.006, beat); }
    // The fourth continues from the top of the trunk.
    else b.tube(path, taper(i === 3 ? 0.0168 : 0.0112, 0.003), i === 3 ? 3 : 4, beat, 0.1);
    for (const [k, [x, y, z, wide, high]] of parts.slice(i * 3, i * 3 + 3).entries()) {
      const centre = new V(x, y, z), from = path[k === 1 ? 2 : 1];
      if (k && !b.level) {
        const knee = from.clone().lerp(centre, 0.5).add(new V(r(-0.02, 0.02), r(0.02, 0.045), r(-0.02, 0.02)));
        b.tube([from, knee, centre], [0.0062, 0.0045, 0.002], 3, r(), 0.1);
      } else { r(); r(); r(); r(); }
      const phase = r(0, TAU);
      for (let j = 0; j < 2; j++) {
        const tip = centre.clone().add(polar(phase + j * Math.PI + r(-0.3, 0.3), wide * r(0.42, 0.56), high * r(-0.4, 0.4))), beat = r();
        if (!b.level) b.twig(centre, tip, 0.0026, beat);
        tips.push({ from: centre, tip, beat });
      }
    }
    yield;
  }
}

/** A spiral of bunches inside the plain tree's profile. Grow the long limbs first, then fork off them. */
function* broadleaf(b: Body, r: ReturnType<typeof dice>, tips: Bunch[], shape: number, fork: number, radius: number) {
  const parts = crownOf(shape), top = shape === PARASOL ? 0.86 : shape === LAYERED || shape === JACARANDA || shape === OPEN ? 0.82 : 0.77;
  const stem = [new V(0, fork), new V(r(-0.03, 0.03), mix(fork, top, 0.56), r(-0.03, 0.03)), new V(0, top)];
  const trunk = [new V(0, -0.01), new V(0, 0.04), new V(0.006, fork * 0.6), ...stem];
  const sizes = [radius * 1.08, radius, radius * 0.89, radius * 0.74, radius * 0.46, 0.004];
  b.tube(trunk, sizes, 9, 0, 0, 0.47, 3);
  yield;
  const leaders = [];
  for (let k = 2; k < 5; k++) for (let i = k === 2 ? 3 : 0; i < 5; i++) {
    const t = i / 5;
    leaders.push({ at: trunk[k].clone().lerp(trunk[k + 1], t), size: mix(sizes[k], sizes[k + 1], t) });
  }
  const joints = [...leaders];
  const main: THREE.Vector3[] = [], bunches: THREE.Vector3[] = [];
  const heart = new V(0, mix(fork, top, 0.7));
  for (const [x, y, z, wide, high] of parts) {
    const count = shape === PARASOL ? 6 : shape === OPEN ? 7 : shape === OVAL || shape === RED ? 10 : 8;
    const phase = r(0, TAU), ends = [];
    for (let i = 0; i < count; i++) {
      const t = 2 * (i + 0.5) / count - 1, a = phase + i * TURN + r(-0.22, 0.22);
      const reach = i % 5 === 4 ? r(0.26, 0.5) : r(0.61, 0.84);
      const p = polar(a, Math.sqrt(1 - t * t) * wide * reach, t * high * 0.71);
      if (shape === SPREADING) p.multiplyScalar(0.91);
      if (shape === PARASOL) p.y *= 0.86;
      ends.push(p.add(new V(x, y, z)));
    }
    ends.sort((a, b) => b.distanceToSquared(heart) - a.distanceToSquared(heart));
    main.push(ends[0]);
    bunches.push(...ends.slice(1));
  }
  bunches.sort((a, b) => b.distanceToSquared(heart) - a.distanceToSquared(heart));
  yield;
  for (const tip of [...main, ...bunches]) {
    const big = main.includes(tip);
    let best = joints[0], least = Infinity;
    for (const j of big ? leaders : joints) {
      const p = j.at, rise = Math.hypot(tip.x - p.x, tip.z - p.z) * (big ? 0.5 : 0.25);
      const d = p.distanceTo(tip) + Math.max(0, p.y + rise - tip.y) * 2.2;
      if (d < least) { least = d; best = j; }
    }
    const from = best.at, beat = r(), length = tip.distanceTo(from);
    const w = Math.min(best.size * 0.78, (big ? 0.035 : 0.025) * (length + 0.06));
    let last = from;
    if (big) {
      const bend = from.clone().lerp(tip, 0.48).add(new V(r(-0.02, 0.02), length * 0.08, r(-0.02, 0.02)));
      if (b.level === 2) b.twig(from, tip, w * 1.15, beat);
      else b.tube([from, bend, tip], [b.level ? Math.max(0.012, w) : w, w * 0.69, w * 0.38], 5, beat, 0.2);
      joints.push({ at: bend, size: w * 0.69 });
      last = bend;
    } else if (!b.level) b.tube([from, tip], [w, w * 0.31], 3, beat, 0.2);
    joints.push({ at: tip, size: w * 0.38 });
    tips.push({ from: last, tip, beat });
    if (!(tips.length % 4)) yield;
  }
}

// Number and reach of sprays per fork, depth of the fan and exposure relative to the plain crown.
const sprays: Record<number, number[]> = {
  [ROUND]: [12, 0.118, 0.95, 1.02], [SPREADING]: [12, 0.106, 0.95, 1], [OVAL]: [12, 0.116, 1, 1.16],
  [SLENDER]: [10, 0.081, 1, 1.08], [RED]: [12, 0.116, 1, 1.07], [OPEN]: [7, 0.076, 0.68, 1],
  [LAYERED]: [13, 0.146, 0.5, 0.93], [JACARANDA]: [13, 0.146, 0.5, 0.99], [UMBRELLA]: [11, 0.267, 0.42, 1.03],
  [BANYAN]: [10, 0.249, 0.8, 1.05], [LIVEOAK]: [13, 0.22, 0.77, 0.99],
  [CHERRY]: [13, 0.134, 0.55, 0.98], [KANZAN]: [13, 0.121, 0.8, 0.985],
  [EVERGREEN]: [13, 0.127, 1, 1.09], [OLIVE]: [12, 0.103, 0.95, 0.99], [BOTTLEBRUSH]: [12, 0.11, 1, 1.03],
  [WEEPING]: [12, 0.142, 1, 1.09], [STRAWBERRY]: [12, 0.113, 0.95, 1.01],
};

// Reach and exposure of the surviving sprays, compared with the whole tree in tests/crowns.mjs.
const thinner: Record<number, number[]> = {
  [ROUND]: [1, 0.95, 1.02, 1.05], [SPREADING]: [0.89, 0.92, 0.98, 1.03], [OVAL]: [1.07, 0.94, 1.01, 0.99],
  [SLENDER]: [1, 0.97, 1.02, 0.99], [RED]: [1.04, 0.92, 1.01, 1], [OPEN]: [1.02, 1.02, 1.03, 1.02],
  [LAYERED]: [0.97, 0.95, 1.02, 1.04], [JACARANDA]: [0.97, 0.95, 1, 0.99], [UMBRELLA]: [1.03, 1, 1.05, 1.05],
  [BANYAN]: [1.08, 0.99, 1.04, 1.04], [LIVEOAK]: [1.02, 0.95, 1.03, 1.06],
  [CHERRY]: [1.05, 0.99, 1, 1], [KANZAN]: [1, 0.93, 1, 0.99],
  [EVERGREEN]: [1, 0.97, 1, 1.01], [OLIVE]: [1.02, 0.95, 1.01, 1], [BOTTLEBRUSH]: [1, 0.93, 1, 1.02],
  [WEEPING]: [1, 0.91, 1.01, 1.03], [STRAWBERRY]: [1, 0.95, 1, 1],
};

/** Short crossing sprays straddle each fork, so the ends make cushions rather than spikes. */
function* parasol(b: Body, r: ReturnType<typeof dice>, tips: Bunch[]) {
  const count = [10, 4, 2][b.level], span = [0.128, 0.168, 0.218][b.level];
  for (const { tip, beat } of tips) {
    const phase = r(0, TAU), center = tip.clone();
    center.x *= 1 - 0.023 * b.level; center.z *= 1 - 0.023 * b.level;
    center.y -= 0.004 * b.level;
    for (let j = 0; j < 10; j++) {
      const a = phase + j * TURN, roll = j % 2 ? 1.12 : -0.45;
      const tilt = r(-0.3, 0.3), height = r(-0.018, 0.024), shade = r(-0.1, 0.1);
      if (j >= count) continue;
      const d = polar(a, 1, tilt), side = polar(a + Math.PI / 2, Math.cos(roll), Math.sin(roll));
      const p = center.clone().add(polar(a + 1.3, 0.027, height));
      const n = new V(p.x, (p.y - 0.55) * 1.1, p.z).normalize().addScaledVector(side, 0.35).normalize();
      const light = 1 + (p.y - 0.86) * 1.9 + shade;
      const tile = j % 3 ? CARD.fir + j % 2 : CARD.hemlock;
      for (const u of [0, 1]) for (const v of [0, 1]) {
        const off = d.clone().multiplyScalar(span * (u - 0.5)).addScaledVector(side, span * 0.38 * (1 - 2 * v));
        off.y *= 0.78 - 0.075 * b.level;
        b.blade(tile, p, off, n, u, v, light, 0.25 + 0.35 * u, beat);
      }
    }
    yield;
  }
}

/** Sprays fan out from the end of each twig. Some turn edge on, others bend under their own weight. */
function* foliage(b: Body, r: ReturnType<typeof dice>, tips: Bunch[], shape: number) {
  const [count, length, depth, exposure] = sprays[shape], pod = shape === UMBRELLA, fig = shape === BANYAN;
  const mid = pod ? 0.73 : shape === LIVEOAK || fig ? 0.63 : 0.55;
  const center = shape === LIVEOAK || fig ? 0.68 : mid;
  const level = b.level, keep = level ? 6 - level * 2 : count;
  const fat = level ? Math.sqrt(count / keep) * thinner[shape][level - 1] : 1;
  const gain = level ? thinner[shape][level + 1] : 1;
  const heart = level && (fig || pod || shape === LIVEOAK) ? mix(center, 0.55, level === 1 ? 0.6 : 0.95) : center;
  // At a distance the brighter sky-facing tips occupy less of a spray.
  const lift = fig || shape === LIVEOAK || shape === OVAL || shape === CHERRY ? 0.28 : shape === SLENDER ? 0.24 : shape === OLIVE || shape === EVERGREEN ? 0.2 : 0.13;
  for (const { from, tip, beat } of tips) {
    const away = tip.clone().sub(new V(0, mid, 0)).normalize(), back = from.clone().sub(tip).clampLength(0, length * 0.45);
    const phase = r(0, TAU);
    for (let j = 0; j < count; j++) {
      // Draw the same shoot in each version, down to its roll and shade.
      const twist = r(-1, 1), size = length * r(0.79, 1.18), shade = r(-0.08, 0.08), pair = Math.floor(r(0, 2));
      if (b.level && Math.floor((j + 1) * keep / count + beat) === Math.floor(j * keep / count + beat)) continue;
      const t = 1 - 2 * (j + 0.5) / count, a = phase + j * TURN;
      const d = polar(a, Math.sqrt(1 - t * t), t).addScaledVector(away, 0.39).normalize();
      if (fig) {
        // Stagger a fan of lateral sprays behind the leaders, twisting around the shoot.
        const side = new V(-d.z, 0, d.x).normalize().applyAxisAngle(d, phase + j * TURN);
        const fan = j < 5 ? 0.16 : 0.73;
        d.multiplyScalar(Math.cos(fan)).addScaledVector(side, Math.sin(fan));
      }
      d.y = d.y * depth - (shape === WEEPING ? 0.75 : shape === SLENDER ? 0.18 : 0.07);
      const roll = (pod ? (j % 4 === 1 ? 0.8 : 0.36) : 1.54) * twist;
      const side = new V(-d.z, 0, d.x).normalize().applyAxisAngle(d.clone().normalize(), roll);
      side.y *= depth;
      const start = tip.clone().addScaledVector(back, j * 0.618 % 1);
      const p = start.clone().addScaledVector(d, size * 0.62);
      const n = new V(p.x, (p.y - heart) * 1.1, p.z).normalize().multiplyScalar(0.65).addScaledVector(d, 0.35).normalize();
      // A hanging spray faces the sky with its back, not with its tip.
      if (shape === WEEPING) { n.y += 0.85; n.normalize(); }
      if (level) { n.y += lift; n.normalize(); }
      const rim = Math.min(1, Math.hypot(p.x, p.z) / (pod ? 0.75 : fig || shape === LIVEOAK ? 0.57 : shape === SLENDER ? 0.17 : 0.29));
      const light = 0.71 + 0.33 * Math.max(rim ** 1.6, (p.y - mid) * 2.6) + 0.1 * d.y + shade;
      const tile = pod || shape === LAYERED || shape === JACARANDA ? CARD.pod + pair : fig ? CARD.fig + pair
        : shape === SPREADING ? (j % 3 ? CARD.lobed + pair : CARD.big) : shape === OPEN || shape === OLIVE || shape === WEEPING || shape === BOTTLEBRUSH ? CARD.glossy
        : shape === EVERGREEN ? CARD.fig + pair
        : shape === ROUND && j % 2 ? CARD.lobed + pair : CARD.oval + pair;
      // A larger spray grows back along the same shoot, not out past the crown.
      start.addScaledVector(d, (1 - fat) * size * 0.78);
      const width = size * fat * (shape === OPEN ? 0.36 : shape === OLIVE ? 0.27 : shape === BOTTLEBRUSH ? 0.3 : shape === WEEPING ? 0.19 : 0.5);
      for (const u of [0, 1]) for (const v of [0, 1]) {
        const off = d.clone().multiplyScalar(size * fat * u).addScaledVector(side, width * (1 - 2 * v));
        b.blade(tile, start, off, n, u, v, light * exposure * gain * (0.91 + u * 0.18), 0.2 + u * 0.62, beat);
      }
    }
    yield;
  }
}

/** Grow in small steps. The frame that finishes a tree can hand it straight to the instancer. */
export function* grow(kind: number, variant = 0, level: Level = 0) {
  const shape = formOf(kind), b = new Body(shape, level), r = dice(shape * 101 + 29 + variant * 73);
  if (shape === PALM) yield* palm(b, r);
  else if (shape === CONE || shape === COLUMN) yield* conifer(b, r, shape === COLUMN);
  else {
    const [fork, wide] = trunkOf(shape), tips: Bunch[] = [];
    // The plain cherry's trunk is thick enough to show from the air. Beside it, that would be an old oak's.
    const radius = shape === CHERRY || shape === KANZAN ? wide * 0.68 : wide;
    if (shape === UMBRELLA || shape === BANYAN || shape === LIVEOAK || shape === CHERRY || shape === KANZAN) {
      b.tube([new V(0, -0.01), new V(0, 0.04), new V(radius < wide ? 0.018 : 0.006, fork * 0.6), new V(0, fork)],
        [radius * 1.08, radius, radius * 0.89, radius * 0.74], 9, 0, 0, 0.47);
      if (shape === UMBRELLA) yield* rainTree(b, r, tips);
      else if (shape === CHERRY || shape === KANZAN) yield* cherry(b, r, tips, shape);
      else yield* skirt(b, r, tips, shape === BANYAN);
    } else yield* broadleaf(b, r, tips, shape, fork, radius);
    yield;
    if (shape === PARASOL) yield* parasol(b, r, tips);
    else yield* foliage(b, r, tips, shape);
  }
  yield;
  return b.done();
}

/** Two halves of level 1 and the whole of level 2, in one draw. Each instance selects one
 * page. Pad the shorter pages with degenerate triangles; charge the padding to the budget. */
export function* middle(kind: number) {
  const shape = formOf(kind);
  const half = yield* grow(shape, 0, 1), few = yield* grow(shape, 0, 2);
  const count = Math.max(half.index!.count / 2, few.index!.count);
  const g = new THREE.InstancedBufferGeometry();
  for (let page = 0; page < 3; page++) {
    const source = page === 2 ? few : half, { position, aOffset, normal, uv, aBough } = source.attributes;
    const data = new Float32Array(count * 12), index = source.index!.array, start = page === 1 ? count : 0;
    for (let j = 0; j < count; j++) {
      const i = index[start + j] ?? 0, k = j * 12;
      for (let axis = 0; axis < 3; axis++) {
        data[k + axis] = position.array[i * 3 + axis] + aOffset.array[i * 3 + axis];
        data[k + 3 + axis] = normal.array[i * 3 + axis];
      }
      data[k + 6] = uv.getX(i); data[k + 7] = uv.getY(i);
      for (let axis = 0; axis < 4; axis++) data[k + 8 + axis] = aBough.array[i * 4 + axis];
      if (j % 192 === 191) yield;
    }
    const buffer = new THREE.InterleavedBuffer(data, 12), suffix = page || "";
    g.setAttribute(`position${suffix}`, new THREE.InterleavedBufferAttribute(buffer, 3, 0));
    g.setAttribute(`normal${suffix}`, new THREE.InterleavedBufferAttribute(buffer, 3, 3));
    g.setAttribute(page ? `aUv${page}` : "uv", new THREE.InterleavedBufferAttribute(buffer, 2, 6));
    g.setAttribute(`aBough${suffix}`, new THREE.InterleavedBufferAttribute(buffer, 4, 8));
  }
  half.dispose(); few.dispose();
  return g;
}
