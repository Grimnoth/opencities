import * as THREE from "three";
import { nearFragment, nearVaryings } from "./near-shaders.ts";

/** How many of the tufts are left at a distance. Farther out there are fewer and wider ones, so the grass reaches far for few triangles. The vertex shader has the same rule. */
function share(distance: number, close: number, radius: number) {
  const edge = Math.min(1, Math.max(0, (distance / radius - 0.75) / 0.25));
  return 1.25 * Math.min(1, (close / Math.max(distance, 0.001)) ** 2) * (1 - edge * edge * (3 - 2 * edge));
}
/** When a tuft goes, from 0 for the last ones to 1. Neighbors get values far apart, so what is left is spread evenly. */
const turn = (k: number, j: number) => { const x = k * 0.754878 + j * 0.56984; return Math.floor((x - Math.floor(x)) * 127) / 127; };

/** How far from the edge of the lawn a tuft still knows about it, in meters. */
const EDGE = 0.5;

/** Tufts stand on cards that bend in the wind. The fragment shader cuts each card into blades, so a full lawn costs few triangles. */
const vertex = /* glsl */ `
  attribute vec4 root;
  attribute vec4 tint;
  attribute vec4 slope;
  uniform vec3 uFeet, uTrail, uLawnOrigin;
  uniform float uRadius, uClose, uTime, uSnow, uDensity, uWide;
  varying vec4 vTuft; varying float vEdge;
  ${nearVaryings}
  void main() {
    vec3 delta = root.xyz - uFeet, path = uTrail - uFeet;
    float behind = clamp(dot(delta, path) / max(dot(path, path), 0.0001), 0.0, 1.0);
    vec3 away = delta - path * behind;
    float press = (1.0 - smoothstep(0.12, 0.51, length(away))) * (1.0 - 0.78 * behind);
    float seed = fract(root.w * (position.z + 1.0) + position.z * 0.38197);
    float away2 = length(delta), distanceRatio = away2 / uRadius, grown = max(1.0, away2 / uClose);
    // Tufts leave a blade at a time without getting shorter.
    float left = 1.25 / (grown * grown) * (1.0 - smoothstep(0.75, 1.0, distanceRatio));
    float full = clamp((left - slope.w) / (0.25 * slope.w + 0.001), 0.0, 1.0);
    float snow = 1.0 - smoothstep(0.1, 0.8, uSnow);
    float angle = root.w * 6.283185 + position.z * 2.4 + seed * 1.4;
    vec2 axis = vec2(cos(angle), sin(angle)), side = vec2(-axis.y, axis.x);
    float t = position.y, h = (0.075 + seed * 0.03) * snow;
    float gust = sin(dot(root.xz, vec2(1.6, 0.9)) - uTime * 2.7);
    float flutter = sin(uTime * 9.0 + angle + dot(root.xz, vec2(8.0, 5.0)));
    vec2 bend = axis * 0.42 + vec2(0.85, 0.35) * (0.12 + gust * 0.15 + flutter * 0.04);
    bend += press * (away.xz / max(length(away.xz), 0.07) + side * flutter * 0.2);
    // A low-discrepancy sequence fills the cell, starting at its sampled root.
    vec2 cell = fract(root.xz * uDensity);
    vec2 spread = (fract(cell + position.z * vec2(0.754878, 0.569840)) - cell) / uDensity;
    // A card ends where the lawn ends, so its blades don't stand on the paving.
    float edge = slope.z * ${EDGE.toFixed(1)};
    float across = position.x * min(uWide * grown, 0.3 * uWide + 2.0 * edge) * step(0.001, full);
    vec2 base = spread * min(1.0, 0.3 + edge * uDensity) + side * across;
    vec2 offset = base + h * bend * t;
    vPos = root.xyz + vec3(offset.x, dot(slope.xy, base) + h * t * (1.0 - press * 0.7) - 0.002, offset.y);
    vEdge = 1.0 - smoothstep(0.55, 0.95, distanceRatio);
    vec2 lean = mix(-slope.xy, bend * 0.3, t * vEdge);
    vNormal2 = normalize(vec3(lean.x, 1.0, lean.y));
    vColor2 = tint;
    vTuft = vec4(across, t, full, seed * 61.0 + position.z * 7.0);
    // Sample the ground's model-local patches at the blade base, not its moving tip.
    vNear = root.xyz - uLawnOrigin + vec3(base.x, dot(slope.xy, base), base.y);
    vKind = 14; vSpot = 0; vPicture = vec2(0.0);
    vec4 mv = viewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

/** Up to `close` meters every tuft is there. `density` must be a whole number, because the grid moves with the walker in steps of 1 m. */
function patchSize(radius: number, close: number, density: number, cards: number) {
  const pad = Math.ceil((radius + 1) * density);
  let capacity = 0;
  // Someone stands up to 0.71 m from the middle of the grid, and a root up to that share of a cell from the cell's middle.
  for (let j = -pad; j < pad; j++) for (let k = -pad; k < pad; k++) if (share(Math.max(0, (Math.hypot(k + 0.5, j + 0.5) - 0.71) / density - 0.71), close, radius) > turn(k, j)) capacity++;
  // Packed slope, root and tint, plus at most 1 KiB of shared vertices and indices.
  const cost = { triangles: capacity * cards * 2, bytes: capacity * 24 + 1024 };
  return { radius, close, density, pad, capacity, cards, cost };
}
export const patches = { small: patchSize(10, 2.8, 7, 2), large: patchSize(14, 4.4, 9, 2) };
const spare = [patches.small, patchSize(8, 2.6, 6, 2), patchSize(6, 2, 5, 2), patchSize(5, 1.8, 4, 1), patchSize(3, 1.4, 3, 1)];
export function patchFor(small: boolean, left: { triangles: number; bytes: number }, first: boolean) {
  const full = small ? patches.small : patches.large;
  const fits = ({ cost }: typeof full) => cost.triangles <= left.triangles && cost.bytes <= left.bytes;
  if (fits(full)) return full;
  // Only shrink the closest patch. Otherwise a second, sparse patch can churn at a seam.
  if (first) return spare.find(fits);
}

/** Rasterize into a jittered world grid, so crossing a cell or a triangle seam never moves a tuft. */
export function lawn(index: Uint32Array, place: Uint16Array, normal: Int8Array, color: Uint8Array, origin: THREE.Vector3, step: number, size: typeof patches.small, uniforms: Record<string, THREE.IUniform>, defines: Record<string, number> = {}) {
  // Keep only offsets into the model. Fill from opposite ends so paths are checked last.
  const faces = new Uint32Array(index.length / 3);
  let lawns = 0, covers = faces.length;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 4;
    if (normal[a + 1] <= 76) continue;
    if ((place[a + 3] & 15) === 14) faces[lawns++] = i;
    else faces[--covers] = i;
  }
  if (!lawns) return;
  faces.copyWithin(lawns, covers);
  const end = lawns + faces.length - covers;
  const { radius, close, density, pad, capacity, cards } = size, width = pad * 2;
  const feet = new THREE.Vector3(), trail = new THREE.Vector3(), time = { value: 0 };
  const geometry = new THREE.InstancedBufferGeometry(), points: number[] = [], triangles: number[] = [];
  for (let i = 0; i < cards; i++) {
    const k = points.length / 3;
    points.push(-0.5, 0, i, 0.5, 0, i, -0.5, 1, i, 0.5, 1, i);
    triangles.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(triangles);
  const roots = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const colors = new THREE.InstancedBufferAttribute(new Uint8Array(capacity * 4), 4, true);
  const slopes = new THREE.InstancedBufferAttribute(new Int8Array(capacity * 4), 4, true);
  geometry.setAttribute("root", roots);
  geometry.setAttribute("tint", colors);
  geometry.setAttribute("slope", slopes);
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: nearFragment, side: THREE.DoubleSide, defines: { ...defines, BLADES: 1 },
    // The same soft cutouts as the landmark's own pictures.
    alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { ...uniforms, uFeet: { value: feet }, uTrail: { value: trail }, uLawnOrigin: { value: origin }, uRadius: { value: radius }, uClose: { value: close }, uDensity: { value: density }, uWide: { value: 1.75 / density }, uTime: time },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 11;
  // Which triangle is on top in each cell, how high it is there, and how many cells away the lawn ends.
  const owner = new Int32Array(width * width), height = new Float32Array(width * width), inside = new Float32Array(width * width);
  let lastX = Infinity, lastZ = Infinity, witness = 0;
  const point = new THREE.Vector3();
  const inRange = (i: number) => { const far = point.fromBufferAttribute(roots, i).distanceTo(feet); return far < 7 && share(far, close, radius) > slopes.getW(i); };
  /** A cell's root, somewhere in the cell and always at the same spot. */
  const spot = { x: 0, z: 0, seed: 0 };
  function rootOf(k: number, j: number) {
    let seed = Math.imul(k, 73856093) ^ Math.imul(j, 19349663);
    seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
    seed ^= seed >>> 16;
    spot.x = (k + (seed & 1023) / 1024) / density; spot.z = (j + ((seed >>> 10) & 1023) / 1024) / density; spot.seed = (seed >>> 20) / 4096;
  }
  function fill(centerX: number, centerZ: number) {
    owner.fill(-1);
    let any = false, count = 0;
    const x0 = centerX * density - pad, z0 = centerZ * density - pad;
    for (let face = 0; face < end; face++) {
      if (face === lawns && !any) break;
      const i = faces[face];
      const a = index[i] * 4, b = index[i + 1] * 4, c = index[i + 2] * 4;
      const ax = origin.x + step * place[a], az = origin.z + step * place[a + 2];
      const bx = origin.x + step * place[b], bz = origin.z + step * place[b + 2];
      const cx = origin.x + step * place[c], cz = origin.z + step * place[c + 2];
      const left = Math.max(x0, Math.floor(Math.min(ax, bx, cx) * density)), right = Math.min(x0 + width - 1, Math.floor(Math.max(ax, bx, cx) * density));
      if (left > right) continue;
      const top = Math.max(z0, Math.floor(Math.min(az, bz, cz) * density)), bottom = Math.min(z0 + width - 1, Math.floor(Math.max(az, bz, cz) * density));
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      if (!det || top > bottom) continue;
      const way = Math.sign(det);
      for (let j = top; j <= bottom; j++) {
        // Only the cells of this row that the triangle touches. Most of the box around a long thin one is empty.
        let from = left, to = right;
        for (let e = 0; e < 3; e++) {
          const px = e ? (e === 1 ? bx : cx) : ax, pz = e ? (e === 1 ? bz : cz) : az, qx = e ? (e === 1 ? cx : ax) : bx, qz = e ? (e === 1 ? cz : az) : bz;
          const slant = way * (pz - qz), deep = way * (qx - px), most = deep * ((deep > 0 ? j + 1 : j) / density - pz) - slant * px;
          if (slant > 0) from = Math.max(from, Math.floor((-most / slant) * density));
          else if (slant < 0) to = Math.min(to, Math.floor((-most / slant) * density));
          else if (most < 0) to = -Infinity;
        }
        for (let k = from; k <= to; k++) {
          rootOf(k, j);
          const { x, z } = spot;
          const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det;
          const v = ((z - az) * (bx - ax) - (x - ax) * (bz - az)) / det;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const y = origin.y + step * ((1 - u - v) * place[a + 1] + u * place[b + 1] + v * place[c + 1]);
          const cell = (j - z0) * width + k - x0;
          if (face >= lawns) {
            // A path or bed can be draped just above the grass.
            if (owner[cell] >= 0 && y >= height[cell] - 0.001 && y < height[cell] + 0.2) owner[cell] = -1;
          } else if (owner[cell] < 0 || height[cell] < y) { owner[cell] = i; height[cell] = y; any = true; }
        }
      }
    }
    // Steps to the nearest bare cell, forward and then back. The outermost cells never show, so they count as lawn.
    const last = width - 1;
    inside.fill(99);
    for (let way = 1; way >= -1; way -= 2) for (let n = 1; n < last; n++) {
      const row = (way > 0 ? n : last - n) * width;
      for (let m = 1; m < last; m++) {
        const cell = row + (way > 0 ? m : last - m), above = cell - way * width;
        if (owner[cell] < 0) { inside[cell] = 0; continue; }
        let least = inside[cell];
        const beside = inside[cell - way] + 1, over = inside[above] + 1, one = inside[above - 1] + 1.4, other = inside[above + 1] + 1.4;
        if (beside < least) least = beside;
        if (over < least) least = over;
        if (one < least) least = one;
        if (other < least) least = other;
        inside[cell] = least;
      }
    }
    for (let j = 0; j < width; j++) for (let k = 0; k < width; k++) {
      const cell = j * width + k, i = owner[cell];
      if (i < 0 || count === capacity) continue;
      const gone = turn(k + x0, j + z0);
      // The farthest that this tuft can be seen, before the exact test.
      if ((k + 0.5 - pad) ** 2 + (j + 0.5 - pad) ** 2 > (density * (Math.min(radius, close * Math.sqrt(1.25 / (gone + 1e-6))) + 0.71) + 0.71) ** 2) continue;
      rootOf(k + x0, j + z0);
      if (share(Math.max(0, Math.sqrt((spot.x - centerX) ** 2 + (spot.z - centerZ) ** 2) - 0.71), close, radius) <= gone) continue;
      const a = index[i] * 4, b = index[i + 1] * 4, c = index[i + 2] * 4;
      const bx = place[b] - place[a], bz = place[b + 2] - place[a + 2], cx = place[c] - place[a], cz = place[c + 2] - place[a + 2], det = bx * cz - bz * cx;
      const by = place[b + 1] - place[a + 1], cy = place[c + 1] - place[a + 1];
      roots.setXYZW(count, spot.x, height[cell], spot.z, spot.seed);
      slopes.setXYZW(count, Math.max(-1, Math.min(1, (by * cz - cy * bz) / det)), Math.max(-1, Math.min(1, (cy * bx - by * cx) / det)), Math.min(1, (inside[cell] - 1) / density / EDGE), gone);
      for (let t = 0; t < 4; t++) colors.array[4 * count + t] = color[a + t];
      count++;
    }
    geometry.instanceCount = count;
    roots.needsUpdate = colors.needsUpdate = slopes.needsUpdate = true;
  }
  return {
    mesh, size,
    /** Whether tufts show within 7 m. If not, another lawn may be the one underfoot. */
    hasBlades() {
      if (witness < geometry.instanceCount && inRange(witness)) return true;
      for (witness = 0; witness < geometry.instanceCount; witness++) if (inRange(witness)) return true;
      return false;
    },
    follow(at: THREE.Vector3 | undefined, dt: number) {
      if (!at || uniforms.uSnow.value >= 0.8) { mesh.visible = false; return; }
      time.value += dt;
      if (!dt || !mesh.visible || at.distanceToSquared(feet) > 4) trail.copy(at);
      else trail.lerp(at, 1 - Math.exp(-dt * 6));
      feet.copy(at);
      const x = Math.round(at.x), z = Math.round(at.z);
      if (x !== lastX || z !== lastZ) { fill(x, z); lastX = x; lastZ = z; }
      mesh.visible = geometry.instanceCount > 0;
    },
    /** How high the blades stand over a spot, in meters. They thin out and end around whoever walks here. */
    tall(x: number, z: number) {
      const k = Math.floor(x * density) - (lastX * density - pad), j = Math.floor(z * density) - (lastZ * density - pad);
      if (!mesh.visible || k < 0 || j < 0 || k >= width || j >= width || owner[j * width + k] < 0) return 0;
      const share = (Math.hypot(x - feet.x, z - feet.z) / radius - 0.55) / 0.4, thin = Math.min(1, Math.max(0, share)), white = Math.min(1, Math.max(0, (uniforms.uSnow.value - 0.1) / 0.7));
      return 0.085 * (1 - thin) * (1 - white);
    },
    dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); },
  };
}
