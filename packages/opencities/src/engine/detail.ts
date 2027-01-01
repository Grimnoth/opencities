import * as THREE from "three";
import type { Merry } from "./season.ts";
import { fromTheSky } from "./mirror.ts";
import { aside } from "./aside.ts";
import { cornersOf } from "./corners.ts";
import type { Blossoms } from "./data.ts";
import { caughtUp, handed } from "./prepare.ts";
import { sender } from "./send.ts";
import type { Ground } from "./hills.ts";
import { sceneryStream, type Scenery } from "./scenery.ts";
import { treeVariation } from "./scenery-format.mjs";
import { BANYAN, BOTTLEBRUSH, CHERRY, EVERGREEN, formOf, JACARANDA, KANZAN, LAYERED, OLIVE, SLENDER, COLUMN, CONE, LIVEOAK, OPEN, OVAL, PALM, PARASOL, SPREADING, RED, ROUND, STRAWBERRY, UMBRELLA, USUAL, WEEPING } from "./tree-shapes.mjs";
import { treeFragment, treeShadowVertex, treeVertex } from "./shaders.ts";
export type { Scenery } from "./scenery.ts";

/** Where a place's photos and trees are, and half the width of each photo in meters. Null means the place has no photos. */
export type Extras = { /** Pines and firs instead of trees with round crowns. */ conifers?: boolean; /** The place's center, when it has a `christmas.json`. */ christmas?: [lat: number, lon: number]; /** When its Christmas lights are on. */ merry?: Merry; /** The time of the year it opens in, as `day()` in view.ts takes it. */ day?: string | null; /** The place's center, when it has a `lights.json` for after dark. */ lights?: [lat: number, lon: number]; /** The days its trees flower, from place.json. */ blossoms?: Blossoms; /** The address of `hours.json`, where the opening hours of enough shops are known to light the streets with. */ hours?: string; /** Traffic drives on the left. */ left?: boolean; /** Tiny photos to show first, which opencities.dev makes for each place. */ first?: boolean; base: string; photos: [near: number, mid: number, far: number] | null; /** The middle of the near and the mid photo, in meters east and north of the center. */ spots?: { near?: [east: number, north: number]; mid?: [east: number, north: number] }; /** Where people look from on a map too wide for a phone to plant all of, as east and south. Without any, that is the center. */ focus?: [east: number, south: number][]; scenery?: Scenery };
/** How far around the center shadows also fall on other buildings, in meters. */
const SHADED = 1750;
/** How far from the middle windows mirror the buildings across the street. */
const MIRRORED = 2600;
/** The same for the wider map that hilly cities use. */
const WIDE = 6300;
export const CELL = 800;
/** How many trees are sorted into those squares in one step. */
const SORTED = 5000;

type Uniforms = Record<string, THREE.IUniform>;
type Cell = { middle: THREE.Vector3; /** It holds only low cushions, which turn simple closer by. */ low: boolean; near: THREE.Mesh[]; far: THREE.Mesh[]; shadow: THREE.Mesh[] };

const edgeOf = (v: THREE.Vector3, seed: number) => 1 + 0.16 * Math.sin(v.x * 5 + seed) * Math.sin(v.y * 4 + seed * 2) + 0.1 * Math.sin(v.z * 7 + seed * 3);

/** The seven branches of a flowering cherry: the way each goes, how far it leans, its length and where it leaves the trunk. A Kanzan holds them higher. */
function cherryLimbs(shape: number) {
  const wide = shape === CHERRY;
  return Array.from({ length: 7 }, (_, i) => [i * 2.4, (wide ? 0.92 : 0.6) * [1, 0.72, 1.12, 0.4][i % 4], 0.68 * [1, 1.02, 0.86, 1.1][i % 4], wide ? 0.2 : 0.24]);
}

/**
 * How a flowering cherry branches. Three limbs leave the trunk at different heights, arch outward and fork in two, and a seventh branch goes on up.
 * Each is a line of points, bent a little, because nothing on a cherry grows straight. `ends` are in the order of cherryLimbs.
 */
export function cherryBoughs(shape: number, steps: number) {
  const [fork] = trunkOf(shape), V = THREE.Vector3;
  const ends = cherryLimbs(shape).map(([turn, lean, long, from]) => new V(Math.sin(lean) * long * 0.98 * Math.cos(turn), from + Math.cos(lean) * long * 0.98, -Math.sin(lean) * long * 0.98 * Math.sin(turn)));
  /** Rises first and levels out later, and leans to one side on the way. */
  const bend = (a: THREE.Vector3, b: THREE.Vector3, up: number, aside: number) => {
    const way = b.clone().sub(a), side = new V(-way.z, 0, way.x).normalize();
    const at = (t: number, lift: number, off: number) => a.clone().addScaledVector(way, t).addScaledVector(side, off).setY(a.y + way.y * t + lift);
    return new THREE.CatmullRomCurve3([a, at(0.3, up, aside), at(0.68, up * 0.8, -aside * 0.7), b]).getPoints(steps);
  };
  const limbs: THREE.Vector3[][] = [], branches: THREE.Vector3[][] = [];
  for (const [i, pair] of [[6, 1], [4, 2], [5, 0]].entries()) {
    const start = new V(0, fork - 0.035 * i, 0), middle = ends[pair[0]].clone().add(ends[pair[1]]).multiplyScalar(0.5);
    const joint = start.clone().lerp(middle, [0.5, 0.62, 0.42][i]).add(new V(0, 0.035, 0));
    limbs.push(bend(start, joint, 0.03, 0.022 * (i % 2 ? -1 : 1)));
    for (const [j, k] of pair.entries()) branches[k] = bend(joint, ends[k], 0.035 + 0.012 * (k % 3), 0.035 * (j ? -1 : 1));
  }
  branches[3] = bend(new V(0, fork, 0), ends[3], 0.01, 0.05);
  return { limbs, branches };
}

/** Each part of a crown: middle, radius, half its height, seed and how finely to draw it. */
export function crownOf(kind: number) {
  const shape = formOf(kind);
  if (shape === COLUMN) return [[0, 0.3, 0, 0.088, 0.23, 1], [0.012, 0.52, -0.01, 0.094, 0.26, 2], [-0.008, 0.76, 0.008, 0.066, 0.24, 3]];
  if (shape === SLENDER) return [[0, 0.83, 0, 0.11, 0.17, 1], [0.06, 0.68, 0.05, 0.14, 0.17, 2], [-0.08, 0.63, 0.04, 0.14, 0.17, 3], [0.01, 0.6, -0.09, 0.14, 0.17, 4], [0.09, 0.47, -0.02, 0.13, 0.14, 5], [-0.05, 0.45, 0.07, 0.14, 0.14, 6]];
  if (shape === SPREADING) return [[0, 0.8, 0, 0.25, 0.2, 1], [0.21, 0.66, 0.06, 0.19, 0.17, 2], [-0.17, 0.69, 0.14, 0.2, 0.17, 3], [0.03, 0.64, -0.22, 0.2, 0.17, 4], [-0.17, 0.57, -0.08, 0.17, 0.14, 5], [0.09, 0.56, 0.2, 0.17, 0.14, 6, 0]];
  if (shape === OVAL) return [[0, 0.75, 0, 0.19, 0.25, 1], [0.04, 0.6, 0.05, 0.22, 0.27, 2], [-0.05, 0.54, -0.03, 0.23, 0.26, 3], [0.03, 0.38, -0.06, 0.22, 0.18, 4], [-0.02, 0.35, 0.07, 0.21, 0.17, 5]];
  if (shape === LAYERED || shape === JACARANDA) return [[0.02, 0.9, 0, 0.24, 0.09, 1], [0.25, 0.77, 0.04, 0.23, 0.085, 2], [-0.23, 0.79, 0.09, 0.24, 0.085, 3], [0.04, 0.73, -0.26, 0.23, 0.08, 4], [-0.04, 0.67, 0.24, 0.22, 0.08, 5]];
  if (shape === OPEN) return [[0.01, 0.91, 0, 0.13, 0.09, 1], [0.19, 0.76, -0.05, 0.14, 0.09, 2], [-0.12, 0.77, -0.16, 0.13, 0.08, 3], [-0.1, 0.72, 0.17, 0.14, 0.09, 4], [0.13, 0.64, 0.18, 0.11, 0.07, 5]];
  if (shape === RED) return [[0, 0.75, 0, 0.23, 0.24, 1], [0.16, 0.58, 0.07, 0.2, 0.2, 2], [-0.15, 0.6, 0.1, 0.21, 0.2, 3], [0.01, 0.56, -0.17, 0.21, 0.2, 4], [0, 0.42, 0.04, 0.21, 0.17, 5]];
  if (shape === EVERGREEN) return [[0, 0.73, 0, 0.25, 0.26, 1], [0.15, 0.55, 0.07, 0.21, 0.26, 2], [-0.15, 0.56, 0.08, 0.21, 0.26, 3], [0.02, 0.53, -0.16, 0.21, 0.26, 4], [0.01, 0.39, 0.03, 0.24, 0.17, 5]];
  if (shape === OLIVE) return [[0.03, 0.83, 0.01, 0.18, 0.16, 1], [0.21, 0.66, 0.06, 0.17, 0.15, 2], [-0.19, 0.7, 0.1, 0.18, 0.15, 3], [0.03, 0.65, -0.21, 0.18, 0.15, 4], [-0.13, 0.52, -0.1, 0.16, 0.13, 5], [0.07, 0.53, 0.21, 0.16, 0.13, 6, 0]];
  if (shape === BOTTLEBRUSH) return [[0, 0.77, 0, 0.23, 0.22, 1], [0.2, 0.61, 0.07, 0.2, 0.2, 2], [-0.18, 0.62, 0.13, 0.2, 0.2, 3], [0.03, 0.58, -0.21, 0.2, 0.2, 4], [-0.02, 0.44, 0.04, 0.22, 0.16, 5]];
  if (shape === WEEPING) return [[0, 0.81, 0, 0.22, 0.18, 1], [0.2, 0.58, 0.03, 0.13, 0.29, 2], [0.03, 0.53, 0.21, 0.13, 0.28, 3], [-0.19, 0.59, 0.08, 0.13, 0.3, 4], [-0.09, 0.52, -0.19, 0.13, 0.28, 5], [0.11, 0.56, -0.18, 0.12, 0.27, 6]];
  if (shape === STRAWBERRY) return [[0.01, 0.79, 0, 0.22, 0.2, 1], [0.19, 0.67, 0.07, 0.18, 0.17, 2], [-0.18, 0.69, 0.1, 0.18, 0.17, 3], [0.02, 0.66, -0.2, 0.18, 0.17, 4], [0.02, 0.57, 0.13, 0.17, 0.13, 5]];
  if (shape === CHERRY || shape === KANZAN) {
    const wide = shape === CHERRY;
    return cherryLimbs(shape).flatMap(([turn, lean, long, from], i) => [[0.98, 0, 0, 1], [0.74, 0.36, 0.035, 1], [0.68, -0.4, 0, 0.85]].map(([far, side, lift, size]) => {
      const out = Math.sin(lean) * long * far;
      return [out * Math.cos(turn + side), from + Math.cos(lean) * long * far + lift, -out * Math.sin(turn + side), size * (wide ? 0.155 : 0.145), size * (wide ? 0.072 : 0.1), i + 9 * far, 0];
    }));
  }
  if (shape >= UMBRELLA) {
    // A cap and six lower lobes. Give every other lobe fewer corners to leave room for the limbs.
    const [reach, wide, y, high, cap] = shape === UMBRELLA ? [0.48, 0.39, 0.746, 0.16, 0.21]
      : shape === PARASOL ? [0.19, 0.17, 0.851, 0.091, 0.12]
      : shape === BANYAN ? [0.32, 0.34, 0.576, 0.31, 0.33] : [0.43, 0.36, 0.495, 0.24, 0.31];
    const parts = [[0, 1 - cap, 0, wide * 1.26, cap, 1]];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.07 * Math.sin(i * 4);
      parts.push([Math.cos(a) * reach, y + Math.sin(i * 2) * high * 0.1, Math.sin(a) * reach, wide, high, i + 2, i % 2]);
    }
    return parts;
  }
  return [[0, 0.74, 0, 0.25, 1], [0.17, 0.58, 0.06, 0.21, 2], [-0.15, 0.6, 0.11, 0.21, 3], [0.02, 0.56, -0.18, 0.2, 4], [-0.08, 0.46, -0.04, 0.2, 5], [0.08, 0.47, 0.17, 0.17, 6]].map(([x, y, z, r, k]) => [x, y, z, r, r * 0.92, k]);
}

/** Height of the fork and radius of the trunk at its foot. */
export function trunkOf(kind: number) {
  const shape = formOf(kind);
  if (shape === CHERRY) return [0.25, 0.034];
  if (shape === KANZAN) return [0.29, 0.034];
  if (shape === EVERGREEN) return [0.23, 0.027];
  if (shape === OLIVE) return [0.22, 0.034];
  if (shape === BOTTLEBRUSH) return [0.26, 0.024];
  if (shape === WEEPING) return [0.36, 0.026];
  if (shape === STRAWBERRY) return [0.24, 0.031];
  if (shape === UMBRELLA) return [0.2, 0.043];
  if (shape === PARASOL) return [0.69, 0.023];
  if (shape === BANYAN) return [0.26, 0.061];
  if (shape === LIVEOAK) return [0.19, 0.052];
  if (shape === PALM) return [0.87, 0.019];
  if (shape === CONE) return [0.97, 0.02];
  if (shape === SLENDER) return [0.37, 0.015];
  if (shape === COLUMN) return [0.14, 0.016];
  if (shape === SPREADING) return [0.36, 0.03];
  if (shape === OVAL) return [0.24, 0.026];
  if (shape === LAYERED || shape === JACARANDA || shape === OPEN) return [0.39, 0.024];
  return [0.31, 0.028];
}

export function frondAt(i: number, k: number, side = 0) {
  const turn = i * 2.4, rise = [0.13, 0.05, -0.04][i % 3], [c, s] = [Math.cos(turn), Math.sin(turn)], out = [0, 0.1, 0.2, 0.27][k];
  const y = 0.87 + rise * (k / 1.5) - 0.024 * k * k - Math.abs(side) * 0.35;
  return [out * c - side * s, Math.min(1, y), out * s + side * c];
}

/** A ball pushed in and out, so a crown isn't round. */
function lump(detail: number, seed: number) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(edgeOf(v, seed));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** A tree one meter tall. `aLeaf` is 1 on leaves and 0 on the trunk. Normals point out of the whole crown, which lights it softly. A simple tree ends with a plain trunk, which only a headset draws, because there it stands close by. */
export function treeGeometry(fine: boolean, kind: number = ROUND, cushion = false) {
  const shape = formOf(kind);
  const position: number[] = [], normal: number[] = [], leaf: number[] = [], n = new THREE.Vector3();
  /** The middle of the crown, and how much its light changes from top to bottom. A narrow crown is lit from the side. */
  const [mid, tall] = shape === COLUMN ? [0.5, 0.2] : shape === PALM ? [0.7, 1.1] : [0.55, 1.1];
  const trunk = (foot: number, top: number, high: number) => add(new THREE.CylinderGeometry(top, foot, high, 5, 1, true).translate(0, high / 2, 0), 0);
  /** Branches that leave the trunk at `from`, each with the way it goes and how far it leans. */
  const branches = (from: number, long: number, ways: number[][]) => { for (const [turn, lean] of ways) add(new THREE.CylinderGeometry(0.006, 0.013, long, 4, 1, true).translate(0, long / 2, 0).rotateZ(-lean).rotateY(turn).translate(0, from, 0), 0); };
  const crown = (lumps: number[][]) => { for (const [x, y, z, wide, high, seed, detail = 1] of lumps) add(lump(detail, seed).scale(wide, high, wide).translate(x, y, z), 1); };
  const add = (g: THREE.BufferGeometry, isLeaf: number) => {
    const flat = g.index ? g.toNonIndexed() : g, p = flat.attributes.position, own = flat.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      n.set(p.getX(i), (p.getY(i) - mid) * tall, p.getZ(i)).normalize();
      if (isLeaf) n.multiplyScalar(0.65).add(new THREE.Vector3(own.getX(i), own.getY(i), own.getZ(i)).multiplyScalar(0.35)).normalize();
      // Pale trunks would turn black if their light came from below, as it does for the usual ones.
      else if (shape > CONE) n.set(own.getX(i), own.getY(i), own.getZ(i));
      normal.push(n.x, n.y, n.z);
      leaf.push(isLeaf);
    }
  };
  // The lobes of a round tree, but only the top one is as fine. Its trunk never shows.
  if (cushion && !fine) add(lump(0, 2).scale(0.33, 0.37, 0.33).translate(0, 0.62, 0), 1);
  else if (cushion) crown(crownOf(ROUND).map((part, i) => [...part, i ? 0 : 1]));
  else if (shape === CONE) {
    if (fine) trunk(0.02, 0.01, 0.65);
    // Join staggered tips instead of stacking skirts. A broad pine can then
    // round out in the middle without opening gaps between the tiers.
    const tiers = fine ? 6 : 2, sides = fine ? 5 : 4;
    const tips: number[] = [], outward: number[] = [], faces: number[] = [];
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers, wide = (fine ? 0.18 : 0.209) * (1 - t) ** 0.93;
      for (let j = 0; j < sides; j++) {
        const a = (2 * j + i) * Math.PI / sides, k = i * sides + j, next = i * sides + (j + 1) % sides;
        const r = wide * (1 + 0.14 * Math.sin(4.7 * j + 8.9 * i));
        tips.push(r * Math.cos(a), 0.12 + 0.88 * t + 0.042 * Math.sin(k * 8.3), r * Math.sin(a));
        outward.push(Math.cos(a), 0.36, Math.sin(a));
        if (i + 1 < tiers) faces.push(k, k + sides, next, next, k + sides, next + sides);
        else faces.push(k, tiers * sides, next);
        if (fine && !i) faces.push(k, next, tiers * sides + 1);
      }
    }
    tips.push(0, 1, 0, 0, 0.105, 0);
    outward.push(0, 1, 0, 0, -1, 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(tips, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(outward, 3));
    g.setIndex(faces);
    add(g, 1);
  } else if (fine && shape === PALM) {
    trunk(0.019, 0.012, 0.87);
    // Each leaf arches out and hangs, folded along its middle. It is seen from both sides.
    const LEAVES = 18, WIDE = [0.014, 0.048, 0.042, 0.004];
    for (let i = 0; i < LEAVES; i++) {
      const corners: number[] = [], at = (k: number, side: number) => frondAt(i, k, side);
      for (let k = 0; k < 3; k++) for (const side of [-1, 1]) {
        const a = at(k, 0), b = at(k, side * WIDE[k]), d = at(k + 1, 0), e = at(k + 1, side * WIDE[k + 1]);
        for (const q of [a, b, d, b, e, d, a, d, b, b, d, e]) corners.push(...q);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
      g.computeVertexNormals();
      add(g, 1);
    }
  } else if (fine && shape === COLUMN) {
    trunk(0.016, 0.014, 0.14);
  } else if (fine && shape === SLENDER) {
    trunk(0.015, 0.006, 0.8);
  } else if (fine && shape === SPREADING) {
    trunk(0.03, 0.02, 0.56);
    branches(0.36, 0.34, [[0.4, 0.55], [2.5, 0.6], [4.5, 0.5]]);
  } else if (fine && shape === OVAL) {
    trunk(0.026, 0.02, 0.3);
  } else if (fine && (shape === LAYERED || shape === JACARANDA)) {
    trunk(0.024, 0.008, 0.86);
    branches(0.34, 0.48, [[-0.15, 0.57], [-2.75, 0.52], [1.43, 0.64], [-1.72, 0.69]]);
  } else if (fine && shape === OPEN) {
    trunk(0.024, 0.01, 0.84);
    branches(0.4, 0.4, [[0.26, 0.5], [2.21, 0.5], [-2.1, 0.55], [-0.96, 0.71]]);
  } else if (fine && shape === EVERGREEN) {
    trunk(0.027, 0.02, 0.3);
  } else if (fine && shape === BOTTLEBRUSH) {
    trunk(0.024, 0.016, 0.36);
  } else if (fine && shape === WEEPING) {
    trunk(0.026, 0.012, 0.7);
  } else if (fine && (shape === OLIVE || shape === STRAWBERRY)) {
    // Several limbs show below the crown.
    trunk(trunkOf(shape)[1], 0.02, 0.26);
    branches(0.22, 0.4, [[0.3, 0.42], [2.6, 0.4], [4.5, 0.42]]);
  } else if (fine && shape === RED) {
    trunk(0.026, 0.018, 0.34);
  } else if (fine && (shape === CHERRY || shape === KANZAN)) {
    // A short trunk, long branches that show, and thin sprays along them.
    const [fork, r] = trunkOf(shape);
    trunk(r, 0.022, fork);
    // From the air the forks show, but not the bends.
    const { limbs, branches } = cherryBoughs(shape, 1), up = new THREE.Vector3(0, 1, 0);
    for (const [paths, foot, tip] of [[limbs, 0.019, 0.013], [branches, 0.012, 0.004]] as const) for (const [a, b] of paths) {
      const way = b.clone().sub(a), long = way.length();
      add(new THREE.CylinderGeometry(tip, foot, long, 3, 1, true).translate(0, long / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, way.normalize())).translate(a.x, a.y, a.z), 0);
    }
    crown(crownOf(shape));
  } else if (fine && shape >= UMBRELLA && shape < CHERRY) {
    const [fork, r] = trunkOf(shape), parts = crownOf(shape);
    const limb = (a: THREE.Vector3, b: THREE.Vector3, foot: number, top: number) => {
      const way = b.clone().sub(a), g = new THREE.CylinderGeometry(top, foot, way.length(), 4, 1, true);
      g.translate(0, way.length() / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
      add(g.translate(a.x, a.y, a.z), 0);
    };
    trunk(r, r * 0.73, fork);
    for (const [x, y, z, , , k] of parts.slice(1)) {
      const start = new THREE.Vector3(0, fork - 0.015 * (k % 3), 0), end = new THREE.Vector3(x, y, z);
      if (shape === LIVEOAK) {
        const elbow = new THREE.Vector3(x * 0.79, fork + 0.06, z * 0.79);
        limb(start, elbow, r * 0.58, r * 0.38);
        limb(elbow, end, r * 0.38, 0.008);
      } else {
        limb(start, end, r * 0.55, 0.007);
        if (shape === BANYAN) {
          const root = start.lerp(end, 0.5 + (k % 3) * 0.19);
          limb(new THREE.Vector3(root.x, 0, root.z), root, 0.011, 0.007);
        }
      }
    }
    crown(parts);
  } else if (fine) {
    add(new THREE.CylinderGeometry(0.014, 0.028, 0.45, 5, 1, true).translate(0, 0.22, 0), 0);
  } else add(lump(1, 2).scale(0.33, 0.37, 0.33).translate(0, 0.62, 0), 1);
  if (fine && !cushion && shape !== PALM && shape !== CONE && (shape < UMBRELLA || shape > KANZAN)) crown(crownOf(shape));
  if (!fine && !cushion) add(new THREE.CylinderGeometry(0.014, 0.028, 0.45, 3, 1, true).translate(0, 0.22, 0), 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute("aLeaf", new THREE.Float32BufferAttribute(leaf, 1));
  return g;
}

/** How many corners of a tree are leaves. */
export const leavesOf = (g: THREE.BufferGeometry) => (g.attributes.aLeaf.array as Float32Array).reduce((n, leaf) => n + leaf, 0);

/** The same triangles in the same order, with each repeated corner kept once. The graphics chip then works out about 260 corners for a usual tree instead of 1,470, and there are tens of thousands of trees in a picture. */
function joined(loose: THREE.BufferGeometry) {
  const { position: p, normal: n, aLeaf: leaf } = loose.attributes, all = cornersOf({ position: 3, normal: 3, aLeaf: 1 }, Infinity);
  for (let i = 0; i < p.count; i++) {
    all.start();
    all.add(p.getX(i), p.getY(i), p.getZ(i));
    all.add(n.getX(i), n.getY(i), n.getZ(i), leaf.getX(i));
    all.end();
  }
  const g = all.done();
  return g.setIndex(new THREE.BufferAttribute(new Uint16Array(g.index!.array), 1));
}

/** One of the shapes from `treeShapes`, to draw many times. They all use the same corners, unless `own` asks for a copy. A shape that is taken away while others stay needs one, because its corners leave the graphics chip with it. */
export function manyOf(model: THREE.BufferGeometry, own: boolean) {
  const g = new THREE.InstancedBufferGeometry();
  for (const name of ["position", "normal", "aLeaf"]) g.setAttribute(name, own ? model.attributes[name].clone() : model.attributes[name]);
  return g.setIndex(own ? model.index!.clone() : model.index);
}

/** Below this height in meters, a plant of a dry hill is a low cushion, as `CUSHIONS` in the shader draws it. */
const CUSHION = 2.6;
/** Whether a tree is such a cushion. `tall` is its height in meters with 100 added for each step down the list of shapes. */
const isCushion = (tall: number) => tall < 100 * (ROUND + 1) && tall % 100 < CUSHION;
/** Cushions stand in smaller squares than trees, in meters, so only the nearest are drawn in full. */
const CUSHION_CELL = 400;

/** The shapes trees are drawn with, each made when a tree first needs it. With `cushions`, low bushes have simpler ones: Santorini has 74,000, and as trees they took 9 of the 11 million triangles in a street of Fira. */
export function treeShapes(conifers = false, cushions = false) {
  const made = new Map<string, THREE.BufferGeometry>(), usual = conifers ? CONE : ROUND;
  const model = (fine: boolean, shape: number, cushion = false) => {
    const key = `${fine},${shape},${cushion}`, known = made.get(key);
    if (known) return known;
    const loose = treeGeometry(fine, shape, cushion), g = joined(loose);
    g.userData.leaves = leavesOf(loose);
    made.set(key, g);
    return g;
  };
  return {
    /** Sorts trees by the shape they need. `spots` holds four numbers for each tree and `feet` three, as the shader reads them. From far away one shape does for nearly all, because the shader pulls it into the outline of each shape. */
    sort(spots: Float32Array, feet: Float32Array) {
      const near = new Map<THREE.BufferGeometry, number[]>(), far = new Map<THREE.BufferGeometry, number[]>();
      const put = (into: typeof near, g: THREE.BufferGeometry, i: number) => { const l = into.get(g); if (l) l.push(i); else into.set(g, [i]); };
      for (let i = 0; i < spots.length / 4; i++) {
        let shape = Math.floor(spots[i * 4 + 2] / 100);
        // A tree of the place's usual shape looks the same whether or not the file names it.
        if (shape === usual) { shape = USUAL; spots[i * 4 + 2] -= 100 * usual; }
        const cushion = cushions && isCushion(spots[i * 4 + 2]);
        put(near, cushion ? model(true, ROUND, true) : model(true, shape || usual), i);
        put(far, cushion ? model(false, ROUND, true) : model(false, shape ? ROUND : usual), i);
      }
      const all = spots.length / 4, whole = [new THREE.InstancedBufferAttribute(spots, 4), new THREE.InstancedBufferAttribute(feet, 3)];
      return [near, far].map((groups) => Array.from(groups, ([model, list]) => {
        if (list.length === all) return { model, count: all, spots: whole[0], feet: whole[1] };
        const own = [new Float32Array(list.length * 4), new Float32Array(list.length * 3)];
        list.forEach((i, k) => { own[0].set(spots.subarray(i * 4, i * 4 + 4), k * 4); own[1].set(feet.subarray(i * 3, i * 3 + 3), k * 3); });
        return { model, count: list.length, spots: new THREE.InstancedBufferAttribute(own[0], 4), feet: new THREE.InstancedBufferAttribute(own[1], 3) };
      }));
    },
    dispose() { for (const g of made.values()) g.dispose(); },
  };
}

/** Loads a photo, unpacked away from the page's own work where the browser can. */
export async function picture(url: string): Promise<THREE.Texture> {
  if (!UNPACKS()) return new THREE.TextureLoader().loadAsync(url);
  const t = new THREE.Texture<ImageBitmap>(await new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }).loadAsync(url));
  t.flipY = false;
  t.needsUpdate = true;
  return t;
}

/** Photos, trees and shadows between buildings. The plain city shows first, and this fades in when it arrives. */
/** Whether pictures can be unpacked away from the page's own work, right side up. Older versions of Safari and Firefox can't turn them. */
const UNPACKS = () => {
  const agent = navigator.userAgent, safari = /^((?!chrome|android).)*safari/i.test(agent) ? Number(/Version\/(\d+)/.exec(agent)?.[1] ?? 0) : Infinity, firefox = Number(/Firefox\/(\d+)/.exec(agent)?.[1] ?? Infinity);
  return typeof createImageBitmap === "function" && safari >= 17 && firefox >= 98;
};

export function buildDetail({ base, photos, spots, focus = [[0, 0]], conifers, christmas, first, scenery, town = 1, open = 1e5, scrub, cushions }: Extras & { town?: number; open?: number; scrub?: boolean; cushions?: boolean }, scene: THREE.Scene, blocks: () => THREE.BufferGeometry[], light: Uniforms, ground: Ground, hilly: boolean, shadowOf: (vertexShader: string, geometry: THREE.BufferGeometry, uGrown: { value: number }) => THREE.Mesh) {
  const blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  blank.needsUpdate = true;
  const small = matchMedia("(pointer: coarse)").matches || innerWidth < 700;
  const ready = { value: 0 }, shaded = { value: 0 }, trees = { value: 0 };
  const uniforms: Uniforms = { uPhotoNear: { value: blank }, uPhotoMid: { value: blank }, uPhotoFar: { value: blank }, uPhoto: ready, uTown: { value: town }, uOpen: { value: open }, uWidth: { value: new THREE.Vector3(...(photos ?? [1, 2, 3])) }, uNearAt: { value: new THREE.Vector2(...(spots?.near ?? [0, 0])) }, uMidAt: { value: new THREE.Vector2(...(spots?.mid ?? [0, 0])) }, uSunMap: { value: blank }, uSunView: { value: new THREE.Matrix4() }, uShaded: shaded, ...(!small && { uTops: { value: blank }, uTopsAt: { value: new THREE.Vector4(0, 0, 1, 0) } }), ...(hilly && { uWideMap: { value: blank }, uWideView: { value: new THREE.Matrix4() } }) };
  const defines: Record<string, number> = { PHOTO: 1, ...(!small && { MIRROR: 1 }), ...(hilly && { HILLS: 1 }), ...(christmas && { FESTIVE: 1 }), ...(scrub && { SCRUB: 1 }), ...(cushions && { CUSHIONS: 1 }) };
  const cells = new Set<Cell>();
  /** What the shadows are drawn with. It is kept, because making it again waits for everything the graphics chip still has to do. */
  const plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), sending = sender(plain), owned: { dispose: () => void }[] = [blank, plain, sending];
  const grove = { cells, change: 0, usual: conifers ? CONE : ROUND, uWalker: { value: new THREE.Vector4(0, 0, 0, 0) }, uGrown: trees };
  let loaded = false, grown = false, gone = false, planted: Int16Array | null = null;

  const maps = new Map<string, THREE.WebGLRenderTarget>();
  let drawer: THREE.WebGLRenderer | null = null;
  /** Draws every building from the sun's side. Nothing else moves, so this runs again only when the time of day changes. */
  const castShadows = (renderer: THREE.WebGLRenderer, reach: number, mapName: string, viewName: string) => {
    const size = Math.min(small ? 2048 : 4096, renderer.capabilities.maxTextureSize), back = reach * 2;
    const target = maps.get(mapName) ?? new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
    const camera = new THREE.OrthographicCamera(-reach, reach, reach, -reach, 10, back * 2), only = new THREE.Scene();
    camera.position.copy(light.uSun.value).multiplyScalar(back);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    for (const g of blocks()) { const m = new THREE.Mesh(g, plain); m.frustumCulled = false; only.add(m); }
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.clear();
    aside(renderer, () => renderer.render(only, camera));
    renderer.setRenderTarget(before);
    uniforms[mapName].value = target.depthTexture;
    uniforms[viewName].value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    shaded.value = 1;
    if (!maps.has(mapName)) { maps.set(mapName, target); owned.push(target); }
  };

  let over: THREE.WebGLRenderTarget | undefined, drawn: THREE.BufferGeometry[] = [];
  /** Draws the roofs for the windows to mirror. The sun doesn't matter here, so this runs again only when a building changed. */
  const drawTops = (renderer: THREE.WebGLRenderer) => {
    const now = blocks();
    if (small || (now.length === drawn.length && now.every((g, i) => g === drawn[i]))) return;
    drawn = now;
    if (!over) { over = new THREE.WebGLRenderTarget(2048, 2048, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(2048, 2048, THREE.UnsignedShortType) }); owned.push(over); }
    const { camera, only, square } = fromTheSky(now, MIRRORED, plain), before = renderer.getRenderTarget();
    renderer.setRenderTarget(over);
    renderer.clear();
    aside(renderer, () => renderer.render(only, camera));
    renderer.setRenderTarget(before);
    uniforms.uTops.value = over.depthTexture;
    uniforms.uTopsAt.value.copy(square);
  };

  /** Which photos are the sharp ones by now, so a small one that comes late never takes their place. */
  const sharp = new Set<string>();
  /** Photos go to the graphics chip one at a time, and each waits until it is free. */
  let turn = Promise.resolve();
  const photosFrom = (renderer: THREE.WebGLRenderer, tiny = false) => (photos ? (["far", "mid", "near"] as const) : []).map(async (name) => {
    const t = await picture(`${base}/${name}${tiny ? "-first" : small ? "-small" : ""}.webp`), own = `uPhoto${name[0].toUpperCase()}${name.slice(1)}`;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    await (turn = turn.then(async () => {
      if (!gone) await caughtUp(renderer.getContext() as WebGL2RenderingContext);
      if (gone || (tiny && sharp.has(name))) return t.dispose();
      if (!tiny) sharp.add(name);
      const before = uniforms[own].value;
      renderer.initTexture(t);
      handed(renderer.getContext() as WebGL2RenderingContext);
      // The graphics chip has it now, and the unpacked picture is large.
      if (typeof ImageBitmap === "function" && t.image instanceof ImageBitmap) t.image.close();
      if (before !== blank) before.dispose();
      owned.push(t);
      uniforms[own].value = t;
    }));
  });

  const shade = () => {
    if (!drawer || gone) return;
    castShadows(drawer, hilly ? 1100 : SHADED, "uSunMap", "uSunView");
    if (hilly) castShadows(drawer, WIDE, "uWideMap", "uWideView");
    drawTops(drawer);
  };

  const treeStyle = conifers ? "#define CONIFERS\n" : "";
  /** How trees are drawn close by and far away. Made at the first use, when everything the photos need is there. */
  let bark: THREE.ShaderMaterial[] | undefined;
  const barkOf = () => { if (!bark) owned.push(...(bark = [0, 1].map((simple) => new THREE.ShaderMaterial({ defines, vertexShader: treeStyle + treeVertex, fragmentShader: treeFragment, uniforms: { ...light, ...uniforms, uGrown: trees, uWalker: grove.uWalker, uSimple: { value: simple } } })))); return bark; };
  const brushOf = () => { const shapes = treeShapes(conifers, cushions); owned.push(shapes); return { shapes, materials: barkOf() }; };
  let brush: ReturnType<typeof brushOf> | undefined;
  /** Plants a list of trees in short steps, and says how to take them away again. */
  const planting = (list: Int16Array) => {
    const groups = new Map<string, number[]>(), own: Cell[] = [];
    const sort = (from: number) => { for (let i = from; i < Math.min(list.length, from + SORTED * 3); i += 3) {
      const x = list[i] / 2, z = -list[i + 1] / 2;
      if (!scenery && small && focus.every(([a, b]) => Math.hypot(x - a, z - b) > 4500)) continue;
      const low = cushions && isCushion(list[i + 2] / 10), size = low ? CUSHION_CELL : CELL, key = `${Math.floor(x / size)},${Math.floor(z / size)}${low ? ",low" : ""}`;
      if (!groups.has(key)) groups.set(key, []);
      const variation = scenery ? treeVariation(list[i], list[i + 1]) : (i * 0.137) % 1;
      groups.get(key)!.push(x, z, list[i + 2] / 10, variation);
    } };
    const { shapes, materials } = (brush ??= brushOf());
    const grow = (key: string, numbers: number[]) => {
      const [i, j, low] = key.split(","), size = low ? CUSHION_CELL : CELL, [cx, cz] = [i, j].map((n) => (Number(n) + 0.5) * size), spots = new Float32Array(numbers);
      const under = new Float32Array((numbers.length / 4) * 3), middle = ground(cx, cz);
      for (let i = 0; i < numbers.length / 4; i++) {
        const [x, z] = [numbers[i * 4], numbers[i * 4 + 1]];
        if (hilly) under.set([ground(x, z), (ground(x + 8, z) - ground(x - 8, z)) / 16, (ground(x, z + 8) - ground(x, z - 8)) / 16], i * 3);
      }
      const [near, far] = shapes.sort(spots, under).map((groups, simple) => groups.map(({ model, count, spots, feet }) => {
        const g = manyOf(model, !!scenery);
        g.setAttribute("aTree", spots);
        g.setAttribute("aGround", feet);
        g.instanceCount = count;
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, middle + 10, cz), size * (hilly ? 0.85 : 0.75));
        const m = new THREE.Mesh(g, materials[simple]);
        m.renderOrder = 11;
        m.userData.crown = model.userData.leaves;
        scene.add(m);
        return m;
      }));
      for (const m of far) m.geometry.setDrawRange(0, m.userData.crown);
      // A shadow grows with its tree, so none lies on the ground before the crowns show.
      const shadow = far.map((m) => shadowOf(treeStyle + treeShadowVertex, m.geometry, trees));
      const cell = { middle: new THREE.Vector3(cx, middle + 10, cz), low: Boolean(low), near, far, shadow };
      own.push(cell);
      cells.add(cell);
      grove.change++;
    };
    const steps = function* () {
      for (let i = 0; i < list.length; i += SORTED * 3) yield sort(i);
      for (const [key, numbers] of groups) yield grow(key, numbers);
    };
    return { steps, remove: () => {
      for (const c of own) {
        cells.delete(c);
        grove.change++;
        scene.remove(...c.near, ...c.far, ...c.shadow);
        for (const m of [...c.near, ...c.far]) m.geometry.dispose();
        for (const m of c.shadow) for (const material of [m.material].flat()) material.dispose();
      }
    } };
  };
  const plant = (list: Int16Array) => { const { steps, remove } = planting(list); for (const _ of steps()); return remove; };

  const photoNames = ["uPhotoNear", "uPhotoMid", "uPhotoFar"];
  const streaming = scenery ? sceneryStream(base, scenery, photos, small, (rows) => { grown = true; return plant(rows); }, (band, texture) => {
    uniforms[photoNames[band]].value = texture ?? blank;
    loaded = photoNames.every((name) => uniforms[name].value !== blank);
  }) : null;
  if (streaming?.tiled) {
    defines.STREAMED_SCENERY = 1;
    Object.assign(uniforms, streaming.uniforms);
  }

  return {
    uniforms,
    defines,
    /** Trees and their shadows as a shape that shows nothing, so the graphics chip can prepare them before the first one is planted. */
    /** `leaf` has a normal at each corner and `wall` has none. Shadows are drawn from both, with a program for each. */
    sample(leaf: THREE.BufferGeometry, wall: THREE.BufferGeometry) { const shadow = shadowOf(treeStyle + treeShadowVertex, leaf, trees); shadow.removeFromParent(); return [new THREE.Mesh(leaf, barkOf()[0]), shadow, new THREE.Mesh(leaf, plain), new THREE.Mesh(wall, plain)]; },
    small,
    grove,
    trees: () => streaming ? streaming.trees() : planted,
    sceneryStatus: () => streaming?.status() ?? { active: [], pending: [], failed: [], bytes: 0 },
    retryScenery: () => streaming?.retry(),
    treesReady: (x: number, z: number) => streaming?.treesReady(x, z) ?? true,
    treesFailed: (x: number, z: number) => streaming?.treesFailed(x, z) ?? false,
    cancelTreesPrep: () => streaming?.cancelTreesPrep(),
    shade,
    send() { if (drawer && !gone) sending.send(drawer, blocks()); },
    load(renderer: THREE.WebGLRenderer, done: () => void, rest: () => Promise<void>) {
      drawer = renderer;
      shade();
      if (streaming) { streaming.start(done); return; }
      const forest = fetch(`${base}/trees.bin`).then((r) => { if (!r.ok) throw new Error(`Trees: ${r.status}`); return r.arrayBuffer(); });
      const grow = async (list: ArrayBuffer) => {
        if (gone) return;
        // Warsaw has 178,000 trees, and planting them all at once froze a slow phone for 0.3 s.
        const all = new Int16Array(list);
        let since = performance.now();
        for (const _ of planting(all).steps()) if (performance.now() - since > 12) { await rest(); if (gone) return; since = performance.now(); }
        planted = all; grown = true;
        done();
      };
      // Without these the plain city stays.
      forest.then(grow).catch(() => {});
      if (!photos) return;
      // Small photos show within moments, and turn sharp when the full ones arrive.
      const seen = () => { if (gone) return; loaded = true; done(); };
      if (first) Promise.all(photosFrom(renderer, true)).then(seen, () => {});
      Promise.all(photosFrom(renderer)).then(seen, () => {});
    },
    /** Gets the photos again after the graphics chip lost them. */
    again(renderer: THREE.WebGLRenderer, done: () => void) {
      if (streaming) { streaming.restore(); done(); }
      else if (loaded) void Promise.all(photosFrom(renderer)).then(done, () => {});
    },
    settle(step: number) {
      if (photos && loaded) ready.value += (1 - ready.value) * step;
      if (grown) trees.value += (1 - trees.value) * step;
    },
    /** `worn` is for a headset, which draws everything twice: trees turn simple closer by, because they are most of what a street draws. */
    follow(eye: THREE.Vector3, target = eye, distance = 0, worn = 0) {
      const [full, most, shade] = worn ? [180, worn * 0.6, 450] : small ? [700, 3000, 1500] : [1300, 5200, 3000];
      streaming?.follow(eye, target, distance);
      for (const c of cells) {
        // A cushion is a third as tall as a tree, so it looks as small from a third of the distance.
        const nearer = c.low ? 3 : 1, away = eye.distanceTo(c.middle), close = away * nearer < full;
        for (const m of c.near) m.visible = close;
        for (const m of c.far) { m.geometry.setDrawRange(0, worn ? Infinity : m.userData.crown); m.visible = !close && away < most; }
        for (const m of c.shadow) m.visible = away * nearer < shade;
      }
    },
    dispose() {
      gone = true;
      streaming?.dispose();
      for (const o of owned) o.dispose();
    },
  };
}
